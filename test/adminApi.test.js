import test from "node:test";
import assert from "node:assert/strict";
import {AdminApiError, createAdminApi, parseGraphQLError, toAwsJson, fromAwsJson, isUnauthenticated, isForbidden, configureAdminApi, adminApi, isSampleMode} from "../src/shared/infrastructure/adminApi.js";
import {createAuth} from "../src/shared/auth/auth.js";

const answer = (status, body) => ({ok: status >= 200 && status < 300, status, json: async () => body});
const refusal = body => ({message: JSON.stringify(body), path: ["me"], extensions: {code: "INTERNAL_SERVER_ERROR"}});

function recording(response) {
  const calls = [];
  const fetchImpl = async (url, init) => { calls.push({url, init}); return typeof response === "function" ? response() : response; };
  return {calls, fetchImpl};
}

test("posts the document and variables as JSON to the API address", async () => {
  const {calls, fetchImpl} = recording(answer(200, {data: {me: {email: "a@b"}}}));
  const api = createAdminApi({apiUrl: "http://api.test/graphql", getAuthHeaders: () => ({}), fetchImpl});
  const data = await api.query("query Q($id: ID!) { organization(id: $id) { organization { id } } }", {id: "1"});
  assert.deepEqual(data, {me: {email: "a@b"}});
  assert.equal(calls[0].url, "http://api.test/graphql");
  assert.equal(calls[0].init.method, "POST");
  assert.equal(calls[0].init.headers["content-type"], "application/json");
  assert.deepEqual(JSON.parse(calls[0].init.body), {query: "query Q($id: ID!) { organization(id: $id) { organization { id } } }", variables: {id: "1"}});
});

test("local sign-in sends x-local-fleet-sub and no Authorization", async () => {
  const {calls, fetchImpl} = recording(answer(200, {data: {}}));
  const auth = createAuth({mode: "local", localSub: "local-fleet-engineer-sub"}, {});
  await createAdminApi({apiUrl: "u", getAuthHeaders: auth.headers, fetchImpl}).query("{ me { id } }");
  assert.equal(calls[0].init.headers["x-local-fleet-sub"], "local-fleet-engineer-sub");
  assert.equal("Authorization" in calls[0].init.headers, false);
});

test("cognito sign-in sends the access token as Authorization, with no Bearer prefix and no local header", async () => {
  const {calls, fetchImpl} = recording(answer(200, {data: {}}));
  const store = {readTokens: () => ({accessToken: "tok.en", expiresAt: 10_000_000}), clearTokens() {}};
  const auth = createAuth({mode: "cognito", domain: "https://d", clientId: "c", redirectUri: "https://f/"}, {now: () => 1000, store});
  await createAdminApi({apiUrl: "u", getAuthHeaders: auth.headers, fetchImpl}).query("{ me { id } }");
  assert.equal(calls[0].init.headers.Authorization, "tok.en");
  assert.equal("x-local-fleet-sub" in calls[0].init.headers, false);
});

test("an expired token is refused before the network and reported as UNAUTHENTICATED", async () => {
  const {calls, fetchImpl} = recording(answer(200, {data: {}}));
  const store = {readTokens: () => ({accessToken: "t", expiresAt: 500}), clearTokens() {}};
  const auth = createAuth({mode: "cognito", domain: "https://d", clientId: "c", redirectUri: "https://f/"}, {now: () => 1000, store});
  const seen = [];
  const api = createAdminApi({apiUrl: "u", getAuthHeaders: auth.headers, fetchImpl, onUnauthenticated: e => seen.push(e.code)});
  await assert.rejects(api.query("{ me { id } }"), e => e instanceof AdminApiError && e.code === "UNAUTHENTICATED" && e.kind === "api");
  assert.equal(calls.length, 0);
  assert.deepEqual(seen, ["UNAUTHENTICATED"]);
});

test("a GraphQL error whose message is JSON becomes code, message, details and request id", async () => {
  const body = {data: null, errors: [refusal({code: "VALIDATION_FAILED", message: "Invalid uuid", details: {field: "id"}, requestId: "local-1"})]};
  const api = createAdminApi({apiUrl: "u", getAuthHeaders: () => ({}), fetchImpl: async () => answer(200, body)});
  await assert.rejects(api.query("{ me { id } }"), e => {
    assert.equal(e.kind, "api");
    assert.equal(e.code, "VALIDATION_FAILED");
    assert.equal(e.message, "Invalid uuid");
    assert.deepEqual(e.details, {field: "id"});
    assert.equal(e.requestId, "local-1");
    return true;
  });
});

