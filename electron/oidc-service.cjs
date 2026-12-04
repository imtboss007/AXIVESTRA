const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const path = require("node:path");

const SESSION_FILE = "axivestra-oidc-session.bin";
const PENDING_FILE = "axivestra-oidc-pending.bin";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const TRANSACTION_TTL_MS = 10 * 60 * 1000;

function requireText(value, label, maxLength = 2048) {
  if (typeof value !== "string" || !value.trim() || value.length > maxLength) {
    throw new Error(label + " is invalid.");
  }
  return value;
}

function normalizeBaseUrl(value, label) {
  const url = new URL(requireText(value, label, 2048));
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && loopback)) {
    throw new Error(label + " must use HTTPS outside loopback development.");
  }
  if (url.username || url.password || url.search || url.hash) {
    throw new Error(label + " must not contain credentials, query or fragment.");
  }
  return url.href.replace(/\/+$/, "");
}

function normalizeRedirect(value) {
  const url = new URL(requireText(value, "Native OIDC redirect URI", 256));
  if (url.protocol !== "axivestra:" || url.hostname !== "auth" ||
      url.pathname !== "/callback" || url.username || url.password ||
      url.search || url.hash) {
    throw new Error("Electron OIDC redirect must be exactly axivestra://auth/callback.");
  }
  return url.href;
}

function randomBase64Url() {
  return crypto.randomBytes(32).toString("base64url");
}

function createTransaction() {
  const codeVerifier = randomBase64Url();
  const codeChallenge = crypto.createHash("sha256").update(codeVerifier, "ascii").digest("base64url");
  return Object.freeze({
    state: randomBase64Url(),
    nonce: randomBase64Url(),
    codeVerifier,
    codeChallenge,
    codeChallengeMethod: "S256"
  });
}

function buildAuthorizationUrl(config, transaction, loginHint) {
  const url = new URL(config.issuer + "/protocol/openid-connect/auth");
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("redirect_uri", config.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("response_mode", "query");
  url.searchParams.set("scope", "openid profile email");
  url.searchParams.set("state", transaction.state);
  url.searchParams.set("nonce", transaction.nonce);
  url.searchParams.set("code_challenge", transaction.codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("prompt", "login");
  if (loginHint !== undefined) {
    url.searchParams.set("login_hint", requireText(loginHint, "Login hint", 254));
  }
  return url.href;
}

function parseCallback(callbackUrl, redirectUri, expectedState, issuer) {
  const callback = new URL(requireText(callbackUrl, "OIDC callback URL", 8192));
  const expected = new URL(normalizeRedirect(redirectUri));
  if (callback.protocol !== expected.protocol || callback.host !== expected.host ||
      callback.pathname !== expected.pathname || callback.username || callback.password ||
      callback.hash) {
    throw new Error("OIDC callback does not match the exact registered redirect URI.");
  }
  if (callback.searchParams.has("access_token") || callback.searchParams.has("id_token")) {
    throw new Error("Implicit or hybrid token responses are not accepted.");
  }
  const states = callback.searchParams.getAll("state");
  if (states.length !== 1) throw new Error("OIDC callback must contain exactly one state value.");
  const received = Buffer.from(states[0], "utf8");
  const expectedBytes = Buffer.from(requireText(expectedState, "Expected OIDC state", 256), "utf8");
  if (received.length !== expectedBytes.length || !crypto.timingSafeEqual(received, expectedBytes)) {
    throw new Error("OIDC state validation failed.");
  }
  const issuerValues = callback.searchParams.getAll("iss");
  if (issuerValues.length > 1 ||
      (issuerValues.length === 1 && issuerValues[0] !== issuer)) {
    throw new Error("OIDC response issuer validation failed.");
  }
  const errors = callback.searchParams.getAll("error");
  if (errors.length > 1) throw new Error("OIDC callback contains duplicate error values.");
  if (errors.length === 1) {
    const code = requireText(errors[0], "OIDC provider error", 128);
    throw new Error("Keycloak authorization failed: " + code);
  }
  const codes = callback.searchParams.getAll("code");
  if (codes.length !== 1 || !codes[0] || codes[0].length > 4096) {
    throw new Error("OIDC callback must contain exactly one authorization code.");
  }
  return { code: codes[0], state: states[0] };
}

function createCodeForm({ code, redirectUri, clientId, codeVerifier }) {
  return new URLSearchParams({
    grant_type: "authorization_code",
    code: requireText(code, "Authorization code", 4096),
    redirect_uri: normalizeRedirect(redirectUri),
    client_id: requireText(clientId, "OIDC client ID", 256),
    code_verifier: requireText(codeVerifier, "PKCE verifier", 128)
  });
}

function createRefreshForm({ refreshToken, clientId }) {
  return new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: requireText(refreshToken, "Refresh token", 8192),
    client_id: requireText(clientId, "OIDC client ID", 256)
  });
}

