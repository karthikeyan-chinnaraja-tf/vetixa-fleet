import test from "node:test";
import assert from "node:assert/strict";
import {webcrypto} from "node:crypto";
import {base64Url, randomToken, challengeFor} from "../src/shared/auth/pkce.js";
import {authorizeUrl, logoutUrl, parseCallback, stateMatches, tokenRequest, tokensFromResponse, isExpired} from "../src/shared/auth/cognito.js";
import {createAuth} from "../src/shared/auth/auth.js";

const POOL = {mode: "cognito", domain: "https://fleet.auth.ap-south-1.amazoncognito.com", clientId: "client-1", redirectUri: "https://fleet.test/"};

test("base64Url has no padding and no + or /", () => {
  assert.equal(base64Url(new Uint8Array([251, 255, 254])), "-__-");
  assert.equal(base64Url(new Uint8Array([1])), "AQ");
});

test("the S256 challenge matches the RFC 7636 example", async () => {
  assert.equal(await challengeFor("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk", webcrypto), "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");
});

test("a verifier is 43 url-safe characters and differs every time", () => {
  const a = randomToken(webcrypto);
  const b = randomToken(webcrypto);
  assert.match(a, /^[A-Za-z0-9_-]{43}$/);
  assert.notEqual(a, b);
});

test("the authorize address asks for a code with an S256 challenge and the state", () => {
  const url = new URL(authorizeUrl(POOL, {state: "st4te", challenge: "ch4llenge"}));
  assert.equal(url.origin + url.pathname, "https://fleet.auth.ap-south-1.amazoncognito.com/oauth2/authorize");
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    response_type: "code", client_id: "client-1", redirect_uri: "https://fleet.test/", scope: "openid email profile",
    state: "st4te", code_challenge: "ch4llenge", code_challenge_method: "S256",
  });
});

test("the logout address names the client and where to come back to", () => {
  const url = new URL(logoutUrl(POOL));
  assert.equal(url.origin + url.pathname, "https://fleet.auth.ap-south-1.amazoncognito.com/logout");
  assert.deepEqual(Object.fromEntries(url.searchParams), {client_id: "client-1", logout_uri: "https://fleet.test/"});
});

test("the callback is read from the page address", () => {
  assert.equal(parseCallback(""), null);
  assert.equal(parseCallback("?theme=dark"), null);
  assert.deepEqual(parseCallback("?code=abc&state=xyz"), {code: "abc", state: "xyz", error: null, errorDescription: null});
  assert.deepEqual(parseCallback("?error=access_denied&error_description=User+cancelled&state=xyz"), {code: null, state: "xyz", error: "access_denied", errorDescription: "User cancelled"});
});

test("the state must be the one this browser sent", () => {
  assert.equal(stateMatches("abc", "abc"), true);
  assert.equal(stateMatches("abc", "abd"), false);
  assert.equal(stateMatches("", ""), false);
  assert.equal(stateMatches(undefined, undefined), false);
  assert.equal(stateMatches("abc", null), false);
});

test("the token request is a form post with the code and the verifier", () => {
  const req = tokenRequest(POOL, {code: "c0de", verifier: "v3rifier"});
  assert.equal(req.url, "https://fleet.auth.ap-south-1.amazoncognito.com/oauth2/token");
  assert.equal(req.init.method, "POST");
  assert.equal(req.init.headers["content-type"], "application/x-www-form-urlencoded");
  assert.deepEqual(Object.fromEntries(new URLSearchParams(req.init.body)), {grant_type: "authorization_code", client_id: "client-1", code: "c0de", redirect_uri: "https://fleet.test/", code_verifier: "v3rifier"});
});

test("tokens keep the access token and when it ends, and nothing else", () => {
  assert.deepEqual(tokensFromResponse({access_token: "a", id_token: "i", refresh_token: "r", expires_in: 600}, 1000), {accessToken: "a", expiresAt: 601000});
  assert.deepEqual(tokensFromResponse({access_token: "a"}, 0), {accessToken: "a", expiresAt: 3600000});
  assert.throws(() => tokensFromResponse({id_token: "i"}, 0), /no access token/);
  assert.throws(() => tokensFromResponse(null, 0), /no access token/);
});

test("a token counts as expired 30 seconds early, and when it is missing or malformed", () => {
  const tokens = {accessToken: "a", expiresAt: 100000};
  assert.equal(isExpired(tokens, 0), false);
  assert.equal(isExpired(tokens, 69999), false);
  assert.equal(isExpired(tokens, 70000), true);
  assert.equal(isExpired(tokens, 200000), true);
  assert.equal(isExpired(null, 0), true);
  assert.equal(isExpired({accessToken: "a"}, 0), true);
  assert.equal(isExpired({expiresAt: 100000}, 0), true);
});

