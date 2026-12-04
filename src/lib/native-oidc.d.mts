export type PkceTransaction = Readonly<{
  state: string;
  nonce: string;
  codeVerifier: string;
  codeChallenge: string;
  codeChallengeMethod: "S256";
}>;

export class OidcAuthorizationError extends Error {
  code: string;
}

export function createPkceTransaction(cryptoApi?: Crypto): Promise<PkceTransaction>;

export function buildAuthorizationUrl(options: {
  issuer: string;
  clientId: string;
  redirectUri: string;
  transaction: PkceTransaction;
  scopes?: string[];
  prompt?: "login" | "none" | "consent" | "select_account";
  loginHint?: string;
}): string;

export function parseAuthorizationResponse(options: {
  callbackUrl: string;
  redirectUri: string;
  expectedState: string;
  issuer?: string;
}): Readonly<{ code: string; state: string }>;

export function createAuthorizationCodeTokenForm(options: {
  code: string;
  redirectUri: string;
  clientId: string;
  codeVerifier: string;
}): URLSearchParams;

export function createRefreshTokenForm(options: {
  refreshToken: string;
  clientId: string;
}): URLSearchParams;
