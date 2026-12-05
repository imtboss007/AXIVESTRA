import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import {
  buildAuthorizationUrl,
  createAuthorizationCodeTokenForm,
  createPkceTransaction,
  createRefreshTokenForm,
  OidcAuthorizationError,
  parseAuthorizationResponse
} from "./native-oidc.mjs";

const issuer="https://identity.example.test/realms/axivestra";
const redirectUri="axivestra://auth/callback";

test("native OIDC transaction creates high-entropy state, nonce and S256 PKCE",async()=>{
  const transaction=await createPkceTransaction(webcrypto);
  assert.match(transaction.state,/^[A-Za-z0-9_-]{43}$/);
  assert.match(transaction.nonce,/^[A-Za-z0-9_-]{43}$/);
  assert.match(transaction.codeVerifier,/^[A-Za-z0-9_-]{43}$/);
  assert.match(transaction.codeChallenge,/^[A-Za-z0-9_-]{43}$/);
  assert.equal(transaction.codeChallengeMethod,"S256");
  const digest=await webcrypto.subtle.digest("SHA-256",new TextEncoder().encode(transaction.codeVerifier));
  const expected=Buffer.from(digest).toString("base64url");
  assert.equal(transaction.codeChallenge,expected);
});

test("authorization URL is authorization-code only and always uses S256 PKCE",async()=>{
  const transaction=await createPkceTransaction(webcrypto);
  const url=new URL(buildAuthorizationUrl({
    issuer,clientId:"axivestra-native",redirectUri,transaction
  }));
  assert.equal(url.origin,"https://identity.example.test");
  assert.equal(url.pathname,"/realms/axivestra/protocol/openid-connect/auth");
  assert.equal(url.searchParams.get("response_type"),"code");
  assert.equal(url.searchParams.get("response_mode"),"query");
  assert.equal(url.searchParams.get("redirect_uri"),redirectUri);
  assert.equal(url.searchParams.get("code_challenge"),transaction.codeChallenge);
  assert.equal(url.searchParams.get("code_challenge_method"),"S256");
  assert.equal(url.searchParams.get("state"),transaction.state);
  assert.equal(url.searchParams.get("nonce"),transaction.nonce);
  assert.equal(url.searchParams.get("scope"),"openid profile email");
  assert.equal(url.searchParams.has("login_hint"),false);
  assert.equal(url.searchParams.has("client_secret"),false);
  assert.equal(url.searchParams.has("access_type"),false);
});

test("authorization URL accepts a safe login hint",async()=>{
  const transaction=await createPkceTransaction(webcrypto);
  const url=new URL(buildAuthorizationUrl({issuer,clientId:"axivestra-native",redirectUri,transaction,loginHint:"member@example.test"}));
  assert.equal(url.searchParams.get("login_hint"),"member@example.test");
});

test("callback accepts exactly the registered scheme, host, path and state",async()=>{
  const transaction=await createPkceTransaction(webcrypto);
  const result=parseAuthorizationResponse({
    callbackUrl:redirectUri+"?code=one-time-code&state="+encodeURIComponent(transaction.state),
    redirectUri,expectedState:transaction.state,issuer
  });
  assert.deepEqual(result,{code:"one-time-code",state:transaction.state});
});

test("callback rejects state mismatch, duplicate parameters and wrong redirect target",async()=>{
  const transaction=await createPkceTransaction(webcrypto);
  assert.throws(()=>parseAuthorizationResponse({
    callbackUrl:redirectUri+"?code=x&state=attacker",
    redirectUri,expectedState:transaction.state,issuer
  }),/state validation failed/);
  assert.throws(()=>parseAuthorizationResponse({
    callbackUrl:redirectUri+"?code=x&state="+transaction.state+"&code=y",
    redirectUri,expectedState:transaction.state,issuer
  }),/exactly one authorization code/);
  assert.throws(()=>parseAuthorizationResponse({
    callbackUrl:"axivestra://other/callback?code=x&state="+transaction.state,
    redirectUri,expectedState:transaction.state,issuer
  }),/registered redirect URI/);
});

test("callback rejects implicit tokens and mismatched issuer",async()=>{
  const transaction=await createPkceTransaction(webcrypto);
  assert.throws(()=>parseAuthorizationResponse({
    callbackUrl:redirectUri+"?access_token=bad&state="+transaction.state,
    redirectUri,expectedState:transaction.state,issuer
  }),/Implicit and hybrid/);
  assert.throws(()=>parseAuthorizationResponse({
    callbackUrl:redirectUri+"?code=x&state="+transaction.state+"&iss=https%3A%2F%2Fevil.example",
    redirectUri,expectedState:transaction.state,issuer
  }),/issuer validation failed/);
});

test("provider errors are surfaced as typed authorization errors",async()=>{
  const transaction=await createPkceTransaction(webcrypto);
  assert.throws(()=>parseAuthorizationResponse({
    callbackUrl:redirectUri+"?error=access_denied&state="+transaction.state,
    redirectUri,expectedState:transaction.state,issuer
  }),error=>error instanceof OidcAuthorizationError && error.code==="access_denied");
});

test("token forms use public-client PKCE and never include a client secret",()=>{
  const authorization=createAuthorizationCodeTokenForm({
    code:"single-use-code",redirectUri,clientId:"axivestra-native",codeVerifier:"A".repeat(43)
  });
  assert.equal(authorization.get("grant_type"),"authorization_code");
  assert.equal(authorization.get("code_verifier"),"A".repeat(43));
  assert.equal(authorization.has("client_secret"),false);
  const refresh=createRefreshTokenForm({refreshToken:"refresh-token",clientId:"axivestra-native"});
  assert.equal(refresh.get("grant_type"),"refresh_token");
  assert.equal(refresh.has("client_secret"),false);
});

test("issuer and redirect validation reject insecure non-loopback HTTP",async()=>{
  const transaction=await createPkceTransaction(webcrypto);
  assert.throws(()=>buildAuthorizationUrl({
    issuer:"http://identity.example.test/realms/axivestra",
    clientId:"app",redirectUri,transaction
  }),/HTTPS outside loopback/);
  assert.throws(()=>buildAuthorizationUrl({
    issuer,clientId:"app",redirectUri:"http://app.example.test/callback",transaction
  }),/HTTPS outside loopback/);
});