// ---- The flow, with a stand-in browser.
function browser({search = "", hash = "", tokens = null, pending = null, tokenAnswer} = {}) {
  const state = {tokens, pending, assigned: [], replaced: [], tokenCalls: []};
  const env = {
    location: {search, hash, pathname: "/", assign: url => state.assigned.push(url)},
    history: {replaceState: (a, b, url) => state.replaced.push(url)},
    fetchImpl: async (url, init) => { state.tokenCalls.push({url, init}); return tokenAnswer; },
    cryptoImpl: webcrypto,
    now: () => 1_000_000,
    store: {
      readTokens: () => state.tokens,
      writeTokens: t => { state.tokens = t; },
      clearTokens: () => { state.tokens = null; },
      writePending: p => { state.pending = p; },
      takePending: () => { const p = state.pending; state.pending = null; return p; },
    },
  };
  return {state, auth: createAuth(POOL, env)};
}
const ok = body => ({ok: true, status: 200, json: async () => body});

test("local mode is signed in from the start and has nothing to sign out of", async () => {
  const auth = createAuth({mode: "local", localSub: "sub-1"}, {});
  assert.deepEqual(await auth.start(), {signedIn: true});
  assert.deepEqual(await auth.headers(), {"x-local-fleet-sub": "sub-1"});
  assert.equal(auth.canSignOut, false);
});

test("cognito: with no token the person is signed out", async () => {
  const {auth, state} = browser();
  assert.deepEqual(await auth.start(), {signedIn: false});
  assert.equal(state.tokenCalls.length, 0);
});

test("cognito: signing in stores a state and verifier and leaves for the Hosted UI with their challenge", async () => {
  const {auth, state} = browser({hash: "#audit"});
  await auth.signIn();
  assert.equal(state.assigned.length, 1);
  const url = new URL(state.assigned[0]);
  assert.equal(url.pathname, "/oauth2/authorize");
  assert.equal(url.searchParams.get("state"), state.pending.state);
  assert.equal(url.searchParams.get("code_challenge"), await challengeFor(state.pending.verifier, webcrypto));
  assert.equal(url.searchParams.get("code_challenge_method"), "S256");
  assert.equal(state.pending.hash, "#audit");
});

test("cognito: a return with the right state exchanges the code, keeps the token and cleans the address", async () => {
  const {auth, state} = browser({
    search: "?code=c0de&state=s1", pending: {state: "s1", verifier: "v1", hash: "#audit"},
    tokenAnswer: ok({access_token: "acc", refresh_token: "ref", expires_in: 3600}),
  });
  assert.deepEqual(await auth.start(), {signedIn: true});
  assert.equal(new URLSearchParams(state.tokenCalls[0].init.body).get("code_verifier"), "v1");
  assert.deepEqual(state.tokens, {accessToken: "acc", expiresAt: 1_000_000 + 3600_000});
  assert.deepEqual(state.replaced, ["/#audit"]);
  assert.equal(state.pending, null);
  assert.deepEqual(await auth.headers(), {Authorization: "acc"});
});

test("cognito: a return with the wrong state, or with none pending, is refused without calling the token endpoint", async () => {
  for (const pending of [{state: "other", verifier: "v"}, null]) {
    const {auth, state} = browser({search: "?code=c0de&state=s1", pending, tokenAnswer: ok({access_token: "acc"})});
    const result = await auth.start();
    assert.equal(result.signedIn, false);
    assert.match(result.problem, /did not match/);
    assert.equal(state.tokenCalls.length, 0);
    assert.equal(state.tokens, null);
  }
});

test("cognito: an error from the Hosted UI or from the token endpoint is shown, not swallowed", async () => {
  const denied = browser({search: "?error=access_denied&error_description=Nope&state=s1", pending: {state: "s1", verifier: "v"}});
  assert.deepEqual(await denied.auth.start(), {signedIn: false, problem: "Nope"});
  const refused = browser({search: "?code=c&state=s1", pending: {state: "s1", verifier: "v"}, tokenAnswer: {ok: false, status: 400, json: async () => ({error: "invalid_grant"})}});
  assert.deepEqual(await refused.auth.start(), {signedIn: false, problem: "invalid_grant"});
  assert.equal(refused.state.tokens, null);
});

test("cognito: an expired stored token is cleared and the person is signed out", async () => {
  const {auth, state} = browser({tokens: {accessToken: "old", expiresAt: 999_000}});
  assert.deepEqual(await auth.start(), {signedIn: false});
  assert.equal(state.tokens, null);
  await assert.rejects(auth.headers(), e => e.code === "UNAUTHENTICATED");
});

test("cognito: sign-out clears the token and goes to the Hosted UI logout", () => {
  const {auth, state} = browser({tokens: {accessToken: "acc", expiresAt: 9_000_000}});
  auth.signOut();
  assert.equal(state.tokens, null);
  assert.equal(state.assigned[0], logoutUrl(POOL));
});
