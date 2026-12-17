import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {DEFAULT_CONFIG, normalizeConfig, loadConfig, otherEnvironments, stageLabel, environmentFor} from "../src/shared/infrastructure/config.js";

const read = name => JSON.parse(readFileSync(new URL(`../${name}`, import.meta.url), "utf8"));
const answer = (status, body) => ({ok: status >= 200 && status < 300, status, json: async () => body});
const COGNITO = {mode: "cognito", domain: "https://fleet.auth.ap-south-1.amazoncognito.com/", clientId: "abc", redirectUri: "https://fleet.test/"};

test("the committed config.json is the local default", () => {
  assert.deepEqual(normalizeConfig(read("config.json")), DEFAULT_CONFIG);
});

test("config.example.json is a valid cognito config", () => {
  const config = normalizeConfig(read("config.example.json"));
  assert.equal(config.auth.mode, "cognito");
  assert.deepEqual(config.environments.map(e => e.label), ["Dev", "Stage", "Production"]);
});

test("gaps are filled from the default", () => {
  const config = normalizeConfig({apiUrl: " http://x/graphql "});
  assert.equal(config.stage, "dev");
  assert.equal(config.apiUrl, "http://x/graphql");
  assert.deepEqual(config.auth, {mode: "local", localSub: "local-fleet-engineer-sub"});
  assert.equal(config.environments.length, 3);
});

test("a cognito config keeps its three values and loses a trailing slash on the domain", () => {
  const config = normalizeConfig({stage: "prod", apiUrl: "https://api/graphql", auth: COGNITO});
  assert.deepEqual(config.auth, {mode: "cognito", domain: "https://fleet.auth.ap-south-1.amazoncognito.com", clientId: "abc", redirectUri: "https://fleet.test/"});
});

test("a wrong config is refused", () => {
  assert.throws(() => normalizeConfig(null), /not an object/);
  assert.throws(() => normalizeConfig([]), /not an object/);
  assert.throws(() => normalizeConfig({stage: "dev"}), /no apiUrl/);
  assert.throws(() => normalizeConfig({apiUrl: "u", auth: {mode: "cognito", domain: "https://d"}}), /cognito sign-in needs/);
  assert.throws(() => normalizeConfig({stage: "prod", apiUrl: "u", auth: {mode: "local"}}), /not allowed on prod/);
});

test("the switcher never links to the current environment or to one without an address", () => {
  const config = normalizeConfig({
    stage: "qa", apiUrl: "u",
    environments: [{stage: "dev", url: ""}, {stage: "qa", url: "https://stage/"}, {stage: "prod", label: "Production", url: "https://prod/"}, {url: "https://nameless/"}],
  });
  assert.deepEqual(otherEnvironments(config), [{stage: "prod", label: "Production", url: "https://prod/"}]);
  assert.deepEqual(otherEnvironments(normalizeConfig({apiUrl: "u"})), []);
});

test("stages read as Dev, Stage and Production", () => {
  assert.equal(stageLabel("qa"), "Stage");
  assert.equal(stageLabel("prod"), "Production");
  assert.equal(stageLabel("dev", [{stage: "dev", label: "Dev (Mumbai)"}]), "Dev (Mumbai)");
  assert.equal(stageLabel("sandbox"), "sandbox");
});

test("the marker follows the stage the API reports, and says so when config.json names another", () => {
  const config = normalizeConfig({
    stage: "qa", apiUrl: "u",
    environments: [{stage: "dev", url: "https://dev/"}, {stage: "qa", url: "https://stage/"}, {stage: "prod", url: "https://prod/"}],
  });
  assert.deepEqual(environmentFor(config, "qa"), {stage: "qa", prod: false, label: "Stage", others: [config.environments[0], config.environments[2]], mismatch: null});
  assert.deepEqual(environmentFor(config, null).stage, "qa", "before the person is known the config's stage is shown");
  const prod = environmentFor(config, "prod");
  assert.deepEqual([prod.prod, prod.label, prod.mismatch], [true, "Production", "config.json says qa"]);
  assert.deepEqual(prod.others.map(e => e.stage), ["dev", "qa"], "never a link to the stage the API is on");
  const local = environmentFor(normalizeConfig({apiUrl: "u"}), "local");
  assert.deepEqual([local.label, local.prod, local.mismatch], ["Local", false, null]);
});

test("loadConfig: read and valid means api mode", async () => {
  const calls = [];
  const result = await loadConfig(async (url, init) => { calls.push([url, init]); return answer(200, {apiUrl: "http://x/graphql"}); });
  assert.equal(result.mode, "api");
  assert.equal(result.config.apiUrl, "http://x/graphql");
  assert.deepEqual(calls, [["config.json", {cache: "no-store"}]]);
});

test("loadConfig: no config to read means sample mode, whatever the reason", async () => {
  assert.equal((await loadConfig(async () => answer(404, {}))).mode, "sample");
  assert.equal((await loadConfig(async () => { throw new TypeError("Failed to fetch"); })).mode, "sample");
  assert.equal((await loadConfig(async () => ({ok: true, status: 200, json: async () => { throw new SyntaxError("<!doctype"); }}))).mode, "sample");
  assert.equal((await loadConfig(undefined)).mode, "sample");
});

test("loadConfig: a config that was read and is wrong is reported, not replaced by sample data", async () => {
  const result = await loadConfig(async () => answer(200, {stage: "prod", apiUrl: "u", auth: {mode: "local"}}));
  assert.equal(result.mode, "invalid");
  assert.match(result.reason, /not allowed on prod/);
});
