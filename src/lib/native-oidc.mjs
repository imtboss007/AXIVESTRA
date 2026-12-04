function encodeBase64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function secureRandom(cryptoApi, length) {
  if (!cryptoApi || typeof cryptoApi.getRandomValues !== "function" || !cryptoApi.subtle) {
    throw new Error("A cryptographically secure Web Crypto implementation is required.");
  }
  const bytes = new Uint8Array(length);
  cryptoApi.getRandomValues(bytes);
  return bytes;
}

function requireText(value, name, maxLength=2048) {
  if (typeof value !== "string" || !value.trim() || value.length > maxLength) {
    throw new Error(name + " is invalid.");
  }
  return value;
}

function normalizedIssuer(value) {
  const issuer = new URL(requireText(value, "OIDC issuer", 1024));
  const isLocalHttp = issuer.protocol === "http:" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(issuer.hostname);
  if (issuer.protocol !== "https:" && !isLocalHttp) {
    throw new Error("OIDC issuer must use HTTPS outside loopback development.");
  }
  if (issuer.username || issuer.password || issuer.search || issuer.hash) {
    throw new Error("OIDC issuer must not contain credentials, a query or a fragment.");
  }
  return issuer.href.replace(/\/+$/, "");
}

function normalizedRedirect(value) {
  const redirect = new URL(requireText(value, "OIDC redirect URI", 1024));
  if (!redirect.protocol || redirect.username || redirect.password || redirect.search || redirect.hash) {
    throw new Error("OIDC redirect URI must be a fixed application callback without credentials, query or fragment.");
  }
  if (["http:", "https:"].includes(redirect.protocol)) {
    const isLocalHttp = redirect.protocol === "http:" &&
      ["localhost", "127.0.0.1", "[::1]"].includes(redirect.hostname);
    if (redirect.protocol !== "https:" && !isLocalHttp) {
      throw new Error("OIDC redirect URI must use HTTPS outside loopback development.");
    }
  } else if (!/^[a-z][a-z0-9+.-]*:$/.test(redirect.protocol)) {
    throw new Error("OIDC redirect URI scheme is invalid.");
  }
  return redirect;
}

function constantTimeEqual(left, right) {
  if (typeof left !== "string" || typeof right !== "string") return false;
  let difference = left.length ^ right.length;
  const count = Math.max(left.length, right.length);
  for (let index=0; index<count; index++) {
    difference |= (left.charCodeAt(index % Math.max(left.length, 1)) || 0) ^
      (right.charCodeAt(index % Math.max(right.length, 1)) || 0);
  }
  return difference === 0;
}

export class OidcAuthorizationError extends Error {
  constructor(code) {
    super("The identity provider did not complete authorization (" + code + ").");
    this.name = "OidcAuthorizationError";
    this.code = code;
  }
}

export async function createPkceTransaction(cryptoApi=globalThis.crypto) {
  const state = encodeBase64Url(secureRandom(cryptoApi, 32));
  const nonce = encodeBase64Url(secureRandom(cryptoApi, 32));
  const codeVerifier = encodeBase64Url(secureRandom(cryptoApi, 32));
  const digest = await cryptoApi.subtle.digest("SHA-256", new TextEncoder().encode(codeVerifier));
  const codeChallenge = encodeBase64Url(new Uint8Array(digest));
  return Object.freeze({
    state,
    nonce,
    codeVerifier,
    codeChallenge,
    codeChallengeMethod: "S256"
  });
}

