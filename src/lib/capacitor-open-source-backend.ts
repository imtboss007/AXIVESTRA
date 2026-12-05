import { App } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { Capacitor } from "@capacitor/core";
import { SecureStorage } from "@aparajita/capacitor-secure-storage";
import { PostgrestClient } from "@supabase/postgrest-js";
import { createRemoteJWKSet, jwtVerify } from "jose";
import {
  buildAuthorizationUrl,
  createAuthorizationCodeTokenForm,
  createPkceTransaction,
  createRefreshTokenForm,
  parseAuthorizationResponse,
  type PkceTransaction
} from "./native-oidc.mjs";
import type { OpenSourceBackendConfig } from "./open-source-backend";

type AuthEvent = "INITIAL_SESSION" | "SIGNED_IN" | "SIGNED_OUT" | "TOKEN_REFRESHED" | "USER_UPDATED";
type AuthUser = Record<string, unknown> & { id: string; email?: string };
type AuthSession = {
  access_token: string;
  token_type: "bearer";
  expires_in: number;
  expires_at: number;
  user: AuthUser;
};
type AuthResult<T> = { data: T; error: { message: string; code?: string } | null };
type AuthCallback = (event: AuthEvent, session: AuthSession | null) => void;

type StoredSession = {
  accessToken: string;
  refreshToken: string;
  idToken: string;
  expiresAt: number;
  user: AuthUser;
};

type PendingLogin = {
  transaction: PkceTransaction;
  redirectUri: string;
  createdAt: number;
};

export type CapacitorOpenSourceBackendConfig = OpenSourceBackendConfig & {
  nativeClientId: string;
  nativeRedirectUri?: string;
};

const SESSION_KEY = "native.session";
const PENDING_KEY = "native.pending";
const STORAGE_PREFIX = "axivestra.oidc.v1.";
const TRANSACTION_TTL_MS = 10 * 60 * 1000;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const asAuthError = (cause: unknown) => ({
  message: cause instanceof Error ? cause.message : "The identity provider request failed."
});

