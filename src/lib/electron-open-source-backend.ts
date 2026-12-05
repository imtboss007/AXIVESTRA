import { PostgrestClient } from "@supabase/postgrest-js";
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
type ElectronAuthUpdate = { event: AuthEvent; session: AuthSession | null; error?: string };

type ElectronAuthBridge = {
  isElectron: true;
  configure: (config: Record<string, string>) => Promise<{ configured: boolean }>;
  startLogin: (options?: { email?: string }) => Promise<{ started: boolean }>;
  getSession: () => Promise<AuthSession | null>;
  getAccessToken: () => Promise<string>;
  signOut: () => Promise<{ success: boolean }>;
  getLastError: () => Promise<string>;
  onUpdate: (callback: (payload: ElectronAuthUpdate) => void) => () => void;
};

export type ElectronOpenSourceBackendConfig = OpenSourceBackendConfig & {
  nativeClientId: string;
  nativeRedirectUri?: string;
};

const asAuthError = (cause: unknown) => ({
  message: cause instanceof Error ? cause.message : "The identity provider request failed."
});

function getBridge(): ElectronAuthBridge {
  const bridge = (window as Window & { axivestraAuth?: ElectronAuthBridge }).axivestraAuth;
  if (!bridge || bridge.isElectron !== true) {
    throw new Error("The AXIVESTRA Electron authentication bridge is unavailable.");
  }
  return bridge;
}

export function createElectronOpenSourceBackendClient(config: ElectronOpenSourceBackendConfig) {
  const bridge = getBridge();
  const listeners = new Set<AuthCallback>();
  let initPromise: Promise<void> | null = null;
  let unsubscribeBridge: (() => void) | null = null;
  let identityProvisionedFor = "";
  let lastAuthError = "";
  let identityProvisioning: Promise<void> | null = null;

  const emit = (event: AuthEvent, session: AuthSession | null) => {
    for (const callback of listeners) {
      try { callback(event, session); }
      catch (error) { console.error("AXIVESTRA Electron auth listener failed:", error); }
    }
  };

  const initialize = async () => {
    if (!initPromise) {
      initPromise = (async () => {
        await bridge.configure({
          keycloakUrl: config.keycloakUrl,
          realm: config.realm,
          nativeClientId: config.nativeClientId,
          nativeRedirectUri: config.nativeRedirectUri || "axivestra://auth/callback",
          postgrestUrl: config.postgrestUrl,
          apiUrl: config.apiUrl || ""
        });
      })().catch(error => {
        initPromise = null;
        throw error;
      });
    }
    return initPromise;
  };

  const getCurrentSession = async (): Promise<AuthSession | null> => {
    await initialize();
    return await bridge.getSession();
  };

  const getAccessToken = async (): Promise<string> => {
    await initialize();
    return await bridge.getAccessToken();
  };

  const provisionIdentity = async (token: string) => {
    const current = await getCurrentSession();
    const subject = current?.user.id || "";
    if (!subject) throw new Error("Sign in to your AXIVESTRA account before accessing cloud data.");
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
      try { return { data: { session: await getCurrentSession() }, error: null }; }
      catch (cause) { return { data: { session: null }, error: asAuthError(cause) }; }
    },
    getUser: async (): Promise<AuthResult<{ user: AuthUser | null }>> => {
      try {
        const session = await getCurrentSession();
        return { data: { user: session?.user || null }, error: null };
      } catch (cause) { return { data: { user: null }, error: asAuthError(cause) }; }
    },
    onAuthStateChange: (callback: AuthCallback) => {
      listeners.add(callback);
      if (!unsubscribeBridge) {
        unsubscribeBridge = bridge.onUpdate(payload => {
          lastAuthError = payload.error || "";
          if (payload.error) console.error("AXIVESTRA Electron authentication:", payload.error);
          identityProvisionedFor = "";
          emit(payload.event, payload.session);
        });
      }
      void getCurrentSession().then(async session => {
        callback("INITIAL_SESSION", session);
        if (!session) {
          const message = await bridge.getLastError().catch(() => "");
          if (message) {
            lastAuthError = message;
            callback("SIGNED_OUT", null);
          }
        }
      }).catch(error => {
        console.error("AXIVESTRA Electron session restore failed:", error);
        callback("INITIAL_SESSION", null);
      });
      return { data: { subscription: { unsubscribe: () => {
        listeners.delete(callback);
        if (listeners.size === 0 && unsubscribeBridge) {
          unsubscribeBridge();
          unsubscribeBridge = null;
        }
      } } } };
    },
    signInWithPassword: async ({ email }: { email: string; password?: string }) => {
      try {
        await initialize();
        await bridge.startLogin({ email: email.trim() });
        return { error: null };
      } catch (cause) { return { error: asAuthError(cause) }; }
    },
    signUp: async ({ email }: { email: string; password?: string; options?: { emailRedirectTo?: string } }) => {
      try {
        await initialize();
        await bridge.startLogin({ email: email.trim() });
        return { data: { user: null, session: null }, error: null };
      } catch (cause) { return { data: { user: null, session: null }, error: asAuthError(cause) }; }
    },
    resetPasswordForEmail: async (email: string) => {
      try {
        await initialize();
        await bridge.startLogin({ email: email.trim() });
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
        await bridge.signOut();
        identityProvisionedFor = "";
        lastAuthError = "";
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
    getLastAuthError: () => lastAuthError || bridge.getLastError()
  };
}
