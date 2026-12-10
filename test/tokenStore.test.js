import test from "node:test";
import assert from "node:assert/strict";
import {tokenStore} from "../src/shared/auth/tokenStore.js";

function fakeStorage() {
  const map = new Map();
  return {map, getItem: k => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)), removeItem: k => map.delete(k)};
}
const blocked = {getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); }, removeItem() { throw new Error("blocked"); }};
const use = storage => Object.defineProperty(globalThis, "sessionStorage", {value: storage, configurable: true, writable: true});

test("tokens are kept in sessionStorage and cleared from it", () => {
  const storage = fakeStorage();
  use(storage);
  tokenStore.writeTokens({accessToken: "a", expiresAt: 5});
  assert.deepEqual(JSON.parse(storage.map.get("fleet.auth.tokens")), {accessToken: "a", expiresAt: 5});
  assert.deepEqual(tokenStore.readTokens(), {accessToken: "a", expiresAt: 5});
  tokenStore.clearTokens();
  assert.equal(storage.map.size, 0);
  assert.equal(tokenStore.readTokens(), null);
});

test("the pending sign-in can be taken once", () => {
  use(fakeStorage());
  tokenStore.writePending({state: "s", verifier: "v", hash: ""});
  assert.deepEqual(tokenStore.takePending(), {state: "s", verifier: "v", hash: ""});
  assert.equal(tokenStore.takePending(), null);
});

test("blocked storage does not throw; the page keeps its token in memory", () => {
  use(blocked);
  tokenStore.writeTokens({accessToken: "m", expiresAt: 9});
  assert.deepEqual(tokenStore.readTokens(), {accessToken: "m", expiresAt: 9});
  tokenStore.clearTokens();
  assert.equal(tokenStore.readTokens(), null);
});

test("missing storage does not throw either", () => {
  delete globalThis.sessionStorage;
  tokenStore.writePending({state: "s2", verifier: "v2", hash: "#audit"});
  assert.deepEqual(tokenStore.takePending(), {state: "s2", verifier: "v2", hash: "#audit"});
});