test("a refusal without details or request id still parses", () => {
  const e = parseGraphQLError(refusal({code: "FORBIDDEN", message: "You do not have access to Fleet."}));
  assert.equal(e.code, "FORBIDDEN");
  assert.equal(e.details, null);
  assert.equal(e.requestId, null);
  assert.equal(isForbidden(e), true);
  assert.equal(isUnauthenticated(e), false);
});

test("a GraphQL error that is not JSON keeps its raw message", () => {
  for (const message of ["Cannot query field \"nope\" on type \"Query\".", "{not json", "\"just a string\"", "{\"message\":\"no code\"}"]) {
    const e = parseGraphQLError({message});
    assert.equal(e.kind, "api");
    assert.equal(e.code, "INTERNAL");
    assert.equal(e.message, message);
  }
  assert.equal(parseGraphQLError({}).message, "The admin API reported an error");
});

test("a failed request is a network error, distinct from an API refusal", async () => {
  const api = createAdminApi({apiUrl: "u", getAuthHeaders: () => ({}), fetchImpl: async () => { throw new TypeError("Failed to fetch"); }});
  await assert.rejects(api.query("{ me { id } }"), e => e.kind === "network" && e.code === "NETWORK" && /could not reach/.test(e.message));
});

test("an answer that is not GraphQL is an http error; 401 and 403 keep their meaning", async () => {
  const notJson = {ok: false, status: 502, json: async () => { throw new SyntaxError("Unexpected token <"); }};
  const api = status => createAdminApi({apiUrl: "u", getAuthHeaders: () => ({}), fetchImpl: async () => (status === 502 ? notJson : answer(status, {message: "no"}))});
  await assert.rejects(api(502).query("{ me { id } }"), e => e.kind === "http" && e.status === 502 && e.code === "INTERNAL");
  await assert.rejects(api(401).query("{ me { id } }"), e => e.kind === "http" && isUnauthenticated(e));
  await assert.rejects(api(403).query("{ me { id } }"), e => e.kind === "http" && isForbidden(e));
  await assert.rejects(api(200).query("{ me { id } }"), e => e.kind === "http" && e.status === 200);
});

test("onUnauthenticated runs for a rejected token and not for other refusals", async () => {
  const seen = [];
  const make = code => createAdminApi({
    apiUrl: "u", getAuthHeaders: () => ({}), onUnauthenticated: e => seen.push(e.code),
    fetchImpl: async () => answer(200, {data: null, errors: [refusal({code, message: code})]}),
  });
  await assert.rejects(make("FORBIDDEN").query("{ me { id } }"));
  await assert.rejects(make("NOT_FOUND").query("{ me { id } }"));
  assert.deepEqual(seen, []);
  await assert.rejects(make("UNAUTHENTICATED").query("{ me { id } }"));
  assert.deepEqual(seen, ["UNAUTHENTICATED"]);
});

test("AWSJSON is a JSON string in both directions", () => {
  assert.equal(toAwsJson({rows: "50", nested: {a: [1]}}), "{\"rows\":\"50\",\"nested\":{\"a\":[1]}}");
  assert.equal(toAwsJson(null), "{}");
  assert.deepEqual(fromAwsJson("{\"rows\":\"50\"}"), {rows: "50"});
  assert.deepEqual(fromAwsJson({already: "parsed"}), {already: "parsed"});
  assert.equal(fromAwsJson(null), null);
  assert.equal(fromAwsJson(""), null);
  assert.equal(fromAwsJson("{broken"), null);
});

test("the app's own client is in sample mode until it is configured, and makes no request there", async () => {
  configureAdminApi(null);
  assert.equal(isSampleMode(), true);
  await assert.rejects(adminApi.query("{ me { id } }"), e => e instanceof AdminApiError);
  const {calls, fetchImpl} = recording(answer(200, {data: {ok: true}}));
  configureAdminApi({apiUrl: "u", getAuthHeaders: () => ({}), fetchImpl});
  assert.equal(isSampleMode(), false);
  assert.deepEqual(await adminApi.query("{ me { id } }"), {ok: true});
  assert.equal(calls.length, 1);
  configureAdminApi(null);
});
