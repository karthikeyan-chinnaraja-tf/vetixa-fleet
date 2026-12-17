// The session store: which first screen Fleet shows for each way a start can go.
import test from "node:test";
import assert from "node:assert/strict";
import {webcrypto} from "node:crypto";
import {startSession, getSession, signIn, signOut, enterSampleMode} from "../src/shared/application/session.js";
import {isSampleMode, adminApi} from "../src/shared/infrastructure/adminApi.js";
import {createFixtureApi, LOCAL_CONFIG} from "./support/fixtureApi.js";
import {SDL} from "./support/withFixtureApi.js";

const COGNITO = {...LOCAL_CONFIG, stage: "prod", auth: {mode: "cognito", domain: "https://pool.test", clientId: "c1", redirectUri: "https://fleet.test/"}};
function browser(search = "") {
  const assigned = [];
  const tokens = {value: null, pending: null};
  return {
    assigned, tokens,
    location: {search, hash: "", pathname: "/", assign: url => assigned.push(url)},
    history: {replaceState() {}},
    cryptoImpl: webcrypto,
    store: {
      readTokens: () => tokens.value, writeTokens: t => { tokens.value = t; }, clearTokens: () => { tokens.value = null; },
      writePending: p => { tokens.pending = p; }, takePending: () => { const p = tokens.pending; tokens.pending = null; return p; },
    },
  };
}
const start = (api, env = browser()) => startSession({...env, fetchImpl: api.fetch});

test("no config.json: sample mode, ready, with the sample person and no API", async () => {
  await start(createFixtureApi(SDL, {config: null}));
  const s = getSession();
  assert.deepEqual([s.status, s.mode, s.config, s.me.displayName, s.canSignOut], ["ready", "sample", null, "R. Kulkarni", false]);
  assert.equal(isSampleMode(), true);
});

test("local config: ready with the person the API returns", async () => {
  const api = createFixtureApi(SDL);
  await start(api);
  const s = getSession();
  assert.deepEqual([s.status, s.mode, s.config.stage, s.me.email, s.me.role, s.canSignOut], ["ready", "api", "dev", "engineer@fleet.test", "ENGINEER", false]);
  assert.equal(api.calls.length, 1);
  assert.equal(api.calls[0].headers["x-local-fleet-sub"], "local-fleet-engineer-sub");
});

test("the API refuses the person: denied, for FORBIDDEN and for UNAUTHENTICATED", async () => {
  for (const meError of ["FORBIDDEN", "UNAUTHENTICATED"]) {
    await start(createFixtureApi(SDL, {meError}));
    assert.deepEqual([getSession().status, getSession().me], ["denied", null], meError);
  }
});

test("the API cannot be reached: unreachable, not denied and not sample data", async () => {
  await start(createFixtureApi(SDL, {fail: "network"}));
  const s = getSession();
  assert.deepEqual([s.status, s.mode], ["unreachable", "api"]);
  assert.match(s.problem, /could not reach/);
});

test("a wrong config.json: invalid, with the reason, and no API client", async () => {
  await start(createFixtureApi(SDL, {config: {stage: "prod", apiUrl: "u", auth: {mode: "local"}}}));
  const s = getSession();
  assert.deepEqual([s.status, s.config], ["invalid", null]);
  assert.match(s.problem, /not allowed on prod/);
  assert.equal(isSampleMode(), true);
});

test("cognito with no token: signed out, me is not asked, and sign in leaves for the Hosted UI", async () => {
  const api = createFixtureApi(SDL, {config: COGNITO});
  const env = browser();
  await start(api, env);
  assert.deepEqual([getSession().status, getSession().canSignOut, api.calls.length], ["signedOut", true, 0]);
  await signIn();
  assert.match(env.assigned[0], /^https:\/\/pool\.test\/oauth2\/authorize\?/);
});

test("cognito with a token: ready, the token goes as Authorization, and sign-out goes to the Hosted UI logout", async () => {
  const api = createFixtureApi(SDL, {config: COGNITO});
  const env = browser();
  env.tokens.value = {accessToken: "acc", expiresAt: Date.now() + 3600_000};
  await start(api, env);
  assert.equal(getSession().status, "ready");
  assert.equal(api.calls[0].headers.authorization, "acc");
  signOut();
  assert.equal(env.tokens.value, null);
  assert.match(env.assigned[0], /^https:\/\/pool\.test\/logout\?/);
});

test("cognito: a token the API stops accepting sends the person back to sign-in", async () => {
  const api = createFixtureApi(SDL, {config: COGNITO});
  const env = browser();
  env.tokens.value = {accessToken: "acc", expiresAt: Date.now() + 3600_000};
  await start(api, env);
  env.tokens.value = {accessToken: "acc", expiresAt: Date.now() - 1};
  await assert.rejects(adminApi.query("query { organizations { id } }"), e => e.code === "UNAUTHENTICATED");
  const s = getSession();
  assert.deepEqual([s.status, s.me], ["signedOut", null]);
  assert.match(s.problem, /expired/);
  assert.equal(env.tokens.value, null);
});

test("leaving for sample mode forgets the API", async () => {
  await start(createFixtureApi(SDL));
  enterSampleMode();
  assert.deepEqual([getSession().mode, isSampleMode()], ["sample", true]);
});