export function createCapacitorOpenSourceBackendClient(config: CapacitorOpenSourceBackendConfig) {
  if (!Capacitor.isNativePlatform()) {
    throw new Error("The Capacitor Keycloak provider can only run inside a native Capacitor app.");
  }
  const keycloakUrl = config.keycloakUrl.replace(/\/+$/, "");
  const issuer = keycloakUrl + "/realms/" + encodeURIComponent(config.realm);
  const clientId = config.nativeClientId.trim();
  const redirectUri = config.nativeRedirectUri || "axivestra://auth/callback";
  const tokenEndpoint = issuer + "/protocol/openid-connect/token";
  const jwks = createRemoteJWKSet(new URL(issuer + "/protocol/openid-connect/certs"));
  const listeners = new Set<AuthCallback>();
  let initPromise: Promise<void> | null = null;
  let callbackQueue: Promise<void> = Promise.resolve();
  let refreshPromise: Promise<StoredSession> | null = null;
  let activeSession: StoredSession | null = null;
  let identityProvisionedFor = "";
  let identityProvisioning: Promise<void> | null = null;
  let lastError: Error | null = null;
  const processedCallbacks = new Set<string>();

  const publicSession = (session: StoredSession | null): AuthSession | null => session ? ({
    access_token: session.accessToken,
    token_type: "bearer",
    expires_in: Math.max(0, session.expiresAt - Math.floor(Date.now() / 1000)),
    expires_at: session.expiresAt,
    user: session.user
  }) : null;

  const emit = (event: AuthEvent) => {
    const session = publicSession(activeSession);
    for (const callback of listeners) {
      try { callback(event, session); }
      catch (error) { console.error("AXIVESTRA native auth listener failed:", error); }
    }
  };

  const readStoredSession = async (): Promise<StoredSession | null> => {
    const raw = await SecureStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    try {
      const value = JSON.parse(raw) as Partial<StoredSession>;
      if (typeof value.accessToken !== "string" || typeof value.refreshToken !== "string" ||
          typeof value.idToken !== "string" || typeof value.expiresAt !== "number" ||
          !value.user || typeof value.user.id !== "string" || !UUID_PATTERN.test(value.user.id)) {
        throw new Error("Stored native OIDC session is invalid.");
      }
      return value as StoredSession;
    } catch {
      await SecureStorage.removeItem(SESSION_KEY);
      return null;
    }
  };

  const saveSession = async (session: StoredSession) => {
    await SecureStorage.setItem(SESSION_KEY, JSON.stringify(session));
    activeSession = session;
  };

  const clearSession = async () => {
    activeSession = null;
    identityProvisionedFor = "";
    await SecureStorage.removeItem(SESSION_KEY);
  };

  const fetchApiIdentity = async (accessToken: string): Promise<AuthUser> => {
    if (!config.apiUrl) throw new Error("The AXIVESTRA API URL is not configured.");
    const response = await fetch(config.apiUrl.replace(/\/+$/, "") + "/v1/session", {
      method: "GET",
      headers: { Authorization: "Bearer " + accessToken, Accept: "application/json" },
      cache: "no-store"
    });
    const raw = await response.text();
    let body: Record<string, unknown>;
    try { body = raw ? JSON.parse(raw) as Record<string, unknown> : {}; }
    catch { throw new Error("The AXIVESTRA API returned an unreadable session response."); }
    if (!response.ok) {
      const message = typeof body.error === "string" ? body.error : "The AXIVESTRA API rejected the access token.";
      throw new Error(message);
    }
    const userId = typeof body.userId === "string" ? body.userId : "";
    if (!UUID_PATTERN.test(userId) || body.databaseRole !== "authenticated") {
      throw new Error("The AXIVESTRA API did not return an authenticated AXIVESTRA identity.");
    }
    return {
      id: userId,
      email: typeof body.email === "string" ? body.email : undefined,
      app_metadata: { provider: "keycloak" }
    };
  };

  const verifyIdToken = async (idToken: string, expectedNonce: string): Promise<string> => {
    const verified = await jwtVerify(idToken, jwks, {
      issuer,
      audience: clientId,
      algorithms: ["RS256"]
    });
    if (verified.payload.nonce !== expectedNonce) {
      throw new Error("The Keycloak ID token nonce did not match the sign-in request.");
    }
    if (typeof verified.payload.sub !== "string" || !UUID_PATTERN.test(verified.payload.sub)) {
      throw new Error("Keycloak returned an invalid AXIVESTRA user identifier.");
    }
    return verified.payload.sub;
  };

  const tokenRequest = async (form: URLSearchParams): Promise<Record<string, unknown>> => {
    const response = await fetch(tokenEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body: form.toString(),
      cache: "no-store"
    });
    const raw = await response.text();
    let payload: Record<string, unknown>;
    try { payload = raw ? JSON.parse(raw) as Record<string, unknown> : {}; }
    catch { throw new Error("Keycloak returned an unreadable token response."); }
    if (!response.ok) {
      const description = typeof payload.error_description === "string"
        ? payload.error_description : "Keycloak token exchange failed.";
      throw new Error(description.slice(0, 500));
    }
    return payload;
  };

  const validateAccessToken = async (payload: Record<string, unknown>, prior?: StoredSession): Promise<StoredSession> => {
    const accessToken = typeof payload.access_token === "string" ? payload.access_token : "";
    const refreshToken = typeof payload.refresh_token === "string" ? payload.refresh_token : prior?.refreshToken || "";
    const idToken = typeof payload.id_token === "string" ? payload.id_token : prior?.idToken || "";
    const expiresIn = typeof payload.expires_in === "number" ? payload.expires_in : 0;
    if (!accessToken || !refreshToken || !idToken || expiresIn <= 0) {
      throw new Error("Keycloak did not return a complete token set.");
    }
    const user = await fetchApiIdentity(accessToken);
    const expiresAt = Math.floor(Date.now() / 1000) + expiresIn;
    return { accessToken, refreshToken, idToken, expiresAt, user };
  };

  const refreshSession = async (prior: StoredSession): Promise<StoredSession> => {
    if (!prior.refreshToken) throw new Error("Your AXIVESTRA session has expired. Sign in again.");
    const payload = await tokenRequest(createRefreshTokenForm({ refreshToken: prior.refreshToken, clientId }));
    const updated = await validateAccessToken(payload, prior);
    await saveSession(updated);
    emit("TOKEN_REFRESHED");
    return updated;
  };

  const getCurrentSession = async (): Promise<StoredSession | null> => {
    if (!activeSession) activeSession = await readStoredSession();
    if (!activeSession) return null;
    if (activeSession.expiresAt > Math.floor(Date.now() / 1000) + 45) return activeSession;
    if (!refreshPromise) {
      const prior = activeSession;
      refreshPromise = refreshSession(prior).finally(() => { refreshPromise = null; });
    }
    try { return await refreshPromise; }
    catch (error) {
      await clearSession();
      emit("SIGNED_OUT");
      throw error;
    }
  };

  const handleCallback = async (callbackUrl: string) => {
    if (processedCallbacks.has(callbackUrl)) return;
    processedCallbacks.add(callbackUrl);
    const pendingRaw = await SecureStorage.getItem(PENDING_KEY);
    if (!pendingRaw) return;
    let pending: PendingLogin;
    try { pending = JSON.parse(pendingRaw) as PendingLogin; }
    catch {
      await SecureStorage.removeItem(PENDING_KEY);
      throw new Error("The pending native sign-in transaction is invalid.");
    }
    if (!pending || Date.now() - pending.createdAt > TRANSACTION_TTL_MS) {
      await SecureStorage.removeItem(PENDING_KEY);
      throw new Error("The native sign-in request expired. Start again.");
    }

    const result = parseAuthorizationResponse({
      callbackUrl,
      redirectUri: pending.redirectUri,
      expectedState: pending.transaction.state,
      issuer
    });
    await SecureStorage.removeItem(PENDING_KEY);
    const form = createAuthorizationCodeTokenForm({
      code: result.code,
      redirectUri: pending.redirectUri,
      clientId,
      codeVerifier: pending.transaction.codeVerifier
    });
    const tokens = await tokenRequest(form);
    const idToken = typeof tokens.id_token === "string" ? tokens.id_token : "";
    if (!idToken) throw new Error("Keycloak did not return an ID token.");
    const idTokenSubject = await verifyIdToken(idToken, pending.transaction.nonce);
    const session = await validateAccessToken(tokens);
    if (session.user.id !== idTokenSubject) throw new Error("Keycloak ID token and API access token subjects do not match.");
    await saveSession(session);
    lastError = null;
    emit("SIGNED_IN");
    await Browser.close().catch(() => {});
  };

  const enqueueCallback = (url: string) => {
    callbackQueue = callbackQueue.then(() => handleCallback(url)).catch(error => {
      lastError = error instanceof Error ? error : new Error("Native sign-in failed.");
      emit("SIGNED_OUT");
      console.error("AXIVESTRA native OIDC callback rejected:", lastError.message);
      void Browser.close().catch(() => {});
    });
  };

  const initialize = async () => {
    if (!initPromise) {
      initPromise = (async () => {
        await SecureStorage.setKeyPrefix(STORAGE_PREFIX);
        await App.addListener("appUrlOpen", event => enqueueCallback(event.url));
        const launch = await App.getLaunchUrl();
        if (launch?.url) enqueueCallback(launch.url);
        await callbackQueue;
        activeSession = await readStoredSession();
      })().catch(error => {
        initPromise = null;
        throw error;
      });
    }
    return initPromise;
  };

  const beginAuthorization = async (loginHint?: string) => {
    await initialize();
    const transaction = await createPkceTransaction();
    const pending: PendingLogin = { transaction, redirectUri, createdAt: Date.now() };
    await SecureStorage.setItem(PENDING_KEY, JSON.stringify(pending));
    const url = buildAuthorizationUrl({
      issuer,
      clientId,
      redirectUri,
      transaction,
      prompt: "login",
      loginHint
    });
    await Browser.open({ url });
  };

  const getAccessToken = async (): Promise<string> => {
    await initialize();
    const session = await getCurrentSession();
    if (!session) throw new Error("Sign in to your AXIVESTRA account before accessing cloud data.");
    return session.accessToken;
  };

  const provisionIdentity = async (token: string) => {
    const current = await getCurrentSession();
    const subject = current?.user.id || "";
    if (!subject) throw new Error("The identity provider did not return a user subject.");
    if (identityProvisionedFor === subject) return;
    if (!identityProvisioning) {
      identityProvisioning = fetch(config.postgrestUrl.replace(/\/+$/, "") + "/rpc/ensure_axivestra_auth_user", {
        method: "POST",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: "{}",
        cache: "no-store"
      }).then(async response => {
        if (!response.ok) {
          const body = await response.text().catch(() => "");
          throw new Error(body.slice(0, 500) || "Could not provision the authenticated AXIVESTRA identity.");
        }
        identityProvisionedFor = subject;
      }).finally(() => { identityProvisioning = null; });
    }
    await identityProvisioning;
  };

  const rest = new PostgrestClient(config.postgrestUrl.replace(/\/+$/, ""), {
    schema: "public",
    fetch: async (input, init) => {
      const token = await getAccessToken();
      await provisionIdentity(token);
      const headers = new Headers(init?.headers);
      headers.set("Authorization", "Bearer " + token);
      headers.set("Accept-Profile", "public");
      headers.set("Content-Profile", "public");
      return fetch(input, { ...init, headers, cache: "no-store" });
    }
  });

  const auth = {
    getSession: async (): Promise<AuthResult<{ session: AuthSession | null }>> => {
      try {
        await initialize();
        const session = await getCurrentSession();
        return { data: { session: publicSession(session) }, error: null };
      } catch (cause) { return { data: { session: null }, error: asAuthError(cause) }; }
    },
    getUser: async (): Promise<AuthResult<{ user: AuthUser | null }>> => {
      try {
        await initialize();
        const session = await getCurrentSession();
        return { data: { user: session?.user || null }, error: null };
      } catch (cause) { return { data: { user: null }, error: asAuthError(cause) }; }
    },
    onAuthStateChange: (callback: AuthCallback) => {
      listeners.add(callback);
      void initialize().then(async () => {
        const session = await getCurrentSession().catch(() => null);
        callback("INITIAL_SESSION", publicSession(session));
      }).catch(error => {
        lastError = error instanceof Error ? error : new Error("Native Keycloak initialization failed.");
        callback("INITIAL_SESSION", null);
      });
      return { data: { subscription: { unsubscribe: () => listeners.delete(callback) } } };
    },
    signInWithPassword: async ({ email }: { email: string; password?: string }) => {
      try { await beginAuthorization(email.trim()); return { error: null }; }
      catch (cause) { return { error: asAuthError(cause) }; }
    },
    signUp: async ({ email }: { email: string; password?: string; options?: { emailRedirectTo?: string } }) => {
      try {
        await beginAuthorization(email.trim());
        return { data: { user: null, session: null }, error: null };
      } catch (cause) { return { data: { user: null, session: null }, error: asAuthError(cause) }; }
    },
    resetPasswordForEmail: async (email: string) => {
      try {
        await beginAuthorization(email.trim());
        return { data: {}, error: null };
      } catch (cause) { return { data: {}, error: asAuthError(cause) }; }
    },
    updateUser: async () => ({
      data: { user: null },
      error: { message: "Password changes are handled by the Keycloak account and recovery screens." }
    }),
    signOut: async () => {
      try {
        await initialize();
        await SecureStorage.removeItem(PENDING_KEY);
        await clearSession();
        lastError = null;
        emit("SIGNED_OUT");
        return { error: null };
      } catch (cause) { return { error: asAuthError(cause) }; }
    }
  };

  const functions = {
    invoke: async (name: string, options: { body?: unknown; method?: string; headers?: Record<string, string> } = {}) => {
      const routes: Record<string, string> = { "invite-company-member": "/v1/functions/invite-company-member",
        "accept-company-invitation": "/v1/functions/accept-company-invitation",
        "revoke-company-invitation": "/v1/functions/revoke-company-invitation" };
      const path = routes[name];
      if (!path || !config.apiUrl) {
        return { data: null, error: { message: "This AXIVESTRA function has not yet been ported to the open-source API." } };
      }
      try {
        const token = await getAccessToken();
        const response = await fetch(config.apiUrl.replace(/\/+$/, "") + path, {
          method: options.method || "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + token, ...(options.headers || {}) },
          body: JSON.stringify(options.body || {}),
          cache: "no-store"
        });
        const raw = await response.text();
        let data: unknown = {};
        try { data = raw ? JSON.parse(raw) : {}; }
        catch { data = { error: "The AXIVESTRA API returned an unreadable response." }; }
        if (!response.ok) {
          const message = data && typeof data === "object" && "error" in data
            ? String((data as { error: unknown }).error) : "The AXIVESTRA API request failed.";
          return { data: null, error: { message, code: String(response.status) } };
        }
        return { data, error: null };
      } catch (cause) { return { data: null, error: asAuthError(cause) }; }
    }
  };

  return {
    auth,
    functions,
    from: (table: string) => rest.from(table),
    rpc: (name: string, args?: Record<string, unknown>) => rest.rpc(name, args),
    getLastAuthError: () => lastError?.message || ""
  };
}