function createElectronOidcService({ app, shell, safeStorage, ipcMain, notify = () => {}, isTrustedSender = () => true }) {
  if (!app || !shell || !safeStorage || !ipcMain) {
    throw new Error("Electron OIDC requires app, shell, safeStorage and ipcMain.");
  }

  const sessionPath = path.join(app.getPath("userData"), SESSION_FILE);
  const pendingPath = path.join(app.getPath("userData"), PENDING_FILE);
  let config = null;
  let callbackQueue = Promise.resolve();
  let lastError = "";
  let refreshPromise = null;
  const handledCallbacks = new Set();

  function requireSecureStorage() {
    if (typeof safeStorage.isEncryptionAvailable !== "function" ||
        !safeStorage.isEncryptionAvailable()) {
      throw new Error("AXIVESTRA sign-in is disabled because OS-backed secure storage is unavailable.");
    }
    const backend = typeof safeStorage.getSelectedStorageBackend === "function"
      ? safeStorage.getSelectedStorageBackend() : "";
    if (process.platform === "linux" && backend === "basic_text") {
      throw new Error("AXIVESTRA sign-in is disabled because the Linux secret store is unavailable.");
    }
  }

  async function writeEncrypted(filePath, value) {
    requireSecureStorage();
    const encrypted = safeStorage.encryptString(JSON.stringify(value));
    const temporary = filePath + ".tmp";
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(temporary, encrypted, { mode: 0o600 });
    await fs.rename(temporary, filePath);
  }

  async function readEncrypted(filePath) {
    requireSecureStorage();
    let encrypted;
    try {
      encrypted = await fs.readFile(filePath);
    } catch (error) {
      if (error && error.code === "ENOENT") return null;
      throw error;
    }
    try {
      const raw = safeStorage.decryptString(encrypted);
      return JSON.parse(raw);
    } catch {
      throw new Error("AXIVESTRA secure sign-in data could not be decrypted. Sign in again.");
    }
  }

  async function removeEncrypted(filePath) {
    await fs.rm(filePath, { force: true });
  }

  function configure(input) {
    if (!input || typeof input !== "object") throw new Error("Open-source identity configuration is missing.");
    const base = normalizeBaseUrl(input.keycloakUrl, "Keycloak URL");
    const realm = requireText(input.realm, "Keycloak realm", 128);
    if (!/^[A-Za-z0-9._-]+$/.test(realm)) throw new Error("Keycloak realm name is invalid.");
    const clientId = requireText(input.nativeClientId, "Native OIDC client ID", 256);
    const redirectUri = normalizeRedirect(input.nativeRedirectUri || "axivestra://auth/callback");
    const postgrestUrl = normalizeBaseUrl(input.postgrestUrl, "PostgREST URL");
    const apiUrl = normalizeBaseUrl(input.apiUrl, "AXIVESTRA API URL");
    const issuer = base + "/realms/" + encodeURIComponent(realm);
    config = Object.freeze({
      keycloakUrl: base, realm, issuer, clientId, redirectUri, postgrestUrl, apiUrl
    });
    return { configured: true, platform: process.platform };
  }

  async function tokenRequest(form) {
    const response = await fetch(config.issuer + "/protocol/openid-connect/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body: form.toString(),
      cache: "no-store"
    });
    const raw = await response.text();
    let payload;
    try { payload = raw ? JSON.parse(raw) : {}; }
    catch { throw new Error("Keycloak returned an unreadable token response."); }
    if (!response.ok) {
      const message = typeof payload.error_description === "string"
        ? payload.error_description : "Keycloak token exchange failed.";
      throw new Error(message.slice(0, 500));
    }
    return payload;
  }

  async function verifyIdToken(idToken, expectedNonce, expectedSubject) {
    const { createRemoteJWKSet, jwtVerify } = await import("jose");
    const jwks = createRemoteJWKSet(new URL(config.issuer + "/protocol/openid-connect/certs"));
    const verified = await jwtVerify(idToken, jwks, {
      issuer: config.issuer,
      audience: config.clientId,
      algorithms: ["RS256"]
    });
    if (expectedNonce !== undefined && verified.payload.nonce !== expectedNonce) {
      throw new Error("Keycloak ID token nonce validation failed.");
    }
    if (typeof verified.payload.sub !== "string" || !UUID_PATTERN.test(verified.payload.sub)) {
      throw new Error("Keycloak returned an invalid AXIVESTRA identity subject.");
    }
    if (expectedSubject && verified.payload.sub !== expectedSubject) {
      throw new Error("Keycloak ID token subject changed unexpectedly.");
    }
    return verified.payload.sub;
  }

  async function getApiIdentity(accessToken) {
    const response = await fetch(config.apiUrl + "/v1/session", {
      method: "GET",
      headers: { Authorization: "Bearer " + accessToken, Accept: "application/json" },
      cache: "no-store"
    });
    const raw = await response.text();
    let body;
    try { body = raw ? JSON.parse(raw) : {}; }
    catch { throw new Error("The AXIVESTRA API returned an unreadable session response."); }
    if (!response.ok) {
      throw new Error(typeof body.error === "string"
        ? body.error.slice(0, 500) : "The AXIVESTRA API rejected the access token.");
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
  }

  async function validateTokenPayload(payload, prior) {
    const accessToken = typeof payload.access_token === "string" ? payload.access_token : "";
    const refreshToken = typeof payload.refresh_token === "string"
      ? payload.refresh_token : prior && prior.refreshToken || "";
    const idToken = typeof payload.id_token === "string"
      ? payload.id_token : prior && prior.idToken || "";
    const expiresIn = typeof payload.expires_in === "number" ? payload.expires_in : 0;
    if (!accessToken || !refreshToken || !idToken || expiresIn <= 0) {
      throw new Error("Keycloak did not return a complete token set.");
    }
    const user = await getApiIdentity(accessToken);
    const idTokenSubject = await verifyIdToken(idToken, undefined, user.id);
    if (idTokenSubject !== user.id) throw new Error("Keycloak identity and API identity do not match.");
    return {
      accessToken, refreshToken, idToken,
      expiresAt: Math.floor(Date.now() / 1000) + expiresIn,
      user
    };
  }

  function publicSession(session) {
    if (!session) return null;
    return {
      access_token: session.accessToken,
      token_type: "bearer",
      expires_at: session.expiresAt,
      expires_in: Math.max(0, session.expiresAt - Math.floor(Date.now() / 1000)),
      user: session.user
    };
  }

  async function readSession() {
    return await readEncrypted(sessionPath);
  }

  async function saveSession(session, event = "SIGNED_IN") {
    await writeEncrypted(sessionPath, session);
    lastError = "";
    notify({ event, session: publicSession(session), error: "" });
    return publicSession(session);
  }

  async function clearSession(event = "SIGNED_OUT") {
    await removeEncrypted(sessionPath);
    lastError = "";
    notify({ event, session: null, error: "" });
  }

  async function refreshSession(prior) {
    const payload = await tokenRequest(createRefreshForm({
      refreshToken: prior.refreshToken, clientId: config.clientId
    }));
    const next = await validateTokenPayload(payload, prior);
    await writeEncrypted(sessionPath, next);
    notify({ event: "TOKEN_REFRESHED", session: publicSession(next), error: "" });
    return next;
  }

  async function currentSession() {
    requireSecureStorage();
    let session = await readSession();
    if (!session) return null;
    if (typeof session.accessToken !== "string" ||
        typeof session.refreshToken !== "string" ||
        typeof session.idToken !== "string" ||
        typeof session.expiresAt !== "number" ||
        !session.user || typeof session.user.id !== "string" ||
        !UUID_PATTERN.test(session.user.id)) {
      await removeEncrypted(sessionPath);
      return null;
    }
    if (session.expiresAt > Math.floor(Date.now() / 1000) + 45) return session;
    if (!refreshPromise) {
      refreshPromise = refreshSession(session).finally(() => { refreshPromise = null; });
    }
    try {
      session = await refreshPromise;
      return session;
    } catch (error) {
      await clearSession();
      throw error;
    }
  }

  async function startLogin(options = {}) {
    if (!config) throw new Error("The native Keycloak provider is not configured for this build.");
    requireSecureStorage();
    const transaction = createTransaction();
    const pending = {
      transaction,
      redirectUri: config.redirectUri,
      createdAt: Date.now()
    };
    await writeEncrypted(pendingPath, pending);
    const authorizationUrl = buildAuthorizationUrl(config, transaction, options.email);
    await shell.openExternal(authorizationUrl);
    return { started: true };
  }

  async function handleCallback(callbackUrl) {
    if (typeof callbackUrl !== "string" || !callbackUrl.startsWith("axivestra://auth/callback")) return { ignored: true };
    if (handledCallbacks.has(callbackUrl)) return { duplicate: true };
    handledCallbacks.add(callbackUrl);
    if (handledCallbacks.size > 20) handledCallbacks.clear();
    try {
      if (!config) throw new Error("The native Keycloak provider is not configured for this build.");
      const pending = await readEncrypted(pendingPath);
      if (!pending || !pending.transaction || Date.now() - pending.createdAt > TRANSACTION_TTL_MS) {
        await removeEncrypted(pendingPath);
        throw new Error("The Electron sign-in request expired. Start again.");
      }
      const result = parseCallback(callbackUrl, pending.redirectUri, pending.transaction.state, config.issuer);
      await removeEncrypted(pendingPath);
      const tokens = await tokenRequest(createCodeForm({
        code: result.code,
        redirectUri: pending.redirectUri,
        clientId: config.clientId,
        codeVerifier: pending.transaction.codeVerifier
      }));
      const idToken = typeof tokens.id_token === "string" ? tokens.id_token : "";
      if (!idToken) throw new Error("Keycloak did not return an ID token.");
      await verifyIdToken(idToken, pending.transaction.nonce);
      const session = await validateTokenPayload(tokens);
      const idTokenSubject = await verifyIdToken(idToken, pending.transaction.nonce);
      if (session.user.id !== idTokenSubject) throw new Error("Keycloak ID token and API session subjects do not match.");
      await saveSession(session, "SIGNED_IN");
      return { success: true };
    } catch (error) {
      lastError = error instanceof Error ? error.message : "Electron Keycloak sign-in failed.";
      notify({ event: "SIGNED_OUT", session: null, error: lastError });
      return { success: false, error: lastError };
    }
  }

  function enqueueCallback(callbackUrl) {
    callbackQueue = callbackQueue.then(() => handleCallback(callbackUrl)).catch(error => {
      lastError = error instanceof Error ? error.message : "Electron OIDC callback failed.";
      notify({ event: "SIGNED_OUT", session: null, error: lastError });
    });
    return callbackQueue;
  }

  const assertTrustedSender = event => {
    if (!isTrustedSender(event)) throw new Error("AXIVESTRA authentication IPC is restricted to the trusted application window.");
  };
  ipcMain.handle("axivestra:auth:configure", (event, input) => {
    assertTrustedSender(event);
    return configure(input);
  });
  ipcMain.handle("axivestra:auth:start-login", (event, input) => {
    assertTrustedSender(event);
    return startLogin(input || {});
  });
  ipcMain.handle("axivestra:auth:get-session", async event => {
    assertTrustedSender(event);
    return publicSession(await currentSession());
  });
  ipcMain.handle("axivestra:auth:get-access-token", async event => {
    assertTrustedSender(event);
    const session = await currentSession();
    if (!session) throw new Error("Sign in to your AXIVESTRA account before accessing cloud data.");
    return session.accessToken;
  });
  ipcMain.handle("axivestra:auth:sign-out", async event => {
    assertTrustedSender(event);
    await removeEncrypted(pendingPath);
    await clearSession();
    return { success: true };
  });
  ipcMain.handle("axivestra:auth:get-last-error", event => {
    assertTrustedSender(event);
    return lastError;
  });

  return {
    configure,
    handleCallback: enqueueCallback,
    getLastError: () => lastError
  };
}

module.exports = {
  createElectronOidcService,
  createTransaction,
  buildAuthorizationUrl,
  normalizeRedirect,
  parseCallback,
  createCodeForm,
  createRefreshForm
};
