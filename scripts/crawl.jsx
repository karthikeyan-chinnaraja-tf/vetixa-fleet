// Mounts every route in a DOM and clicks every button once. Catches errors in branches a static render never reaches.
// Seven passes:
//   sample    every route, with no backend and no config.json: the design prototype
//   api       every route against a fake admin API that answers from SDL-shaped fixtures (test/fixtures)
//   empty     the wired routes against an API with no organizations, no jobs, and no release feed or queues to read
//   error     the wired routes while the API answers every query with an error, then while it is unreachable
//   partial   one query fails while the rest answer: the failed part says so and the rest of the page stays
//   more      a "Load more" that fails keeps the rows already shown
//   changes   forms filled in and sent: what each role sees, a refusal for an old sign-in, and the page after the API answers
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
const WIRED = ["overview", "organizations", "provisioning", "releases", "backups", "approvals", "sync", "jobs", "security-events", "audit", "reference-data", "app-releases", "console-settings",
  "flags", "configuration", "announcements", "data-requests", "subscriptions", "billing", "usage"];
const ORG_ROUTES = orgRouteNames(FIXTURE_ORG.slug);
// An organization that is still being set up: no clinics, no devices, nothing reported.
const NEW_ORG_ROUTES = ["org-northgate", "org-northgate-sync", "org-northgate-usage", "org-northgate-subscription"];
const API_ROUTES = [...ROUTE_NAMES.filter(n => !n.startsWith("org-")), ...ORG_ROUTES, ...NEW_ORG_ROUTES];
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
// A page that has data and none of the design's sample text.
function shows(needle, never = []) {
  const base = loaded(needle);
  return (host, when) => {
    base(host, when);
    for (const sample of never) if (text(host).includes(sample)) throw new Error(`shows sample text "${sample}" ${when}`);
  };
}
// A page where one part failed: that part says so, and what the other queries returned is still there.
// On an organization's page the clicks move to its other tabs, so there the error is only expected on arrival.
function partly(errorNeedle, kept, staysOnPage = true) {
  return (host, when) => {
    if (stillLoading(host)) throw new Error(`still loading ${when}`);
    if ((staysOnPage || when === "after loading") && !alerts(host).some(a => a.includes(errorNeedle))) throw new Error(`does not show the error "${errorNeedle}" ${when}`);
    if (when === "after loading" && !text(host).includes(kept)) throw new Error(`lost "${kept}" when another part failed`);
    if (!host.querySelector("nav")) throw new Error(`lost its shell ${when}`);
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
  "overview": "Counted 10 Dec 2026",
  "organizations": "Lakeside Veterinary Group",
  "provisioning": "relation \"clinic_groups\" does not exist",
  "releases": "Ring 0 is not finished: Lakeside Veterinary Group still behind.",
  "backups": "pg_dump: error: query was canceled due to statement timeout",
  "approvals": "The owner closed the clinic and asked us to stop the account.",
  "sync": "Reception PC",
  "jobs": "Every day at 00:30 UTC",
  "security-events": "Role changed from MANAGER to CLINIC_ADMIN.",
  "audit": "Clinic audit log",
  "reference-data": "Clinical codes",
  "app-releases": "5.2.1",
  "console-settings": "Local Fleet Engineer",
  "flags": "Voice to form draft during a visit",
  "configuration": "Clinics open six days a week; three days hid a dead reception PC",
  "announcements": "Maintenance on Saturday night",
  "data-requests": "DR-0003",
  "subscriptions": "₹1,500.00",
  "billing": "VX/26-27/0042",
  "usage": "2.5 GB",
  [ORG_ROUTES[0]]: "org_lakeside",
  "org-northgate": "org_north_gate",
  "org-northgate-sync": "No device in this organization has reported yet.",
  "org-northgate-usage": "Nothing to count until this organization's schema is built.",
  "org-northgate-subscription": "No invoice has been recorded for this organization.",
};
const ORG_TAB_SHOWS = {clinics: "Lakeside Exotics Kochi", audit: "The owner says a vaccination reminder never went out", sync: "ROW_VERSION_STALE",
  flags: "Trial agreed with the owner in writing", config: "A 24-hour hospital; we want to hear within a day",
  subscription: "VX/26-27/0042", usage: "2.5 GB"};
const orgTabShows = name => ORG_TAB_SHOWS[name.split("-").pop()] || "Lakeside Veterinary Group";
// Text that must never reach a page that reads the API: the sample numbers of the design.
const SAMPLE_ONLY = {
  "overview": ["Service health", "Data-quality checks", "Recent ops activity", "Harborview Pet Care", "p95"],
  "provisioning": ["Brightwater", "Fernhill", "Alderway", "Draft saved"],
  "releases": ["0148", "org_harborview", "Pause run", "Run next ring"],
  "approvals": ["Harborview", "Three sample requests"],
  "backups": ["org_ironwood", "Instance snapshot", "Cross-region copy", "Recovery targets"],
  "sync": ["Server pipeline", "Why pushes were rejected", "Heartbeat contract", "Harborview"],
  "jobs": ["dunning-reminders", "Next up", "What every job must do"],
  "security-events": ["Failed sign-ins by org", "Thresholds", "What Fleet can do to a user", "Lockouts 24h", "Dubai"],
  "flags": ["a.menon", "offline_first_sync", "Turn on next ring", "Stale"],
  "configuration": ["Consistency checks", "Trial length", "a.menon", "Point-in-time recovery window", "Data imports may run"],
  "announcements": ["Banner · email", "WhatsApp to owners", "Invoice format changes from January", "Ask users to acknowledge"],
  "data-requests": ["DR-0031", "Retention · Maple Vet Group", "Run the next step", "Audio for AI drafts"],
  "usage": ["Top-ups and overrides", "Near limit", "What happens at the limit", "Harborview", "Export CSV"],
  "billing": ["UPI AutoPay", "Debit failed", "Coming up", "Record and send receipt", "VX/26-27/0412", "Send reminder"],
  "subscriptions": ["Recurring revenue", "Sunrise Animal Clinics", "Past due or worse", "Annual cycle from 02 Jan", "Switch to annual"],
  "audit": ["Arrives in a later phase", "Cedar & Paw", "last 7 days"],
  [`org-${FIXTURE_ORG.slug}-subscription`]: ["Switch to annual", "Cancel at period end", "Granted free", "Arrives in a later phase"],
  [`org-${FIXTURE_ORG.slug}-usage`]: ["Top-ups and overrides", "Last 6 months", "Billing cycle", "Arrives in a later phase"],
};

// Loads a page, makes one query fail, clicks the first "Load more" whose list that query feeds, and checks that
// the rows already shown are still there beside the error.
async function loadMoreFails(api, name, field, kept) {
  errors.length = 0;
  const label = `more ${name} without ${field}`;
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  const problems = [];
  try {
    React.act(() => { root.render(<App initialRoute={name}/>); });
    await settle();
    const rowsBefore = text(host).length;
    if (!text(host).includes(kept)) problems.push(`does not show "${kept}" before loading more`);
    api.options.failOnly = [field];
    const before = api.calls.length;
    for (const button of [...host.querySelectorAll("button")].filter(b => b.textContent.trim() === "Load more")) {
      React.act(() => { button.dispatchEvent(new window.MouseEvent("click", {bubbles: true})); });
      await settle();
    }
    if (api.calls.length === before) problems.push("found no Load more to click");
    if (!alerts(host).some(a => a.includes(`Could not load more: The fixture API was told to fail ${field}`))) problems.push("does not say that loading more failed");
    if (!text(host).includes(kept)) problems.push(`lost "${kept}" after a failed load more`);
    if (text(host).length < rowsBefore) problems.push("shows less than before the failed load more");
    api.options.failOnly = null;
    const retry = [...host.querySelectorAll("button")].filter(b => b.textContent.trim() === "Load more");
    for (const button of retry) { React.act(() => { button.dispatchEvent(new window.MouseEvent("click", {bubbles: true})); }); await settle(); }
    if (alerts(host).length) problems.push("still shows the error after loading more worked: " + alerts(host)[0].slice(0, 120));
  } catch (e) {
    problems.push("THROWN " + (e && e.message));
  }
  api.options.failOnly = null;
  try { React.act(() => { root.unmount(); }); await settle(); } catch (e) { problems.push("THROWN on unmount " + (e && e.message)); }
  host.remove();
  problems.push(...errors);
  if (problems.length) { origError("FAIL", label, "\n   " + [...new Set(problems)].slice(0, 4).join("\n   ")); return false; }
  console.log("ok  ", label.padEnd(34));
  return true;
}


// ---- Changes: forms filled in and sent, as a person would ----
const buttonsNamed = (host, name) => [...host.querySelectorAll("button")].filter(b => b.textContent.trim() === name);
async function press(host, name, index = 0) {
  const button = buttonsNamed(host, name)[index];
  if (!button) throw new Error(`no button "${name}"`);
  if (button.disabled) throw new Error(`the button "${name}" is off`);
  React.act(() => { button.dispatchEvent(new window.MouseEvent("click", {bubbles: true})); });
  await settle();
}
// Sets a controlled input, textarea or select the way React notices.
async function fill(host, selector, value) {
  const el = host.querySelector(selector);
  if (!el) throw new Error(`no field ${selector}`);
  const proto = el.tagName === "TEXTAREA" ? window.HTMLTextAreaElement : el.tagName === "SELECT" ? window.HTMLSelectElement : window.HTMLInputElement;
  Object.getOwnPropertyDescriptor(proto.prototype, "value").set.call(el, value);
  React.act(() => { el.dispatchEvent(new window.Event(el.tagName === "SELECT" ? "change" : "input", {bubbles: true})); });
  await settle();
}
const must = (ok, message) => { if (!ok) throw new Error(message); };

// Mounts a route against a fixture API with the given options and runs `steps(host, api)`.
async function scenario(label, options, route, steps) {
  errors.length = 0;
  const api = createFixtureApi(SDL, options);
  await React.act(async () => { await startSession(browserEnv(api.fetch)); });
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  const problems = [];
  try {
    React.act(() => { root.render(<App initialRoute={route}/>); });
    await settle();
    await steps(host, api);
  } catch (e) {
    problems.push("THROWN " + (e && e.message));
  }
  try { React.act(() => { root.unmount(); }); await settle(); } catch (e) { problems.push("THROWN on unmount " + (e && e.message)); }
  host.remove();
  problems.push(...errors);
  if (problems.length) { origError("FAIL", label, "\n   " + [...new Set(problems)].slice(0, 4).join("\n   ")); return false; }
  console.log("ok  ", label);
  return true;
}
const mutationsSent = api => api.calls.filter(c => /^\s*mutation/.test(c.query));

const CHANGES = [
  ["organizations: a Viewer sees no changes", {role: "VIEWER"}, "organizations", async host => {
    must(text(host).includes("Lakeside Veterinary Group"), "no organizations");
    must(!buttonsNamed(host, "Manage").length, "a Viewer is offered Manage");
  }],
  ["organizations: Ops suspends with a reason", {role: "OPS"}, "organizations", async (host, api) => {
    await press(host, "Manage");
    must(!host.querySelector('select[id^="ring-"]'), "Ops is offered the ring");
    must(text(host).includes("Changing the ring and asking to delete need the Engineer role."), "does not say what Ops cannot do");
    await press(host, "Suspend…");
    must(buttonsNamed(host, "Suspend")[0].disabled, "suspend is on with no reason");
    await fill(host, "textarea", "Owner asked us to pause the account");
    await press(host, "Suspend");
    must(mutationsSent(api).some(c => /suspendOrganization/.test(c.query) && c.variables.reason === "Owner asked us to pause the account"), "did not send the suspension");
    must(text(host).includes("Suspended. The clinic app becomes read only: each device sends the changes it queued"), "does not say it is suspended");
    must(text(host).includes("The clinic app is read only once each device has sent the changes it queued."), "the row does not say what suspension does");
    must(!alerts(host).length, "shows an error: " + alerts(host)[0]);
  }],
  ["organizations: an old sign-in reads sign in again", {reauth: true}, "organizations", async host => {
    await press(host, "Manage");
    await press(host, "Suspend…");
    await fill(host, "textarea", "Owner asked us to pause the account");
    await press(host, "Suspend");
    must(alerts(host).some(a => a.includes("Sign in again to do this")), "does not ask to sign in again");
  }],
  ["provisioning: a Viewer reads, and is told why there is no form", {role: "VIEWER"}, "provisioning", async host => {
    must(text(host).includes("Starting a new organization needs the Ops or Engineer role."), "no role line for the form");
    must(text(host).includes("Inviting the owner and marking live need the Ops or Engineer role."), "no role line for the gates");
    must(!buttonsNamed(host, "Provision").length && !buttonsNamed(host, "Retry the build").length, "a Viewer is offered a change");
  }],
  ["provisioning: Ops provisions an organization and sees its build queued", {role: "OPS"}, "provisioning", async (host, api) => {
    must(buttonsNamed(host, "Provision")[0].disabled, "provision is on with an empty form");
    await fill(host, "#np-name", "Brightwater Vets");
    await fill(host, "#np-code", "Brightwater");
    must(text(host).includes("Schema org_brightwater."), "the code was not put in lower case, or no schema name shown");
    await fill(host, "#np-owner", "Sneha Iyer");
    await fill(host, "#np-email", "sneha@brightwater.in");
    await press(host, "Provision");
    const sent = mutationsSent(api).find(c => /provisionOrganization/.test(c.query));
    must(sent && sent.variables.input.code === "brightwater" && sent.variables.input.ring === 2, "did not send the new organization");
    must(text(host).includes("Brightwater Vets is listed and the build of its schema is queued."), "does not say it is queued");
    must(host.querySelector("#pv-org").value === api.fixtures.organizations[3].id, "does not open the new organization");
    must(text(host).includes("Waiting for the background runner."), "does not show the queued build");
    must(!alerts(host).length, "shows an error: " + alerts(host)[0]);
  }],
  ["provisioning: a live organization's owner is not re-invited", {}, "provisioning", async host => {
    await fill(host, "#pv-org", "6f1d2c3b-4a59-4e6f-8a7b-9c0d1e2f3a4b");
    must(!buttonsNamed(host, "Issue a new temporary password").length && !buttonsNamed(host, "Invite the owner").length, "a live owner can be re-invited");
    must(text(host).includes("resets their own password from the sign-in page"), "does not say how a live owner gets back in");
  }],
  ["provisioning: inviting the owner shows the password once", {}, "provisioning", async (host, api) => {
    const northGate = api.fixtures.organizations.find(o => o.code === "NORTH-GATE");
    northGate.schemaReady = true;
    await fill(host, "#pv-org", "6f1d2c3b-4a59-4e6f-8a7b-9c0d1e2f3a4b");
    await fill(host, "#pv-org", northGate.id);
    await press(host, "Invite the owner");
    must(text(host).includes("Fx7!tempPass-2026"), "the password is not shown");
    must(text(host).includes("It will not be shown again."), "no warning that it is shown once");
    await press(host, "I have passed it on");
    must(!text(host).includes("Fx7!tempPass-2026"), "the password is still shown");
  }],
  ["migrations: Ops reads the rings and is told who runs them", {role: "OPS"}, "releases", async host => {
    must(text(host).includes("Running migrations needs the Engineer role."), "no role line");
    must(!buttonsNamed(host, "Run ring 0…").length, "Ops is offered a run");
  }],
  ["migrations: an Engineer runs ring 0 with a reason", {}, "releases", async (host, api) => {
    must(!buttonsNamed(host, "Run ring 1…").length, "a waiting ring can be run");
    await press(host, "Run ring 0…");
    await fill(host, "#ring-run-0-reason", "Ship the reminder snooze column");
    await press(host, "Queue 1 migration");
    must(mutationsSent(api).some(c => /runMigrations/.test(c.query) && c.variables.ring === 0), "did not send the run");
    must(text(host).includes("Queued 1 migration for ring 0."), "does not say what was queued");
    must(text(host).includes("Queued"), "the schema does not show its queued migration");
    must(!alerts(host).length, "shows an error: " + alerts(host)[0]);
  }],
  ["migrations: an old sign-in reads sign in again", {reauth: true}, "releases", async host => {
    await press(host, "Run ring 0…");
    await fill(host, "#ring-run-0-reason", "Ship the reminder snooze column");
    await press(host, "Queue 1 migration");
    must(alerts(host).some(a => a.includes("Sign in again to do this")), "does not ask to sign in again");
  }],
  ["backups: Ops reads backups and is told who asks to restore", {role: "OPS"}, "backups", async host => {
    must(text(host).includes("Asking to restore needs the Engineer role."), "no role line");
    must(text(host).includes("A scheduled nightly backup is not set up yet"), "no note that backups are not scheduled");
    must(!buttonsNamed(host, "Ask to restore…").length, "Ops is offered a restore");
  }],
  ["backups: an Engineer asks to restore a finished backup", {}, "backups", async (host, api) => {
    must(buttonsNamed(host, "Ask to restore…").length === 2, "only finished backups may be restored");
    await press(host, "Ask to restore…");
    await fill(host, "#restore-b-a1-reason", "A bulk import overwrote patient records");
    await press(host, "Ask a second Engineer");
    const sent = mutationsSent(api).find(c => /requestApproval/.test(c.query));
    must(sent && sent.variables.input.backupId === "b-a1" && sent.variables.input.action === "RESTORE_ORGANIZATION", "did not send the request");
    must(alerts(host).some(a => a.includes("There is already an open request")), "the second request for the same organization is not refused");
    await press(host, "Show", 0);
    await press(host, "Ask to restore…");
    await fill(host, "#restore-b-c2-reason", "The owner wants the September copy back");
    await press(host, "Ask a second Engineer");
    must(text(host).includes("Restore of Peepal Tree Pet Clinic requested."), "does not say it was requested");
  }],
  ["approvals: a Viewer reads every request and decides none", {role: "VIEWER"}, "approvals", async host => {
    must(text(host).includes("Old Mill Vets"), "no requests");
    must(!buttonsNamed(host, "Decide").length, "a Viewer is offered a decision");
    must(text(host).includes("Asking for and deciding a deletion or a restore need the Engineer role."), "no role line");
  }],
  ["approvals: an Engineer approves a deletion, which is carried out at once", {}, "approvals", async (host, api) => {
    must(buttonsNamed(host, "Decide").length === 1, "only the request someone else made can be decided");
    must(text(host).includes("Waiting for another Engineer. The person who asked can never decide."), "does not say why the own request cannot be decided");
    await press(host, "Decide");
    await fill(host, "#decide-ap-1-note", "Confirmed with the owner by phone");
    await press(host, "Approve and delete now");
    const sent = mutationsSent(api).find(c => /decideApproval/.test(c.query));
    must(sent && sent.variables.approve === true && sent.variables.note === "Confirmed with the owner by phone", "did not send the decision");
    must(text(host).includes("Delete organization for Peepal Tree Pet Clinic: carried out."), "does not say it was carried out");
    must(api.fixtures.organizations[2].status === "DELETED", "the organization was not deleted");
    must(!alerts(host).length, "shows an error: " + alerts(host)[0]);
  }],
  ["approvals: deciding with an old sign-in reads sign in again", {reauth: true}, "approvals", async host => {
    await press(host, "Decide");
    await press(host, "Reject");
    must(alerts(host).some(a => a.includes("Sign in again to do this")), "does not ask to sign in again");
  }],
  ["approvals: an Engineer asks to delete an organization", {}, "approvals", async (host, api) => {
    must(buttonsNamed(host, "Ask a second Engineer")[0].disabled, "asking is on with no organization and no reason");
    await fill(host, "#del-org", "7a2e3d4c-5b6a-4f70-9b8c-0d1e2f3a4b5c");
    await fill(host, "#del-ask-reason", "The trial ended and the owner left");
    await press(host, "Ask a second Engineer");
    must(text(host).includes("Deletion of North Gate Animal Hospital requested."), "does not say it was requested");
    must(api.fixtures.approvals[0].organizationName === "North Gate Animal Hospital" && text(host).includes("The trial ended and the owner left"), "the request is not in the list");
  }],
  ["organizations: an Engineer asks to delete from the row", {}, "organizations", async (host, api) => {
    await press(host, "Manage", 1);
    await press(host, "Ask to delete…");
    await fill(host, "textarea", "The trial ended and the owner left");
    await press(host, "Ask a second Engineer");
    must(mutationsSent(api).some(c => /requestApproval/.test(c.query) && c.variables.input.action === "DELETE_ORGANIZATION"), "did not send the request");
    must(text(host).includes("Request sent. Another Engineer approves or rejects it on Approvals"), "does not say it was sent");
  }],
  ["organizations: an Engineer moves a ring and back", {}, "organizations", async (host, api) => {
    await press(host, "Manage");
    await fill(host, 'select[id^="ring-"]', "2");
    await press(host, "Save ring");
    must(api.fixtures.organizations[0].ring === 2 && text(host).includes("Ring 2 saved."), "the ring did not change");
    await fill(host, 'select[id^="ring-"]', "0");
    await press(host, "Save ring");
    must(api.fixtures.organizations[0].ring === 0, "the ring did not go back");
  }],
  ["flags: a Viewer reads every flag and is offered no change", {role: "VIEWER"}, "flags", async host => {
    must(text(host).includes("Creating, changing, overriding and archiving flags need the Engineer role."), "no role line");
    must(!buttonsNamed(host, "Create the flag").length, "a Viewer is offered a new flag");
    await press(host, "Open");
    must(text(host).includes("Trial agreed with the owner in writing"), "the override and its reason are not shown");
    must(!buttonsNamed(host, "Add an override…").length && !buttonsNamed(host, "Remove…").length && !buttonsNamed(host, "Archive…").length, "a Viewer is offered a change");
  }],
  ["flags: an Engineer creates a flag, overrides it for one organization and archives it", {}, "flags", async (host, api) => {
    must(buttonsNamed(host, "Create the flag")[0].disabled, "create is on with an empty form");
    await fill(host, "#nf-key", "uitest_crawl_flow");
    await fill(host, "#nf-desc", "A flow made by the check");
    await fill(host, "#nf-ring", "0");
    await press(host, "Create the flag");
    const sent = mutationsSent(api).find(c => /createFeatureFlag/.test(c.query));
    must(sent && sent.variables.input.key === "uitest_crawl_flow" && sent.variables.input.rolloutRing === 0 && sent.variables.input.defaultEnabled === false, "did not send the new flag");
    must(text(host).includes("uitest_crawl_flow created."), "does not say it was created");
    // The list is in key order: ai_form_drafts, reminder_sms, then the new flag.
    await press(host, "Open", 2);
    await press(host, "Add an override…");
    must(buttonsNamed(host, "Save the override")[0].disabled, "save is on with no organization and no reason");
    await fill(host, "#flag-uitest_crawl_flow-add-org", FIXTURE_ORG.id);
    await fill(host, "#flag-uitest_crawl_flow-add-value", "off");
    await fill(host, "#flag-uitest_crawl_flow-add-reason", "Held back until the owner agrees");
    await press(host, "Save the override");
    must(text(host).includes("Saved. uitest_crawl_flow is now on for 0 of 3 organizations."), "does not say what the override did");
    must(text(host).includes("Held back until the owner agrees"), "the override is not listed");
    await press(host, "Archive…");
    await press(host, "Archive");
    must(api.fixtures.featureFlags.find(f => f.key === "uitest_crawl_flow").archivedAt, "the flag was not archived");
    must(!text(host).includes("A flow made by the check"), "an archived flag stays in the list");
    await press(host, "Show archived");
    must(text(host).includes("A flow made by the check") && text(host).includes("Archived"), "archived flags are not shown on request");
    must(!alerts(host).length, "shows an error: " + alerts(host)[0]);
  }],
  ["configuration: Ops reads the switches and settings and changes none", {role: "OPS"}, "configuration", async host => {
    must(text(host).includes("Flipping a switch and changing a setting need the Engineer role."), "no role line");
    must(text(host).includes("Due reminders are held. They go out when it is back on."), "a paused switch does not say what it holds");
    must(!buttonsNamed(host, "Pause…").length && !buttonsNamed(host, "Change the fleet value…").length && !buttonsNamed(host, "Remove…").length, "Ops is offered a change");
  }],
  ["configuration: an Engineer shows the maintenance banner with a message, then takes it down", {}, "configuration", async (host, api) => {
    await press(host, "Show a banner…");
    must(buttonsNamed(host, "Show the banner")[0].disabled, "the banner can be shown with no message and no reason");
    await fill(host, "#switch-MAINTENANCE_BANNER-reason", "Database upgrade on Saturday night");
    must(buttonsNamed(host, "Show the banner")[0].disabled, "the banner can be shown with no message");
    await fill(host, "#switch-MAINTENANCE_BANNER-message", "Maintenance from 01:00 to 02:00. The app keeps working offline.");
    await press(host, "Show the banner");
    const sent = mutationsSent(api).find(c => /setFleetSwitch/.test(c.query));
    must(sent && sent.variables.key === "MAINTENANCE_BANNER" && sent.variables.enabled === true && /01:00 to 02:00/.test(sent.variables.message), "did not send the banner");
    must(text(host).includes("Maintenance banner: showing."), "does not say the banner shows");
    must(text(host).includes("Maintenance from 01:00 to 02:00. The app keeps working offline."), "the message is not shown");
    await press(host, "Take the banner down…");
    await fill(host, "#switch-MAINTENANCE_BANNER-reason", "The upgrade finished early");
    await press(host, "Take it down");
    must(api.fixtures.fleetSwitches.find(w => w.key === "MAINTENANCE_BANNER").enabled === false, "the banner is still on");
    must(text(host).includes("Maintenance banner: off."), "does not say the banner is down");
    must(!alerts(host).length, "shows an error: " + alerts(host)[0]);
  }],
  ["configuration: pausing with an old sign-in reads sign in again", {reauth: true}, "configuration", async host => {
    await press(host, "Pause…");
    await fill(host, "#switch-PROVISIONING-reason", "Holding new organizations for a day");
    await press(host, "Pause it");
    must(alerts(host).some(a => a.includes("Sign in again to do this")), "does not ask to sign in again");
  }],
  ["configuration: an Engineer changes a fleet value and gives an organization its own", {}, "configuration", async (host, api) => {
    await press(host, "Change the fleet value…", 1);
    await fill(host, '[id="setting-sync.silentAfterHours-value"]', "800");
    must(text(host).includes("Choose a value from 1 to 720 hours."), "a value past the limit is not refused on the form");
    await fill(host, '[id="setting-sync.silentAfterHours-value"]', "36");
    await fill(host, '[id="setting-sync.silentAfterHours-reason"]', "Two days still hid a dead PC");
    await press(host, "Save the value");
    must(api.fixtures.settings[1].value === 36 && text(host).includes("Saved: 36 hours for every organization without its own value."), "the value was not saved");
    await press(host, "Give an organization its own value…", 1);
    await fill(host, '[id="setting-sync.behindAfterMinutes-add-org"]', "8b3f4e5d-6c7b-4081-ac9d-1e2f3a4b5c6d");
    await fill(host, '[id="setting-sync.behindAfterMinutes-add-value"]', "240");
    await fill(host, '[id="setting-sync.behindAfterMinutes-add-reason"]', "Its one PC is only on in the evening");
    await press(host, "Save its value");
    must(api.fixtures.settings[2].overrides.some(o => o.value === 240), "the organization's value was not saved");
    must(text(host).includes("Its one PC is only on in the evening"), "the organization's value is not listed");
    must(!alerts(host).length, "shows an error: " + alerts(host)[0]);
  }],
  ["sync: silent and behind are worded from the settings, with the organization's own value", {}, "sync", async host => {
    must(text(host).includes("No report for 24 hours."), "Lakeside's own silent value is not used");
    must(text(host).includes("no push for 1 hour"), "the behind value is not used");
    must(text(host).includes("This organization has its own value."), "does not say the organization has its own value");
    must(!text(host).includes("three days"), "still says three days");
  }],
  ["announcements: a Viewer reads every announcement and changes none", {role: "VIEWER"}, "announcements", async host => {
    must(text(host).includes("Writing, publishing and withdrawing announcements need the Ops or Engineer role."), "no role line");
    must(!buttonsNamed(host, "Save as a draft").length, "a Viewer is offered a new announcement");
    await press(host, "Open");
    must(text(host).includes("Support answers from 10:00 to 16:00"), "the draft's message is not shown");
    must(!buttonsNamed(host, "Publish").length && !buttonsNamed(host, "Withdraw…").length, "a Viewer is offered a change");
  }],
  ["announcements: a draft with no times cannot be published, and says why", {role: "OPS"}, "announcements", async host => {
    await press(host, "Open");
    must(buttonsNamed(host, "Publish")[0].disabled, "a draft with no times can be published");
    must(text(host).includes("Set a start and an end before publishing."), "does not say why it cannot be published");
  }],
  ["announcements: Ops writes a draft for one organization and its vets, publishes it and withdraws it", {role: "OPS"}, "announcements", async (host, api) => {
    must(buttonsNamed(host, "Save as a draft")[0].disabled, "an empty draft can be saved");
    await fill(host, "#an-new-kind", "MAINTENANCE");
    await fill(host, "#an-new-title", "UI test maintenance window");
    await fill(host, "#an-new-body", "The app keeps working offline from 01:00 to 02:00.");
    const tick = host.querySelector(`#an-new-orgs-${FIXTURE_ORG.id}`);
    React.act(() => { tick.dispatchEvent(new window.MouseEvent("click", {bubbles: true})); });
    const vet = host.querySelector("#an-new-roles-VET");
    React.act(() => { vet.dispatchEvent(new window.MouseEvent("click", {bubbles: true})); });
    await settle();
    await fill(host, "#an-new-start", "2098-02-01T09:00");
    await fill(host, "#an-new-end", "2098-02-01T08:00");
    must(text(host).includes("The end must be after the start.") && buttonsNamed(host, "Save as a draft")[0].disabled, "an end before the start is not refused");
    await fill(host, "#an-new-end", "2098-02-02T09:00");
    await press(host, "Save as a draft");
    const sent = mutationsSent(api).find(c => /createAnnouncement/.test(c.query));
    must(sent && sent.variables.input.kind === "MAINTENANCE" && sent.variables.input.organizationIds[0] === FIXTURE_ORG.id && sent.variables.input.roles[0] === "VET" && sent.variables.input.ring === null, "did not send the draft and its audience");
    must(text(host).includes("\"UI test maintenance window\" saved as a draft."), "does not say it was saved");
    await press(host, "Open");
    must(text(host).includes("Reaches Lakeside Veterinary Group, in every ring, for Vet."), "does not say who it reaches");
    await press(host, "Publish");
    must(text(host).includes("Published. Scheduled"), "does not say it is scheduled");
    await press(host, "Withdraw…");
    await press(host, "Withdraw it");
    must(text(host).includes("Withdrawn. It is no longer shown."), "does not say it was withdrawn");
    must(api.fixtures.announcements[0].stored === "WITHDRAWN", "it was not withdrawn");
    must(!alerts(host).length, "shows an error: " + alerts(host)[0]);
  }],
  ["data requests: a Viewer reads every request and its steps and changes none", {role: "VIEWER"}, "data-requests", async host => {
    must(text(host).includes("Logging a request and moving it on need the Ops or Engineer role."), "no role line");
    must(text(host).includes("overdue"), "an overdue request is not marked");
    await press(host, "Open");
    must(text(host).includes("Export of every table started by an engineer.") || text(host).includes("the clinic admin is checking the owner's ID"), "the steps are not shown");
    must(!buttonsNamed(host, "Save the step").length && !buttonsNamed(host, "Log the request").length, "a Viewer is offered a change");
  }],
  ["data requests: Ops logs a request, is stopped from typing contact details, moves it on and closes it", {role: "OPS"}, "data-requests", async (host, api) => {
    must(text(host).includes("Never type names or contact details here"), "the form does not say to leave out names and contact details");
    await fill(host, "#dr-new-org", FIXTURE_ORG.id);
    await fill(host, "#dr-new-kind", "DELETE");
    await fill(host, "#dr-new-subject", "UI test, owner on 98450 12345");
    must(text(host).includes("That looks like a phone number.") && buttonsNamed(host, "Log the request")[0].disabled, "a phone number in the subject is not refused");
    await fill(host, "#dr-new-subject", "UI test, pet owner client 0c7e…");
    await fill(host, "#dr-new-by", "Clinic admin, for the owner");
    await fill(host, "#dr-new-received", "2026-12-10");
    await fill(host, "#dr-new-due", "2026-12-09");
    must(text(host).includes("The due day cannot be before the day it was received.") && buttonsNamed(host, "Log the request")[0].disabled, "a due day before the received day is not refused");
    await fill(host, "#dr-new-due", "2099-01-09");
    await fill(host, "#dr-new-note", "Asked by phone; the clinic checks the owner's ID");
    await press(host, "Log the request");
    const sent = mutationsSent(api).find(c => /createDataRequest/.test(c.query));
    must(sent && sent.variables.input.kind === "DELETE" && sent.variables.input.subject === "UI test, pet owner client 0c7e…" && /T/.test(sent.variables.input.dueAt), "did not send the request");
    must(text(host).includes("DR-0004 logged as received."), "does not say it was logged");
    await press(host, "Open");
    const id = api.fixtures.dataRequests[0].id;
    await fill(host, `#dr-${id}-status`, "WORKING");
    await press(host, "Save the step");
    must(text(host).includes("DR-0004 is now in progress."), "does not say it moved on");
    await fill(host, `#dr-${id}-status`, "DONE");
    must(text(host).includes("Done closes the request. A closed request does not reopen."), "does not warn that closing is final");
    await fill(host, `#dr-${id}-note`, "Deleted by an engineer and checked");
    await press(host, "Save the step");
    must(text(host).includes("DR-0004 is now done. It is closed, so it has left the open list."), "does not say it is closed");
    must(!buttonsNamed(host, "Save the step").length, "a closed request can still be moved");
    must(!alerts(host).length, "shows an error: " + alerts(host)[0]);
  }],
  ["support: a Viewer reads every session and is told who may use one", {role: "VIEWER"}, "audit", async host => {
    must(text(host).includes("Opening a support session needs the Ops or Engineer role."), "no role line");
    must(text(host).includes("Checking the owner's patients before the export"), "the sessions are not listed");
    await press(host, "Open", 1);
    must(text(host).includes("Only ops@fleet.test, who opened it, can look up records in it or close it."), "does not say whose session it is");
    must(!buttonsNamed(host, "Look up").length && !buttonsNamed(host, "Close the session").length, "a Viewer is offered a lookup or a close");
  }],
  ["support: an Engineer opens a session, looks up a client and closes it", {}, "audit", async (host, api) => {
    must(text(host).includes("At most 60 minutes: the support.maxSessionMinutes setting on Configuration."), "does not say the longest session");
    must([...host.querySelectorAll("#ss-open-minutes option")].map(o => o.value).join(",") === "15,30,60", "offers lengths past the setting");
    await fill(host, "#ss-open-org", FIXTURE_ORG.id);
    await fill(host, "#ss-open-minutes", "30");
    await fill(host, "#ss-open-reason", "The owner says a reminder never went out");
    await press(host, "Open for 30 minutes");
    const sent = mutationsSent(api).find(c => /openSupportSession/.test(c.query));
    must(sent && sent.variables.minutes === 30 && sent.variables.organizationId === FIXTURE_ORG.id, "did not send the session");
    must(text(host).includes("Open into Lakeside Veterinary Group until"), "does not say it is open");
    await press(host, "Open", 0);
    const id = api.fixtures.supportSessions[0].id;
    await fill(host, `#lk-${id}-id`, "not-an-id");
    must(text(host).includes("A record id looks like") && buttonsNamed(host, "Look up")[0].disabled, "a malformed id can be looked up");
    await fill(host, `#lk-${id}-id`, "0c7e5a1b-2d3f-4a5b-8c6d-7e8f9a0b1c2d");
    await press(host, "Look up");
    must(text(host).includes("Anita Menon") && text(host).includes("…4821") && text(host).includes("phone, preferred_channel"), "the record and its changes are not shown");
    must(api.fixtures.supportSessions[0].lookupCount === 1, "the lookup was not made");
    await fill(host, `#lk-${id}-id`, "11111111-2222-4333-8444-555555555555");
    await press(host, "Look up");
    must(text(host).includes("No client with id 11111111-2222-4333-8444-555555555555 in this organization."), "a missing record is not said");
    await press(host, "Close the session");
    must(api.fixtures.supportSessions[0].closedAt && text(host).includes("Closed. Nothing more can be looked up in it."), "the session was not closed");
    must(!alerts(host).length, "shows an error: " + alerts(host)[0]);
  }],
  ["support: opening with an old sign-in reads sign in again", {reauth: true}, "audit", async host => {
    await fill(host, "#ss-open-org", FIXTURE_ORG.id);
    await fill(host, "#ss-open-reason", "The owner says a reminder never went out");
    await press(host, "Open for 15 minutes");
    must(alerts(host).some(a => a.includes("Sign in again to do this")), "does not ask to sign in again");
  }],
  ["support: the list filters by organization through the API", {}, "audit", async (host, api) => {
    await fill(host, "#ss-org", "8b3f4e5d-6c7b-4081-ac9d-1e2f3a4b5c6d");
    must(api.calls.some(c => /supportSessions/.test(c.query) && c.variables.organizationId === "8b3f4e5d-6c7b-4081-ac9d-1e2f3a4b5c6d"), "did not ask for one organization");
    must(text(host).includes("Sync failures on the reception PC") && !text(host).includes("A receptionist cannot see a client's patients"), "shows another organization's sessions");
  }],
  ["organization flags: what each flag gives this organization and why; an Engineer overrides one", {}, `org-${FIXTURE_ORG.slug}-flags`, async (host, api) => {
    must(text(host).includes("Ring 0 is in the flag's rollout."), "does not say a ring turned a flag on");
    must(text(host).includes("An override for this organization."), "does not say an override decided a flag");
    must(!text(host).includes("legacy_rx_sheet"), "an archived flag is listed");
    await press(host, "Override…", 1);
    await fill(host, "#of-visit_v2_flow-value", "off");
    await fill(host, "#of-visit_v2_flow-reason", "The owner wants the old visit flow until March");
    await press(host, "Save the override");
    const sent = mutationsSent(api).find(c => /setFlagOverride/.test(c.query));
    must(sent && sent.variables.key === "visit_v2_flow" && sent.variables.enabled === false && sent.variables.organizationId === FIXTURE_ORG.id, "did not send the override");
    must(text(host).includes("The owner wants the old visit flow until March"), "the override is not shown");
    must(!alerts(host).length, "shows an error: " + alerts(host)[0]);
  }],
  ["organization configuration: Ops reads; an Engineer gives the organization its own value", {role: "OPS"}, `org-${FIXTURE_ORG.slug}-config`, async host => {
    must(text(host).includes("Giving this organization its own value needs the Engineer role."), "no role line");
    must(text(host).includes("This organization's own value"), "does not say where a value comes from");
    must(!buttonsNamed(host, "Give it its own value…").length, "Ops is offered a change");
  }],
  ["organization configuration: an Engineer sets and removes its own value", {}, `org-${FIXTURE_ORG.slug}-config`, async (host, api) => {
    must(text(host).includes("The same for every organization: it is changed on Configuration."), "a setting with no per-organization value is not marked");
    await press(host, "Give it its own value…");
    await fill(host, '[id="os-sync.behindAfterMinutes-value"]', "30");
    await fill(host, '[id="os-sync.behindAfterMinutes-reason"]', "A busy hospital wants to know sooner");
    await press(host, "Save its value");
    must(api.fixtures.settings[2].overrides.some(o => o.organizationId === FIXTURE_ORG.id && o.value === 30), "the value was not saved");
    must(text(host).includes("30 minutes here."), "does not say the new value");
    await press(host, "Remove…", 1);
    await fill(host, '[id="os-sync.behindAfterMinutes-rm-reason"]', "Back to the fleet value now");
    await press(host, "Remove its value");
    must(!api.fixtures.settings[2].overrides.length, "the value was not removed");
  }],
  ["subscriptions: a Viewer reads every organization's standing and changes nothing", {role: "VIEWER"}, "subscriptions", async host => {
    must(text(host).includes("Setting up, changing and cancelling a subscription need the Ops or Engineer role."), "no role line");
    must(text(host).includes("The price itself is not decided, so Fleet fills in none"), "does not say the price is not decided");
    must(text(host).includes("Trial") && text(host).includes("Restricted"), "the trial and the restriction are not shown");
    await press(host, "Open");
    must(text(host).includes("Agreed on a call with the owner in March"), "the subscription's notes are not shown");
    must(!buttonsNamed(host, "Change…").length && !buttonsNamed(host, "Cancel…").length, "a Viewer is offered a change");
  }],
  ["subscriptions: Ops sets up a subscription with a trial, in paise, and cancels it", {role: "OPS"}, "subscriptions", async (host, api) => {
    api.fixtures.subscriptions.splice(api.fixtures.subscriptions.findIndex(x => x.organizationId === FIXTURE_ORG.id), 1);
    await press(host, "Refresh");
    await press(host, "Open");
    await press(host, "Set up a subscription…");
    must(text(host).includes("The price per clinic is not decided yet, so Fleet suggests none."), "the form does not say the price is not decided");
    must(host.querySelector(`#sub-${FIXTURE_ORG.id}-price`).value === "", "a price is filled in for a new subscription");
    must(buttonsNamed(host, "Save the subscription")[0].disabled, "an empty subscription can be saved");
    await fill(host, `#sub-${FIXTURE_ORG.id}-price`, "1,600");
    await fill(host, `#sub-${FIXTURE_ORG.id}-starts`, "2027-01-01");
    await fill(host, `#sub-${FIXTURE_ORG.id}-trial`, "2026-12-01");
    must(text(host).includes("The trial cannot end before the subscription starts.") && buttonsNamed(host, "Save the subscription")[0].disabled, "a trial ending before the start is not refused");
    await fill(host, `#sub-${FIXTURE_ORG.id}-trial`, "2027-01-31");
    await press(host, "Save the subscription");
    const sent = mutationsSent(api).find(c => /setSubscription/.test(c.query));
    must(sent && sent.variables.input.pricePerClinicPaise === 160000 && sent.variables.input.trialEndsOn === "2027-01-31", "did not send the subscription in paise");
    must(text(host).includes("Saved: ₹1,600.00 per clinic, ₹4,800.00 a month before tax today."), "does not say what was saved");
    await press(host, "Cancel…");
    await fill(host, `#sub-${FIXTURE_ORG.id}-cancel-reason`, "The owner moved to another product");
    await press(host, "Cancel the subscription");
    must(api.fixtures.subscriptions.find(x => x.organizationId === FIXTURE_ORG.id).status === "CANCELLED", "the subscription was not cancelled");
    must(text(host).includes("Cancelled. It no longer counts toward the monthly amount."), "does not say it was cancelled");
    must(!alerts(host).length, "shows an error: " + alerts(host)[0]);
  }],
  ["billing: a Viewer reads every invoice and what an overdue one does, and changes nothing", {role: "VIEWER"}, "billing", async host => {
    must(text(host).includes("Recording an invoice, marking it paid, voiding it and moving its due date need the Ops or Engineer role."), "no role line");
    must(text(host).includes("1 organization is restricted for an unpaid invoice") && text(host).includes("Peepal Tree Pet Clinic, since"), "the restriction is not called out");
    must(text(host).includes("12 days overdue. Unless it is paid, voided or its due date moves, the organization is restricted from"), "an overdue invoice does not say when it restricts");
    must(text(host).includes("75 days overdue. Restricted since"), "an invoice past day 30 does not say it restricts");
    await press(host, "Open");
    must(text(host).includes("Recorded by ops@fleet.test"), "the invoice's details are not shown");
    must(!buttonsNamed(host, "Mark paid…").length && !buttonsNamed(host, "Record the invoice").length, "a Viewer is offered a change");
  }],
  ["billing: Ops records an invoice once, moves its due date and marks it paid; moving an overdue one lifts the restriction", {role: "OPS"}, "billing", async (host, api) => {
    must(buttonsNamed(host, "Record the invoice")[0].disabled, "an empty invoice can be recorded");
    await fill(host, "#inv-new-org", FIXTURE_ORG.id);
    await fill(host, "#inv-new-number", "UI-TEST-0001");
    await fill(host, "#inv-new-from", "2026-12-01");
    await fill(host, "#inv-new-to", "2026-12-31");
    await fill(host, "#inv-new-clinics", "3");
    await fill(host, "#inv-new-amount", "4,500");
    await fill(host, "#inv-new-tax", "810");
    must(text(host).includes("Total ₹5,310.00."), "the total is not shown");
    await fill(host, "#inv-new-issued", "2026-12-17");
    await fill(host, "#inv-new-due", "2026-12-10");
    must(text(host).includes("The due date cannot be before the invoice was issued.") && buttonsNamed(host, "Record the invoice")[0].disabled, "a due date before the issue date is not refused");
    await fill(host, "#inv-new-due", "2099-01-15");
    await press(host, "Record the invoice");
    const sent = mutationsSent(api).find(c => /recordInvoice/.test(c.query));
    must(sent && sent.variables.input.amountPaise === 450000 && sent.variables.input.taxPaise === 81000 && sent.variables.input.clinicCount === 3, "did not send the amounts in paise");
    must(text(host).includes("UI-TEST-0001 recorded for Lakeside Veterinary Group, due 15 Jan 2099."), "does not say it was recorded");
    await press(host, "Record the invoice");
    must(alerts(host).some(a => a.includes("An invoice with that number is already recorded.")), "a second invoice with the same number is not refused");
    await fill(host, "#inv-new-number", "UI-TEST-0002");
    must(!alerts(host).length, "the refusal stays after the number changed");
    const id = api.fixtures.invoices[0].id;
    await press(host, "Open");
    await press(host, "Move the due date…");
    await fill(host, `#inv-${id}-due-on`, "2099-02-15");
    await fill(host, `#inv-${id}-due-reason`, "The owner asked for a month more");
    await press(host, "Move the due date");
    must(api.fixtures.invoices[0].dueOn === "2099-02-15" && text(host).includes("UI-TEST-0001 is now due 15 Feb 2099."), "the due date did not move");
    await press(host, "Mark paid…");
    await fill(host, `#inv-${id}-paid-ref`, "UTR 5521 0099");
    await press(host, "Mark paid");
    must(api.fixtures.invoices[0].status === "PAID" && text(host).includes("UI-TEST-0001 is marked paid on"), "the invoice was not marked paid");
    must(!buttonsNamed(host, "Mark paid…").length, "a paid invoice can still change");
    await press(host, "Close");
    const late = api.fixtures.invoices.find(i => i.number === "VX/26-27/0007");
    await press(host, "Open", api.fixtures.invoices.indexOf(late));
    await press(host, "Move the due date…");
    await fill(host, `#inv-${late.id}-due-on`, "2099-03-01");
    await fill(host, `#inv-${late.id}-due-reason`, "Payment plan agreed with the owner");
    await press(host, "Move the due date");
    must(!text(host).includes("restricted for an unpaid invoice"), "moving the due date did not lift the restriction");
    must(!alerts(host).length, "shows an error: " + alerts(host)[0]);
  }],
  ["billing: the filters go to the API", {}, "billing", async (host, api) => {
    await fill(host, "#inv-f-status", "VOID");
    must(api.calls.some(c => /invoices\(/.test(c.query) && c.variables.status === "VOID"), "did not ask for void invoices");
    must(text(host).includes("VX/26-27/0019") && !text(host).includes("VX/26-27/0042"), "shows invoices outside the filter");
    await fill(host, "#inv-f-org", "7a2e3d4c-5b6a-4f70-9b8c-0d1e2f3a4b5c");
    must(text(host).includes("No invoice matches these filters."), "does not say nothing matches");
  }],
  ["usage: any role reads the counts; one organization is counted again on request, and nothing is limited", {role: "VIEWER"}, "usage", async (host, api) => {
    must(text(host).includes("Quotas and plan limits are future scope"), "does not say quotas are future scope");
    must(text(host).includes("Nothing sends SMS or WhatsApp yet"), "does not say why SMS and WhatsApp are zero");
    must(text(host).includes("412"), "the emails sent are not shown");
    await fill(host, "#usage-org", "8b3f4e5d-6c7b-4081-ac9d-1e2f3a4b5c6d");
    must(api.calls.some(c => /usage\(organizationId/.test(c.query) && c.variables.organizationId === "8b3f4e5d-6c7b-4081-ac9d-1e2f3a4b5c6d"), "did not count the chosen organization");
    const before = api.calls.length;
    await press(host, "Count again");
    must(api.calls.length > before, "Count again did not ask the API");
    must(!mutationsSent(api).length && !alerts(host).length, "usage changed something or shows an error");
  }],
  ["organization subscription: a Viewer reads its standing and invoices and changes nothing", {role: "VIEWER"}, "org-peepaltree-subscription", async host => {
    must(text(host).includes("Changing the subscription and recording or changing an invoice need the Ops or Engineer role."), "no role line");
    must(text(host).includes("for an unpaid invoice: no new staff invites, no new clinics, no SMS."), "the restriction is not explained");
    must(text(host).includes("The clinic app is read only once each device has sent the changes it queued."), "suspension is not explained");
    must(!buttonsNamed(host, "Change…").length && !buttonsNamed(host, "Record the invoice").length, "a Viewer is offered a change");
  }],
  ["organization subscription: Ops changes the price and records an invoice for this organization", {role: "OPS"}, `org-${FIXTURE_ORG.slug}-subscription`, async (host, api) => {
    await press(host, "Change…");
    must(host.querySelector("#org-sub-price").value === "1500.00", "the change does not start from the price it has");
    await fill(host, "#org-sub-price", "1750");
    await press(host, "Save the subscription");
    must(api.fixtures.subscriptions[0].pricePerClinicPaise === 175000 && text(host).includes("Saved: ₹1,750.00 per clinic, ₹5,250.00 a month before tax today."), "the price did not change");
    must(!host.querySelector("#org-inv-org"), "the organization can be chosen on its own tab");
    must(text(host).includes("3 clinics are active today."), "the form does not say how many clinics are active");
    await fill(host, "#org-inv-number", "UI-TEST-0200");
    await fill(host, "#org-inv-from", "2026-12-01");
    await fill(host, "#org-inv-to", "2026-12-31");
    await fill(host, "#org-inv-clinics", "3");
    await fill(host, "#org-inv-amount", "5250");
    await fill(host, "#org-inv-tax", "945");
    await fill(host, "#org-inv-issued", "2026-12-17");
    await fill(host, "#org-inv-due", "2099-01-01");
    await press(host, "Record the invoice");
    const sent = mutationsSent(api).find(c => /recordInvoice/.test(c.query));
    must(sent && sent.variables.input.organizationId === FIXTURE_ORG.id, "did not record the invoice for this organization");
    must(text(host).includes("UI-TEST-0200") && text(host).includes("UI-TEST-0200 recorded for Lakeside Veterinary Group"), "the new invoice is not listed");
    must(!alerts(host).length, "shows an error: " + alerts(host)[0]);
  }],
  ["organization usage: counted for this organization, with nothing limited", {}, `org-${FIXTURE_ORG.slug}-usage`, async (host, api) => {
    must(text(host).includes("412") && text(host).includes("Quotas and plan limits are future scope"), "the counts or the note are missing");
    const before = api.calls.length;
    await press(host, "Count again");
    must(api.calls.length > before && api.calls.at(-1).variables.organizationId === FIXTURE_ORG.id, "did not count again");
  }],
];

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
    await run("api " + name, <App initialRoute={name}/>, isWired(name) ? shows(SHOWS[name] || orgTabShows(name), SAMPLE_ONLY[name]) : (host, when) => {
      if (!text(host).includes("not connected to the admin API yet") && !text(host).includes("Deferred screen")) throw new Error(`is not marked as sample data ${when}`);
    });
    if (!isWired(name) && api.calls.length !== calls) { failures++; origError("FAIL", name, "an unwired page called the API"); }
  }
  if (!api.calls.every(c => c.headers["x-local-fleet-sub"] === LOCAL_CONFIG.auth.localSub)) { failures++; origError("FAIL: a request went out without the local sign-in header"); }
  if (!api.calls.some(c => /savePreferences/.test(c.query))) { failures++; origError("FAIL: clicking a preference did not call savePreferences"); }

  console.log("\n— api mode, empty: no organizations, no jobs, no release feed, queues not readable —");
  api = await startApi({empty: true});
  const EMPTY_SHOWS = {
    "overview": "The queues could not be read, so the number of dead-letter messages is unknown.",
    "organizations": "There are no organizations yet", "provisioning": "No operation has been queued yet.", "releases": "No organization has a built schema yet.", "backups": "No organization holds data yet.", "approvals": "Nobody has asked for a deletion or a restore yet.", "app-releases": "The release bucket is not readable", "reference-data": "There are no organizations yet",
    "sync": "The local API has no queues to read.", "jobs": "The admin API reports no scheduled jobs.", "security-events": "There are no organizations yet",
    "audit": "Nobody is on the team yet", "console-settings": "Nobody is on the team yet",
    "flags": "There are no flags yet.", "configuration": "None. Every organization uses the fleet value.",
    "announcements": "Nobody has written an announcement yet.", "data-requests": "Nobody has logged a data request yet.",
    "subscriptions": "There are no organizations yet.", "billing": "No invoice has been recorded yet.",
    "usage": "No organization has a built schema yet, so there is nothing to count.",
  };
  for (const name of WIRED) await run("empty " + name, <App initialRoute={name}/>, shows(EMPTY_SHOWS[name], SAMPLE_ONLY[name]));
  await run("empty app-releases versions", <App initialRoute="app-releases"/>, loaded("No device has reported a version yet."));

  console.log("\n— api mode, failing: the API answers with an error, then is unreachable —");
  api = await startApi({});
  api.options.fail = "graphql";
  for (const name of WIRED_ROUTES) await run("error " + name, <App initialRoute={name}/>, failed("The fixture API was told to fail"));
  api.options.fail = "network";
  for (const name of WIRED_ROUTES) await run("offline " + name, <App initialRoute={name}/>, failed("Fleet could not reach the admin API"));

  console.log("\n— api mode, partly failing: one query fails, the rest of the page stays —");
  api = await startApi({});
  const PARTIAL = [
    ["sync", ["syncSummary"], "Reception PC"], ["sync", ["devices"], "Changes a device gave up on"], ["sync", ["syncFailures"], "Reception PC"], ["sync", ["queues"], "Reception PC"],
    ["sync", ["organization"], "Reception PC"],
    [`org-${FIXTURE_ORG.slug}-sync`, ["syncSummary"], "Reception PC"], [`org-${FIXTURE_ORG.slug}-sync`, ["devices"], "ROW_VERSION_STALE"], [`org-${FIXTURE_ORG.slug}-sync`, ["syncFailures"], "Reception PC"],
    ["jobs", ["jobRuns"], "reminder-due-scan"],
    ["security-events", ["securitySummary"], "Role changed from MANAGER to CLINIC_ADMIN."], ["security-events", ["securityEvents"], "Events in 24 hours"],
    ["provisioning", ["provisioning"], "Build schema"], ["provisioning", ["operations"], "Required"],
    ["releases", ["operations"], "Schema versions"], ["backups", ["backups"], "Peepal Tree Pet Clinic"],
    ["approvals", ["approvals"], "Ask to delete an organization"], ["approvals", ["organizations"], "Old Mill Vets"],
    ["app-releases", ["overview"], "5.2.1"], ["app-releases", ["appReleases"], "The fixture API was told to fail appReleases"],
    ["sync", ["settings"], "Reception PC"], [`org-${FIXTURE_ORG.slug}-sync`, ["settings"], "ROW_VERSION_STALE"], ["overview", ["settings"], "Lakeside Veterinary Group"],
    ["configuration", ["fleetSwitches"], "Clinics open six days a week"], ["configuration", ["settings"], "Outbound reminders"],
    ["announcements", ["organizations"], "Maintenance on Saturday night"], ["data-requests", ["organizations"], "DR-0003"],
    ["audit", ["supportSessions"], "Clinic audit log"], [`org-${FIXTURE_ORG.slug}-audit`, ["supportSessions"], "Audit log"],
    [`org-${FIXTURE_ORG.slug}-flags`, ["featureFlags"], "Lakeside Veterinary Group"], [`org-${FIXTURE_ORG.slug}-config`, ["settings"], "Lakeside Veterinary Group"],
    [`org-${FIXTURE_ORG.slug}-subscription`, ["invoices"], "Agreed on a call with the owner in March"], [`org-${FIXTURE_ORG.slug}-subscription`, ["billing"], "VX/26-27/0042"],
    ["billing", ["invoices"], "Open invoices"], ["billing", ["billing"], "VX/26-27/0042"], ["usage", ["usage"], "2.5 GB"],
  ];
  for (const [name, failOnly, kept] of PARTIAL) {
    api.options.failOnly = failOnly;
    await run(`partial ${name} without ${failOnly.join(", ")}`, <App initialRoute={name}/>, partly(`The fixture API was told to fail ${failOnly[0]}`, kept, !name.startsWith("org-")));
  }
  api.options.failOnly = null;

  console.log("\n— api mode: a failed Load more keeps the rows already shown —");
  for (const [name, field, kept] of [["releases", "operations", "Peepal Tree Pet Clinic"], ["sync", "devices", "Reception PC"], ["jobs", "jobRuns", "jr-first"], ["security-events", "securityEvents", "Role changed from MANAGER to CLINIC_ADMIN."], [`org-${FIXTURE_ORG.slug}-sync`, "syncFailures", "ROW_VERSION_STALE"]]) {
    if (!(await loadMoreFails(api, name, field, kept === "jr-first" ? "QueryCanceled" : kept))) failures++;
  }

  console.log("\n— api mode: changes, filled in and sent —");
  for (const [label, options, route, steps] of CHANGES) if (!(await scenario(label, options, route, steps))) failures++;

  console.log("\n— before the app: sign-in, no access, unreachable, bad config —");
  const gate = async (label, options, needle, onArrival) => {
    // No address in the bar, as on a first visit.
    window.location.hash = "";
    const fx = createFixtureApi(SDL, options);
    await React.act(async () => { await startSession(browserEnv(fx.fetch)); });
    await run(label, <Root/>, (host, when) => {
      if (!text(host).includes(needle)) throw new Error(`does not show "${needle}" ${when}`);
      if (onArrival && when === "after loading" && !text(host).includes(onArrival)) throw new Error(`does not show "${onArrival}" ${when}`);
    });
  };
  const COGNITO = {...LOCAL_CONFIG, stage: "prod", auth: {mode: "cognito", domain: "https://fleet.auth.fixture.test", clientId: "client-1", redirectUri: "https://fleet.fixture.test/"}};
  await gate("gate no config.json", {config: null}, "Sample data");
  await gate("gate forbidden", {meError: "FORBIDDEN"}, "You do not have access to Fleet");
  await gate("gate unauthenticated", {meError: "UNAUTHENTICATED"}, "You do not have access to Fleet");
  await gate("gate unreachable", {fail: "network"}, "Fleet could not reach the admin API");
  await gate("gate bad config", {config: {stage: "prod", apiUrl: "https://api.fixture.test/graphql", auth: {mode: "local"}}}, "Fleet is not set up correctly");
  await gate("gate signed out", {config: COGNITO}, "Sign in to Fleet");
  if (!visited.some(u => u.startsWith("https://fleet.auth.fixture.test/oauth2/authorize?") && u.includes("code_challenge_method=S256"))) { failures++; origError("FAIL: the Sign in button did not go to the hosted sign-in with PKCE"); }
  // With no address, api mode opens on Fleet overview, read from the admin API. Its filters can hide a row, so the
  // organization's name is only expected on arrival.
  await gate("gate ready", {}, "Every organization, as the admin API last counted it", "Lakeside Veterinary Group");

  return failures;
}

main().then(failures => process.exit(failures ? 1 : 0), e => { origError("FAIL: the crawl itself broke:", e); process.exit(1); });