export function buildAuthorizationUrl({
  issuer, clientId, redirectUri, transaction, scopes=["openid","profile","email"], prompt, loginHint
}) {
  const authority = normalizedIssuer(issuer);
  const client = requireText(clientId, "OIDC client ID", 256);
  const redirect = normalizedRedirect(redirectUri);
  if (!transaction || typeof transaction !== "object") throw new Error("A PKCE transaction is required.");
  const state = requireText(transaction.state, "OIDC state", 256);
  const nonce = requireText(transaction.nonce, "OIDC nonce", 256);
  const challenge = requireText(transaction.codeChallenge, "PKCE challenge", 256);
  if (transaction.codeChallengeMethod !== "S256" || !/^[A-Za-z0-9_-]{43,128}$/.test(challenge)) {
    throw new Error("Only PKCE S256 challenges are supported.");
  }
  if (!Array.isArray(scopes) || !scopes.includes("openid") || scopes.some(scope =>
    typeof scope !== "string" || !/^[A-Za-z0-9:_-]{1,64}$/.test(scope)
  )) throw new Error("OIDC scopes are invalid; the openid scope is required.");

  const endpoint = new URL(authority + "/protocol/openid-connect/auth");
  endpoint.searchParams.set("client_id", client);
  endpoint.searchParams.set("redirect_uri", redirect.href);
  endpoint.searchParams.set("response_type", "code");
  endpoint.searchParams.set("response_mode", "query");
  endpoint.searchParams.set("scope", scopes.join(" "));
  endpoint.searchParams.set("state", state);
  endpoint.searchParams.set("nonce", nonce);
  endpoint.searchParams.set("code_challenge", challenge);
  endpoint.searchParams.set("code_challenge_method", "S256");
  if (prompt !== undefined) {
    if (!["login","none","consent","select_account"].includes(prompt)) throw new Error("OIDC prompt is invalid.");
    endpoint.searchParams.set("prompt", prompt);
  }
  if (loginHint !== undefined) endpoint.searchParams.set("login_hint", requireText(loginHint, "OIDC login hint", 254));
  return endpoint.href;
}

export function parseAuthorizationResponse({ callbackUrl, redirectUri, expectedState, issuer }) {
  const callback = new URL(requireText(callbackUrl, "OIDC callback URL", 8192));
  const expected = normalizedRedirect(redirectUri);
  if (callback.protocol !== expected.protocol ||
      callback.host !== expected.host ||
      callback.pathname !== expected.pathname ||
      callback.username || callback.password || callback.hash) {
    throw new Error("OIDC callback does not match the registered redirect URI.");
  }
  if (callback.searchParams.has("access_token") || callback.searchParams.has("id_token") ||
      callback.hash.includes("access_token") || callback.hash.includes("id_token")) {
    throw new Error("Implicit and hybrid token responses are not accepted; use authorization code with PKCE.");
  }

  const states = callback.searchParams.getAll("state");
  if (states.length !== 1 || !constantTimeEqual(states[0], requireText(expectedState, "Expected OIDC state", 256))) {
    throw new Error("OIDC state validation failed.");
  }

  const issuerValues = callback.searchParams.getAll("iss");
  if (issuerValues.length > 1 || (issuerValues.length === 1 && issuer && issuerValues[0] !== normalizedIssuer(issuer))) {
    throw new Error("OIDC response issuer validation failed.");
  }

  const errors = callback.searchParams.getAll("error");
  if (errors.length > 1) throw new Error("OIDC callback contains duplicate error values.");
  if (errors.length === 1) throw new OidcAuthorizationError(errors[0]);

  const codes = callback.searchParams.getAll("code");
  if (codes.length !== 1 || !codes[0] || codes[0].length > 4096) {
    throw new Error("OIDC callback must contain exactly one authorization code.");
  }
  return Object.freeze({ code: codes[0], state: states[0] });
}

export function createAuthorizationCodeTokenForm({ code, redirectUri, clientId, codeVerifier }) {
  return new URLSearchParams({
    grant_type: "authorization_code",
    code: requireText(code, "Authorization code", 4096),
    redirect_uri: normalizedRedirect(redirectUri).href,
    client_id: requireText(clientId, "OIDC client ID", 256),
    code_verifier: (() => { const verifier=requireText(codeVerifier, "PKCE code verifier", 128); if (!/^[A-Za-z0-9._~-]{43,128}$/.test(verifier)) throw new Error("PKCE code verifier is invalid."); return verifier; })()
  });
}

export function createRefreshTokenForm({ refreshToken, clientId }) {
  return new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: requireText(refreshToken, "OIDC refresh token", 8192),
    client_id: requireText(clientId, "OIDC client ID", 256)
  });
}
