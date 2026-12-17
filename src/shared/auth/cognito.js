// cognito.js — URLs and payloads for the Cognito Hosted UI. Pure functions: no storage, no network.
// MFA is enforced by the user pool on the hosted pages, so Fleet has no MFA screen.
const SCOPE = "openid email profile";
const EXPIRY_SKEW_MS = 30 * 1000;

export function authorizeUrl({domain, clientId, redirectUri}, {state, challenge}) {
  const q = new URLSearchParams({
    response_type: "code", client_id: clientId, redirect_uri: redirectUri, scope: SCOPE,
    state, code_challenge: challenge, code_challenge_method: "S256",
  });
  return `${domain}/oauth2/authorize?${q}`;
}

export function logoutUrl({domain, clientId, redirectUri}) {
  return `${domain}/logout?${new URLSearchParams({client_id: clientId, logout_uri: redirectUri})}`;
}

// What the Hosted UI sent back in the page address. Null when this is not a return from sign-in.
export function parseCallback(search) {
  const q = new URLSearchParams(search || "");
  if (!q.has("code") && !q.has("error")) return null;
  return {code: q.get("code"), state: q.get("state"), error: q.get("error"), errorDescription: q.get("error_description")};
}

export const stateMatches = (expected, returned) =>
  typeof expected === "string" && expected.length > 0 && expected === returned;

export function tokenRequest({domain, clientId, redirectUri}, {code, verifier}) {
  return {
    url: `${domain}/oauth2/token`,
    init: {
      method: "POST",
      headers: {"content-type": "application/x-www-form-urlencoded"},
      body: new URLSearchParams({grant_type: "authorization_code", client_id: clientId, code, redirect_uri: redirectUri, code_verifier: verifier}).toString(),
    },
  };
}

// The refresh token is dropped on purpose: when the access token expires the person signs in again.
export function tokensFromResponse(body, now) {
  if (!body || typeof body.access_token !== "string" || !body.access_token) throw new Error("The sign-in service returned no access token");
  const seconds = Number(body.expires_in) > 0 ? Number(body.expires_in) : 3600;
  return {accessToken: body.access_token, expiresAt: now + seconds * 1000};
}

export const isExpired = (tokens, now) =>
  !tokens || typeof tokens.accessToken !== "string" || !(tokens.expiresAt - EXPIRY_SKEW_MS > now);
