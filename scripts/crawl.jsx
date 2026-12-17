// Mounts every route in a DOM and clicks every button once. Catches errors in branches a static render never reaches.
// Four passes:
//   sample    every route, with no backend and no config.json: the design prototype
//   api       every route against a fake admin API that answers from SDL-shaped fixtures (test/fixtures)
//   empty     the wired routes against an API with no organizations and no release feed
//   error     the wired routes while the API answers every query with an error, then while it is unreachable
// and a last pass over the screens shown before the app: sign-in, no access, API unreachable, bad config.
import "./dom-setup.js";
import {readFileSync} from "node:fs";
import React from "react";
import {createRoot} from "react-dom/client";
import {App, ROUTE_NAMES, orgRouteNames} from "../src/app/App.jsx";
import {Root} from "../src/app/Root.jsx";
import {startSession, enterSampleMode, getSession} from "../src/shared/application/session.js";
import {createFixtureApi, LOCAL_CONFIG} from "../test/support/fixtureApi.js";
import {FIXTURE_ORG} from "../test/fixtures/fleetFixtures.js";

const SDL = readFileSync("test/fixtures/fleet.schema.gql", "utf8");
const WIRED = ["organizations", "audit", "reference-data", "app-releases", "console-settings"];
const ORG_ROUTES = orgRouteNames(FIXTURE_ORG.slug);
const API_ROUTES = [...ROUTE_NAMES.filter(n => !n.startsWith("org-")), ...ORG_ROUTES];
const WIRED_ROUTES = [...WIRED, ...ORG_ROUTES];
const isWired = name => WIRED.includes(name) || name.startsWith("org-");

const errors = [];
const origError = console.error;
console.error = (...a) => { errors.push(a.map(String).join(" ").slice(0, 300)); };

// Lets promises and their state updates finish.
const settle = () => React.act(async () => { for (let i = 0; i < 6; i++) await new Promise(r => setTimeout(r, 0)); });
// A stand-in for window.location: jsdom cannot navigate, and the sign-in flow leaves the page.
const visited = [];
const fakeLocation = {search: "", hash: "", pathname: "/", assign: url => visited.push(url)};
const browserEnv = fetchImpl => ({fetchImpl, location: fakeLocation, history: window.history, cryptoImpl: globalThis.crypto});

// Mounts one element, clicks every button once, and runs `expect(host)` before and after the clicks.
async function visit(label, element, expect) {
  errors.length = 0;
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  let clicks = 0;
  try {
    React.act(() => { root.render(element); });
    await settle();
    if (!host.textContent.length) throw new Error("rendered nothing");
    if (expect) expect(host, "after loading");
    for (let i = 0; i < 400; i++) {
      const buttons = host.querySelectorAll("button:not([disabled])");
      if (i >= buttons.length) break;
      React.act(() => { buttons[i].dispatchEvent(new window.MouseEvent("click", {bubbles: true})); });
      await settle();
      clicks++;
    }
    if (expect) expect(host, "after the clicks");
  } catch (e) {
    errors.push("THROWN " + (e && e.message));
  }
  try { React.act(() => { root.unmount(); }); await settle(); } catch (e) { errors.push("THROWN on unmount " + (e && e.message)); }
  host.remove();
  if (errors.length) { origError("FAIL", label, "\n   " + [...new Set(errors)].slice(0, 4).join("\n   ")); return false; }
  console.log("ok  ", label.padEnd(34), clicks, "clicks");
  return true;
}

const text = host => host.textContent;
const stillLoading = host => [...host.querySelectorAll('[role="status"]')].some(n => /^Loading/.test(n.textContent.trim()));
const alerts = host => [...host.querySelectorAll('[role="alert"]')].map(n => n.textContent.trim());

// A page that has data: it left the loading state and shows no error.
function loaded(needle) {
  return (host, when) => {
    if (stillLoading(host)) throw new Error(`still loading ${when}`);
    const shown = alerts(host);
    if (shown.length) throw new Error(`shows an error ${when}: ${shown[0].slice(0, 160)}`);
    // Clicking moves between tabs and filters, so the fixture text is only expected on arrival.
    if (needle && when === "after loading" && !text(host).includes(needle)) throw new Error(`does not show "${needle}" ${when}`);
  };
}
// A page whose data failed: it says so, with the API's message, and still has its shell.
function failed(needle) {
  return (host, when) => {
    if (stillLoading(host)) throw new Error(`still loading ${when}`);
    if (!alerts(host).some(a => a.includes(needle))) throw new Error(`does not show the error "${needle}" ${when}`);
    if (!host.querySelector("nav")) throw new Error(`lost its shell ${when}`);
  };
}

