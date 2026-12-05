const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const {
  createElectronOidcService,
  createTransaction,
  buildAuthorizationUrl,
  normalizeRedirect,
  parseCallback,
  createCodeForm,
  createRefreshForm
} = require("./oidc-service.cjs");

const issuer = "https://identity.example.test/realms/axivestra";
const redirectUri = "axivestra://auth/callback";
const config = {
  issuer,
  clientId: "axivestra-desktop",
  redirectUri,
  postgrestUrl: "https://db.example.test",
  apiUrl: "https://api.example.test"
};

test("Electron PKCE transaction uses distinct random state, nonce and S256 verifier", () => {
  const transaction = createTransaction();
  assert.match(transaction.state, /^[A-Za-z0-9_-]{43}$/);
  assert.match(transaction.nonce, /^[A-Za-z0-9_-]{43}$/);
  assert.match(transaction.codeVerifier, /^[A-Za-z0-9_-]{43}$/);
  assert.match(transaction.codeChallenge, /^[A-Za-z0-9_-]{43}$/);
  assert.equal(transaction.codeChallengeMethod, "S256");
  assert.notEqual(transaction.state, transaction.nonce);
  assert.equal(
    transaction.codeChallenge,
    crypto.createHash("sha256").update(transaction.codeVerifier, "ascii").digest("base64url")
  );
});

test("Electron authorization uses exact registered callback and public-client PKCE", () => {
  const transaction = createTransaction();
  const url = new URL(buildAuthorizationUrl(config, transaction, "member@example.test"));
  assert.equal(url.origin, "https://identity.example.test");
  assert.equal(url.pathname, "/realms/axivestra/protocol/openid-connect/auth");
  assert.equal(url.searchParams.get("client_id"), "axivestra-desktop");
  assert.equal(url.searchParams.get("redirect_uri"), redirectUri);
  assert.equal(url.searchParams.get("response_type"), "code");
  assert.equal(url.searchParams.get("code_challenge_method"), "S256");
  assert.equal(url.searchParams.get("code_challenge"), transaction.codeChallenge);
  assert.equal(url.searchParams.get("state"), transaction.state);
  assert.equal(url.searchParams.get("nonce"), transaction.nonce);
  assert.equal(url.searchParams.get("login_hint"), "member@example.test");
  assert.equal(url.searchParams.has("client_secret"), false);
  assert.equal(url.searchParams.has("access_token"), false);
});

test("Electron callback requires exact protocol, host, path and state", () => {
  const transaction = createTransaction();
  const callback = redirectUri + "?code=one-use-code&state=" + encodeURIComponent(transaction.state);
  assert.deepEqual(parseCallback(callback, redirectUri, transaction.state, issuer), {
    code: "one-use-code",
    state: transaction.state
  });
  assert.throws(() => normalizeRedirect("axivestra://other/callback"), /exactly axivestra/);
  assert.throws(() => parseCallback(
    "axivestra://auth/callback?code=x&state=bad",
    redirectUri,
    transaction.state,
    issuer
  ), /state validation failed/);
  assert.throws(() => parseCallback(
    "axivestra://auth/other?code=x&state=" + transaction.state,
    redirectUri,
    transaction.state,
    issuer
  ), /exact registered redirect URI/);
});

test("Electron callback rejects duplicate code, duplicate state and implicit tokens", () => {
  const transaction = createTransaction();
  const state = encodeURIComponent(transaction.state);
  assert.throws(() => parseCallback(
    redirectUri + "?code=x&code=y&state=" + state,
    redirectUri, transaction.state, issuer
  ), /exactly one authorization code/);
  assert.throws(() => parseCallback(
    redirectUri + "?code=x&state=" + state + "&state=" + state,
    redirectUri, transaction.state, issuer
  ), /exactly one state/);
  assert.throws(() => parseCallback(
    redirectUri + "?access_token=x&state=" + state,
    redirectUri, transaction.state, issuer
  ), /Implicit or hybrid/);
  assert.throws(() => parseCallback(
    redirectUri + "?code=x&state=" + state + "&iss=https%3A%2F%2Fevil.example",
    redirectUri, transaction.state, issuer
  ), /issuer validation failed/);
});

test("Electron token forms use only authorization-code PKCE and refresh grants", () => {
  const code = createCodeForm({
    code: "single-use-code",
    redirectUri,
    clientId: "axivestra-desktop",
    codeVerifier: "A".repeat(43)
  });
  assert.equal(code.get("grant_type"), "authorization_code");
  assert.equal(code.get("code_verifier"), "A".repeat(43));
  assert.equal(code.has("client_secret"), false);
  const refresh = createRefreshForm({ refreshToken: "refresh-token", clientId: "axivestra-desktop" });
  assert.equal(refresh.get("grant_type"), "refresh_token");
  assert.equal(refresh.has("client_secret"), false);
});

