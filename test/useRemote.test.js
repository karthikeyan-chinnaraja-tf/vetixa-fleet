import test from "node:test";
import assert from "node:assert/strict";
import {REMOTE_START, remoteReducer, PAGED_START, pagedReducer} from "../src/shared/application/useRemote.js";
import {ACTION_START, actionReducer} from "../src/shared/application/useAction.js";

const run = (reducer, start, actions) => actions.reduce(reducer, start);
const page = (ids, nextCursor = null) => ({items: ids.map(id => ({id})), nextCursor});

test("a load starts as loading with nothing to show", () => {
  assert.deepEqual(REMOTE_START, {status: "loading", data: null, error: null});
});

test("loading becomes ready with the data", () => {
  assert.deepEqual(remoteReducer(REMOTE_START, {type: "ready", data: {rows: 3}}), {status: "ready", data: {rows: 3}, error: null});
});

test("loading becomes error with the error and no data", () => {
  const error = new Error("down");
  assert.deepEqual(remoteReducer(REMOTE_START, {type: "fail", error}), {status: "error", data: null, error});
});

test("a reload clears the last answer, whether it was data or an error", () => {
  const ready = remoteReducer(REMOTE_START, {type: "ready", data: 1});
  const failed = remoteReducer(REMOTE_START, {type: "fail", error: new Error("x")});
  assert.deepEqual(remoteReducer(ready, {type: "load"}), REMOTE_START);
  assert.deepEqual(remoteReducer(failed, {type: "load"}), REMOTE_START);
});

test("an error can be retried into ready", () => {
  const state = run(remoteReducer, REMOTE_START, [{type: "fail", error: new Error("x")}, {type: "load"}, {type: "ready", data: "ok"}]);
  assert.deepEqual(state, {status: "ready", data: "ok", error: null});
});

test("an unknown action changes nothing", () => {
  assert.equal(remoteReducer(REMOTE_START, {type: "nope"}), REMOTE_START);
  assert.equal(pagedReducer(PAGED_START, {type: "nope"}), PAGED_START);
});

test("paged: the first page sets the rows and the cursor", () => {
  const state = pagedReducer(PAGED_START, {type: "ready", page: page(["a", "b"], "2")});
  assert.equal(state.status, "ready");
  assert.deepEqual(state.items.map(i => i.id), ["a", "b"]);
  assert.equal(state.cursor, "2");
});

test("paged: load more appends and follows the cursor to the end", () => {
  const state = run(pagedReducer, PAGED_START, [
    {type: "ready", page: page(["a", "b"], "2")}, {type: "more"}, {type: "moreReady", page: page(["c"], null)},
  ]);
  assert.deepEqual(state.items.map(i => i.id), ["a", "b", "c"]);
  assert.equal(state.cursor, null);
  assert.equal(state.loadingMore, false);
});

test("paged: load more is ignored when there is no next page, while one is loading, or before the first page", () => {
  const last = pagedReducer(PAGED_START, {type: "ready", page: page(["a"], null)});
  assert.equal(pagedReducer(last, {type: "more"}), last);
  const busy = run(pagedReducer, PAGED_START, [{type: "ready", page: page(["a"], "1")}, {type: "more"}]);
  assert.equal(busy.loadingMore, true);
  assert.equal(pagedReducer(busy, {type: "more"}), busy);
  assert.equal(pagedReducer(PAGED_START, {type: "more"}), PAGED_START);
});

test("paged: a failed load more keeps the rows already shown and can be retried", () => {
  const error = new Error("down");
  const failed = run(pagedReducer, PAGED_START, [{type: "ready", page: page(["a"], "1")}, {type: "more"}, {type: "moreFail", error}]);
  assert.equal(failed.status, "ready");
  assert.deepEqual(failed.items.map(i => i.id), ["a"]);
  assert.equal(failed.moreError, error);
  assert.equal(failed.cursor, "1");
  const retried = run(pagedReducer, failed, [{type: "more"}, {type: "moreReady", page: page(["b"], null)}]);
  assert.equal(retried.moreError, null);
  assert.deepEqual(retried.items.map(i => i.id), ["a", "b"]);
});

test("paged: a failed first page shows the error and no rows; a reload starts over", () => {
  const error = new Error("down");
  const failed = pagedReducer(PAGED_START, {type: "fail", error});
  assert.equal(failed.status, "error");
  assert.deepEqual(failed.items, []);
  const ready = pagedReducer(PAGED_START, {type: "ready", page: page(["a"], "1")});
  assert.deepEqual(pagedReducer(ready, {type: "load"}), PAGED_START);
});

test("an update replaces what is shown only once there is something to replace", () => {
  const ready = remoteReducer(REMOTE_START, {type: "ready", data: {n: 1}});
  assert.deepEqual(remoteReducer(ready, {type: "update", fn: d => ({n: d.n + 1})}), {status: "ready", data: {n: 2}, error: null});
  assert.deepEqual(remoteReducer(REMOTE_START, {type: "update", fn: () => ({n: 9})}), REMOTE_START);
});

test("a change: idle, running, then done with the answer or error with the refusal; running twice is one run", () => {
  assert.deepEqual(ACTION_START, {status: "idle", error: null, result: null});
  const running = actionReducer(ACTION_START, {type: "run"});
  assert.equal(running.status, "running");
  assert.equal(actionReducer(running, {type: "run"}), running);
  assert.deepEqual(actionReducer(running, {type: "done", result: 1}), {status: "done", error: null, result: 1});
  const error = new Error("no");
  assert.deepEqual(actionReducer(running, {type: "fail", error}), {status: "error", error, result: null});
  assert.deepEqual(actionReducer(actionReducer(running, {type: "fail", error}), {type: "reset"}), ACTION_START);
});
