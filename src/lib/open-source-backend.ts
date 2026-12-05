import Keycloak from "keycloak-js";
import { PostgrestClient } from "@supabase/postgrest-js";

type AuthEvent = "INITIAL_SESSION" | "SIGNED_IN" | "SIGNED_OUT" | "TOKEN_REFRESHED" | "USER_UPDATED";
type AuthSession = {
  access_token: string;
  refresh_token?: string;
  token_type: string;
  expires_in: number;
  expires_at: number;
  user: Record<string, unknown> & { id: string; email?: string };
};
type AuthResult<T> = { data: T; error: { message: string; code?: string } | null };
type AuthCallback = (event: AuthEvent, session: AuthSession | null) => void;

export type OpenSourceBackendConfig = {
  keycloakUrl: string;
  realm: string;
  clientId: string;
  postgrestUrl: string;
  apiUrl?: string;
};

const asAuthError = (cause: unknown) => ({
  message: cause instanceof Error ? cause.message : "The identity provider request failed."
});

export function createOpenSourceBackendClient(config: OpenSourceBackendConfig) {
  const listeners = new Set<AuthCallback>();
  const keycloak = new Keycloak({
    url: config.keycloakUrl.replace(/\/+$/, ""),
    realm: config.realm,
    clientId: config.clientId
  });
  let initPromise: Promise<boolean> | null = null;
  let identityProvisionedFor = "";
  let identityProvisioning: Promise<void> | null = null;

  const readSession = (): AuthSession | null => {
    if (!keycloak.authenticated || !keycloak.token || !keycloak.tokenParsed) return null;
    const claims = keycloak.tokenParsed as Record<string, unknown>;
    const expiresAt = typeof claims.exp === "number" ? claims.exp : Math.floor(Date.now() / 1000) + 60;
    const userId = typeof claims.sub === "string" ? claims.sub : "";
    if (!userId) return null;
    return {
      access_token: keycloak.token,
      refresh_token: keycloak.refreshToken,
      token_type: "bearer",
      expires_at: expiresAt,
      expires_in: Math.max(0, expiresAt - Math.floor(Date.now() / 1000)),
      user: {
        id: userId,
        email: typeof claims.email === "string" ? claims.email : undefined,
        user_metadata: {
          name: typeof claims.name === "string" ? claims.name : "",
          given_name: typeof claims.given_name === "string" ? claims.given_name : "",
          family_name: typeof claims.family_name === "string" ? claims.family_name : ""
        },
        app_metadata: { provider: "keycloak" }
      }
    };
  };

  const emit = (event: AuthEvent) => {
    const current = readSession();
    for (const callback of listeners) {
      try { callback(event, current); } catch (error) {
        console.error("AXIVESTRA auth listener failed:", error);
      }
    }
  };

  keycloak.onAuthSuccess = () => emit("SIGNED_IN");
  keycloak.onAuthLogout = () => emit("SIGNED_OUT");
  keycloak.onAuthRefreshSuccess = () => emit("TOKEN_REFRESHED");
  keycloak.onAuthRefreshError = () => emit("SIGNED_OUT");

  const initialize = async (): Promise<boolean> => {
    if (!initPromise) {
      initPromise = keycloak.init({
        onLoad: "check-sso",
        flow: "standard",
        pkceMethod: "S256",
        responseMode: "fragment",
        checkLoginIframe: false,
        enableLogging: false
      }).then(authenticated => {
        emit("INITIAL_SESSION");
        return authenticated;
      }).catch(error => {
        initPromise = null;
        throw error;
      });
    }
    return initPromise;
  };

  const getAccessToken = async (): Promise<string> => {
    await initialize();
    if (!keycloak.authenticated || !keycloak.token) {
      throw new Error("Sign in to your AXIVESTRA account before accessing cloud data.");
    }
    try {
      await keycloak.updateToken(30);
    } catch {
      keycloak.clearToken();
      emit("SIGNED_OUT");
      throw new Error("Your AXIVESTRA session expired. Sign in again.");
    }
    if (!keycloak.token) throw new Error("The identity provider did not return an access token.");
    return keycloak.token;
  };

  const provisionIdentity = async (token: string) => {
    const subject = keycloak.subject || "";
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
        if (keycloak.authenticated) await getAccessToken();
        return { data: { session: readSession() }, error: null };
      } catch (cause) {
        return { data: { session: null }, error: asAuthError(cause) };
      }
    },
    getUser: async (): Promise<AuthResult<{ user: AuthSession["user"] | null }>> => {
      try {
        await initialize();
        if (keycloak.authenticated) await getAccessToken();
        return { data: { user: readSession()?.user || null }, error: null };
      } catch (cause) {
        return { data: { user: null }, error: asAuthError(cause) };
      }
    },
    onAuthStateChange: (callback: AuthCallback) => {
      listeners.add(callback);
      void initialize().then(() => callback("INITIAL_SESSION", readSession())).catch(error => {
        console.error("AXIVESTRA Keycloak initialization failed:", error);
      });
      return { data: { subscription: { unsubscribe: () => listeners.delete(callback) } } };
    },
    signInWithPassword: async ({ email }: { email: string; password?: string }) => {
      try {
        await initialize();
        await keycloak.login({
          loginHint: email.trim(),
          redirectUri: window.location.href,
          scope: "openid"
        });
        return { error: null };
      } catch (cause) { return { error: asAuthError(cause) }; }
    },
    signUp: async ({ email }: { email: string; password?: string; options?: { emailRedirectTo?: string } }) => {
      try {
        await initialize();
        await keycloak.register({
          loginHint: email.trim(),
          redirectUri: window.location.href,
          scope: "openid"
        });
        return { data: { user: null, session: null }, error: null };
      } catch (cause) { return { data: { user: null, session: null }, error: asAuthError(cause) }; }
    },
    resetPasswordForEmail: async (email: string) => {
      try {
        await initialize();
        // Keycloak owns the password reset ceremony. Its login page displays the
        // "Forgot Password?" action when resetPasswordAllowed is enabled on the realm.
        await keycloak.login({ loginHint: email.trim(), redirectUri: window.location.href });
        return { data: {}, error: null };
      } catch (cause) { return { data: {}, error: asAuthError(cause) }; }
    },
    updateUser: async () => ({
      data: { user: null },
      error: { message: "Password changes are handled by the Keycloak account/recovery screens. AXIVESTRA does not send a new password through its application API." }
    }),
    signOut: async () => {
      try {
        await initialize();
        identityProvisionedFor = "";
        await keycloak.logout({ redirectUri: window.location.origin + window.location.pathname });
        return { error: null };
      } catch (cause) { return { error: asAuthError(cause) }; }
    }
  };

  const functions = {
    invoke: async (name: string, options: { body?: unknown; method?: string; headers?: Record<string, string> } = {}) => {
      const routes: Record<string, string> = {
        "invite-company-member": "/v1/functions/invite-company-member",
        "accept-company-invitation": "/v1/functions/accept-company-invitation",
        "revoke-company-invitation": "/v1/functions/revoke-company-invitation"
      };
      const path = routes[name];
      if (!path || !config.apiUrl) {
        return { data: null, error: { message: "This AXIVESTRA function has not yet been ported to the open-source API." } };
      }
      try {
        const token = await getAccessToken();
        const response = await fetch(config.apiUrl.replace(/\/+$/, "") + path, {
          method: options.method || "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + token,
            ...(options.headers || {})
          },
          body: JSON.stringify(options.body || {}),
          cache: "no-store"
        });
        const raw = await response.text();
        let data: unknown = {};
        try { data = raw ? JSON.parse(raw) : {}; } catch { data = { error: "The AXIVESTRA API returned an unreadable response." }; }
        if (!response.ok) {
          const message = data && typeof data === "object" && "error" in data
            ? String((data as { error: unknown }).error)
            : "The AXIVESTRA API request failed.";
          return { data: null, error: { message, code: String(response.status) } };
        }
        return { data, error: null };
      } catch (cause) {
        return { data: null, error: asAuthError(cause) };
      }
    }
  };

  return {
    auth,
    functions,
    from: (table: string) => rest.from(table),
    rpc: (name: string, args?: Record<string, unknown>) => rest.rpc(name, args)
  };
}
