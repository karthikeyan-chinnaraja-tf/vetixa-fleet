// auth.js — Fleet's own sign-in. Two modes, chosen by config.json:
//   local    no screen; the local API trusts the x-local-fleet-sub header
//   cognito  Hosted UI, authorization code with PKCE; the access token is sent as Authorization
// Not yet verified against a real user pool (see README, Sign-in).
import {AdminApiError} from "../infrastructure/adminApi.js";
import {randomToken, challengeFor} from "./pkce.js";
import {authorizeUrl, logoutUrl, parseCallback, stateMatches, tokenRequest, tokensFromResponse, isExpired} from "./cognito.js";
import {tokenStore} from "./tokenStore.js";

function localAuth(auth) {
  return {
    mode: "local",
    canSignOut: false,
    start: async () => ({signedIn: true}),
    headers: async () => ({"x-local-fleet-sub": auth.localSub}),
    signIn: async () => {},
    signOut: () => {},
    forget: () => {},
  };
}

// env: {location, history, fetchImpl, cryptoImpl, now, store}. Passed in so the flow can be tested without a browser.
function cognitoAuth(auth, env) {
  const store = env.store || tokenStore;
  const now = () => (env.now ? env.now() : Date.now());

  // Finishes a return from the Hosted UI if this page load is one, then says whether there is a usable token.
  async function start() {
    const callback = parseCallback(env.location.search);
    if (callback) {
      const pending = store.takePending();
      const clean = env.location.pathname + ((pending && pending.hash) || env.location.hash || "");
      try { env.history.replaceState(null, "", clean); } catch (e) { /* the address keeps its query; harmless */ }
      if (callback.error) return {signedIn: false, problem: callback.errorDescription || callback.error};
      if (!pending || !stateMatches(pending.state, callback.state)) return {signedIn: false, problem: "The sign-in answer did not match this browser's request. Sign in again."};
      try {
        const req = tokenRequest(auth, {code: callback.code, verifier: pending.verifier});
        const res = await env.fetchImpl(req.url, req.init);
        const body = await res.json();
        if (!res.ok) return {signedIn: false, problem: body.error_description || body.error || `The sign-in service answered ${res.status}`};
        store.writeTokens(tokensFromResponse(body, now()));
      } catch (e) {
        return {signedIn: false, problem: (e && e.message) || "The sign-in service could not be reached"};
      }
    }
    if (isExpired(store.readTokens(), now())) { store.clearTokens(); return {signedIn: false}; }
    return {signedIn: true};
  }

  async function headers() {
    const tokens = store.readTokens();
    if (isExpired(tokens, now())) throw new AdminApiError({kind: "api", code: "UNAUTHENTICATED", message: "Your sign-in has expired"});
    return {Authorization: tokens.accessToken};
  }

  async function signIn() {
    const state = randomToken(env.cryptoImpl);
    const verifier = randomToken(env.cryptoImpl);
    const challenge = await challengeFor(verifier, env.cryptoImpl);
    store.writePending({state, verifier, hash: env.location.hash || ""});
    env.location.assign(authorizeUrl(auth, {state, challenge}));
  }

  function signOut() {
    store.clearTokens();
    env.location.assign(logoutUrl(auth));
  }

  return {mode: "cognito", canSignOut: true, start, headers, signIn, signOut, forget: () => store.clearTokens()};
}

export function createAuth(auth, env) {
  return auth.mode === "cognito" ? cognitoAuth(auth, env) : localAuth(auth);
}