test("Electron auth refuses login when the operating-system secure store is unavailable", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "axivestra-oidc-"));
  const handlers = new Map();
  const safeStorage = {
    isEncryptionAvailable: () => false,
    encryptString: value => Buffer.from(value),
    decryptString: value => value.toString("utf8")
  };
  const service = createElectronOidcService({
    app: { getPath: () => dir },
    shell: { openExternal: async () => {} },
    safeStorage,
    ipcMain: { handle: (name, handler) => handlers.set(name, handler) }
  });
  const event = { sender: {} };
  await handlers.get("axivestra:auth:configure")(event, {
    keycloakUrl: "https://identity.example.test",
    realm: "axivestra",
    nativeClientId: "axivestra-desktop",
    nativeRedirectUri: redirectUri,
    postgrestUrl: "https://db.example.test",
    apiUrl: "https://api.example.test"
  });
  await assert.rejects(
    handlers.get("axivestra:auth:start-login")(event, { email: "member@example.test" }),
    /OS-backed secure storage is unavailable/
  );
  await fs.rm(dir, { recursive: true, force: true });
});

test("Electron auth IPC rejects messages from an untrusted renderer", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "axivestra-oidc-"));
  const handlers = new Map();
  const safeStorage = {
    isEncryptionAvailable: () => true,
    getSelectedStorageBackend: () => "gnome_libsecret",
    encryptString: value => Buffer.from(value, "utf8"),
    decryptString: value => value.toString("utf8")
  };
  createElectronOidcService({
    app: { getPath: () => dir },
    shell: { openExternal: async () => {} },
    safeStorage,
    ipcMain: { handle: (name, handler) => handlers.set(name, handler) },
    isTrustedSender: event => event.sender && event.sender.trusted === true
  });
  await assert.rejects(
    handlers.get("axivestra:auth:get-session")({ sender: { trusted: false } }),
    /restricted to the trusted application window/
  );
  await fs.rm(dir, { recursive: true, force: true });
});

test("Electron login persists its pending PKCE transaction only through safeStorage", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "axivestra-oidc-"));
  const handlers = new Map();
  const opened = [];
  const safeStorage = {
    isEncryptionAvailable: () => true,
    getSelectedStorageBackend: () => "gnome_libsecret",
    encryptString: value => Buffer.from("encrypted:" + Buffer.from(value, "utf8").toString("base64"), "utf8"),
    decryptString: value => Buffer.from(value.toString("utf8").slice("encrypted:".length), "base64").toString("utf8")
  };
  const service = createElectronOidcService({
    app: { getPath: () => dir },
    shell: { openExternal: async url => opened.push(url) },
    safeStorage,
    ipcMain: { handle: (name, handler) => handlers.set(name, handler) }
  });
  const event = { sender: { trusted: true } };
  await handlers.get("axivestra:auth:configure")(event, {
    keycloakUrl: "https://identity.example.test",
    realm: "axivestra",
    nativeClientId: "axivestra-desktop",
    nativeRedirectUri: redirectUri,
    postgrestUrl: "https://db.example.test",
    apiUrl: "https://api.example.test"
  });
  await handlers.get("axivestra:auth:start-login")(event, { email: "member@example.test" });
  assert.equal(opened.length, 1);
  const authUrl = new URL(opened[0]);
  assert.equal(authUrl.origin, "https://identity.example.test");
  assert.equal(authUrl.searchParams.get("redirect_uri"), redirectUri);
  assert.equal(authUrl.searchParams.get("code_challenge_method"), "S256");
  assert.equal(authUrl.searchParams.get("login_hint"), "member@example.test");
  const pendingPath = path.join(dir, "axivestra-oidc-pending.bin");
  const encrypted = await fs.readFile(pendingPath);
  const raw = encrypted.toString("utf8");
  assert.ok(raw.startsWith("encrypted:"));
  assert.equal(raw.includes(authUrl.searchParams.get("state")), false);
  const pending = JSON.parse(safeStorage.decryptString(encrypted));
  assert.equal(pending.transaction.state, authUrl.searchParams.get("state"));
  assert.equal(pending.transaction.codeChallenge, authUrl.searchParams.get("code_challenge"));
  assert.ok(pending.transaction.codeVerifier);
  await fs.rm(dir, { recursive: true, force: true });
});