// What each wired route must show from the fixtures, to prove the data reached the page.
const SHOWS = {
  "organizations": "Lakeside Veterinary Group",
  "audit": "Clinic audit log",
  "reference-data": "Clinical codes",
  "app-releases": "5.2.1",
  "console-settings": "Local Fleet Engineer",
  [ORG_ROUTES[0]]: "org_lakeside",
};
const orgTabShows = name => (name.endsWith("-clinics") ? "Lakeside Exotics Kochi" : name.endsWith("-audit") ? "Audit log" : "Lakeside Veterinary Group");

async function main() {
  let failures = 0;
  const run = async (label, element, expect) => { if (!(await visit(label, element, expect))) failures++; };
  const startApi = async options => {
    const api = createFixtureApi(SDL, options);
    await React.act(async () => { await startSession(browserEnv(api.fetch)); });
    if (getSession().status !== "ready" || getSession().mode !== "api") throw new Error("the fixture session did not start: " + getSession().status);
    return api;
  };

  console.log("\n— sample mode: every route, no backend —");
  React.act(() => { enterSampleMode(); });
  for (const name of ROUTE_NAMES) await run(name, <App initialRoute={name}/>, isWired(name) ? loaded() : null);

  console.log("\n— api mode: every route against SDL-shaped fixtures —");
  let api = await startApi({});
  for (const name of API_ROUTES) {
    const calls = api.calls.length;
    await run("api " + name, <App initialRoute={name}/>, isWired(name) ? loaded(SHOWS[name] || orgTabShows(name)) : (host, when) => {
      if (!text(host).includes("not connected to the admin API yet") && !text(host).includes("Deferred screen")) throw new Error(`is not marked as sample data ${when}`);
    });
    if (!isWired(name) && api.calls.length !== calls) { failures++; origError("FAIL", name, "an unwired page called the API"); }
  }
  if (!api.calls.every(c => c.headers["x-local-fleet-sub"] === LOCAL_CONFIG.auth.localSub)) { failures++; origError("FAIL: a request went out without the local sign-in header"); }
  if (!api.calls.some(c => /savePreferences/.test(c.query))) { failures++; origError("FAIL: clicking a preference did not call savePreferences"); }

  console.log("\n— api mode, empty: no organizations, no release feed —");
  api = await startApi({empty: true});
  const EMPTY_SHOWS = {"organizations": "There are no organizations yet", "app-releases": "The release bucket is not readable", "reference-data": "There are no organizations yet", "audit": "Nobody is on the team yet", "console-settings": "Nobody is on the team yet"};
  for (const name of WIRED) await run("empty " + name, <App initialRoute={name}/>, loaded(EMPTY_SHOWS[name]));

  console.log("\n— api mode, failing: the API answers with an error, then is unreachable —");
  api = await startApi({});
  api.options.fail = "graphql";
  for (const name of WIRED_ROUTES) await run("error " + name, <App initialRoute={name}/>, failed("The fixture API was told to fail"));
  api.options.fail = "network";
  for (const name of WIRED_ROUTES) await run("offline " + name, <App initialRoute={name}/>, failed("Fleet could not reach the admin API"));

  console.log("\n— before the app: sign-in, no access, unreachable, bad config —");
  const gate = async (label, options, needle) => {
    const fx = createFixtureApi(SDL, options);
    await React.act(async () => { await startSession(browserEnv(fx.fetch)); });
    await run(label, <Root/>, host => { if (!text(host).includes(needle)) throw new Error(`does not show "${needle}"`); });
  };
  const COGNITO = {...LOCAL_CONFIG, stage: "prod", auth: {mode: "cognito", domain: "https://fleet.auth.fixture.test", clientId: "client-1", redirectUri: "https://fleet.fixture.test/"}};
  await gate("gate no config.json", {config: null}, "Sample data");
  await gate("gate forbidden", {meError: "FORBIDDEN"}, "You do not have access to Fleet");
  await gate("gate unauthenticated", {meError: "UNAUTHENTICATED"}, "You do not have access to Fleet");
  await gate("gate unreachable", {fail: "network"}, "Fleet could not reach the admin API");
  await gate("gate bad config", {config: {stage: "prod", apiUrl: "https://api.fixture.test/graphql", auth: {mode: "local"}}}, "Fleet is not set up correctly");
  await gate("gate signed out", {config: COGNITO}, "Sign in to Fleet");
  if (!visited.some(u => u.startsWith("https://fleet.auth.fixture.test/oauth2/authorize?") && u.includes("code_challenge_method=S256"))) { failures++; origError("FAIL: the Sign in button did not go to the hosted sign-in with PKCE"); }
  await gate("gate ready", {}, "Lakeside Veterinary Group");

  return failures;
}

main().then(failures => process.exit(failures ? 1 : 0), e => { origError("FAIL: the crawl itself broke:", e); process.exit(1); });
