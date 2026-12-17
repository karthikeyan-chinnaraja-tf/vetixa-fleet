// fixtureApi.js — a stand-in for the Fleet admin API, behind the fetch interface. It checks every request
// against the SDL, so a query the real API would refuse fails here too.
//   createFixtureApi(sdlText, options) -> {fetch, calls, fixtures}
//   options.fail        "graphql" answers every data query with an INTERNAL error; "network" rejects the request
//   options.failOnly    a list of query names that answer with an INTERNAL error while the others still work
//   options.meError     a code (UNAUTHENTICATED, FORBIDDEN) the me query answers with
//   options.empty       no organizations, nobody on the team, no jobs, release feed and queues unavailable
//   options.config      what config.json answers; null means there is no config.json
//   options.role        the signed-in person's Fleet role (ENGINEER by default); mutations refuse a lower role as the API does
//   options.reauth      the session is older than 15 minutes: fresh-sign-in mutations answer FORBIDDEN, REAUTH_REQUIRED
// Statuses that depend on the time (announcements, support sessions, overdue requests, overdue invoices and the restriction)
// are worked out from the clock, as the API does.
import {parseSchema, execute} from "./miniGraphql.js";
import {makeFixtures, summaryFor, FIXTURE_ORG} from "../fixtures/fleetFixtures.js";

const FIXTURE_ORG_ID = FIXTURE_ORG.id;

export const LOCAL_CONFIG = {
  stage: "dev",
  apiUrl: "http://fixture.test/graphql",
  auth: {mode: "local", localSub: "local-fleet-engineer-sub"},
  environments: [{stage: "dev", label: "Dev", url: ""}, {stage: "qa", label: "Stage", url: "https://fleet-stage.fixture.test/"}, {stage: "prod", label: "Production", url: "https://fleet.fixture.test/"}],
};

const refuse = (code, message, details) => { const e = new Error(message); e.code = code; e.details = details || null; return e; };

// The admin API's role for each mutation, and the ones that need a sign-in from the last 15 minutes (fleet.handlers.ts).
const MUTATION_ROLE = {
  savePreferences: "VIEWER", provisionOrganization: "OPS", retryProvisioning: "OPS", inviteOrganizationOwner: "OPS", markOrganizationLive: "OPS",
  setOrganizationRing: "ENGINEER", suspendOrganization: "OPS", resumeOrganization: "OPS", runMigrations: "ENGINEER", requestApproval: "ENGINEER", decideApproval: "ENGINEER",
  createFeatureFlag: "ENGINEER", updateFeatureFlag: "ENGINEER", archiveFeatureFlag: "ENGINEER", setFlagOverride: "ENGINEER",
  setFleetSwitch: "ENGINEER", setSetting: "ENGINEER", setSettingOverride: "ENGINEER",
  createAnnouncement: "OPS", updateAnnouncement: "OPS", publishAnnouncement: "OPS", withdrawAnnouncement: "OPS",
  openSupportSession: "OPS", closeSupportSession: "OPS", supportLookup: "OPS", createDataRequest: "OPS", updateDataRequest: "OPS",
  setSubscription: "OPS", cancelSubscription: "OPS", recordInvoice: "OPS", markInvoicePaid: "OPS", voidInvoice: "OPS", changeInvoiceDueDate: "OPS",
};
const FRESH = ["suspendOrganization", "resumeOrganization", "runMigrations", "requestApproval", "decideApproval", "setFleetSwitch", "openSupportSession"];
const STAFF_ROLES = ["PLATFORM_ADMIN", "CLINIC_ADMIN", "MANAGER", "VET", "TECHNICIAN", "GROOMER", "RECEPTIONIST", "FINANCE", "INVENTORY", "SUPPORT"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NOW_ISO = () => new Date().toISOString();
const lengthOf = (text, min, max, message, field) => {
  const t = String(text == null ? "" : text).trim();
  if (t.length < min || t.length > max) throw refuse("VALIDATION_FAILED", message, {field});
  return t;
};
const RANK = {VIEWER: 1, OPS: 2, ENGINEER: 3};
const reasonOf = reason => {
  const r = String(reason || "").trim();
  if (r.length < 10) throw refuse("VALIDATION_FAILED", "Give a reason of at least 10 characters.", {field: "reason"});
  return r;
};
const inRange = (iso, from, to) => (!from || Date.parse(iso) >= Date.parse(from)) && (!to || Date.parse(iso) <= Date.parse(to));

function paged(rows, page) {
  const limit = Math.min(200, Math.max(1, (page && page.limit) || 50));
  const start = page && page.cursor ? Number(page.cursor) : 0;
  if (!Number.isInteger(start) || start < 0) throw refuse("VALIDATION_FAILED", "Unknown cursor");
  const end = start + limit;
  return {items: rows.slice(start, end), nextCursor: end < rows.length ? String(end) : null};
}

function resolversFor(fx, options) {
  const org = id => {
    const found = fx.organizations.find(o => o.id === id);
    if (!found) throw refuse("NOT_FOUND", "No such organization");
    return found;
  };
  const guard = fn => args => {
    if (options.fail === "graphql") throw refuse("INTERNAL", "The fixture API was told to fail");
    return fn(args);
  };
  const me = () => {
    if (options.meError) throw refuse(options.meError, options.meError === "FORBIDDEN" ? "This account is disabled" : "No Fleet account for this sign-in");
    return fx.me;
  };
  const failing = (name, fn) => args => {
    if (options.failOnly && options.failOnly.includes(name)) throw refuse("INTERNAL", `The fixture API was told to fail ${name}`);
    return fn(args);
  };
  const each = map => Object.fromEntries(Object.entries(map).map(([name, fn]) => [name, failing(name, fn)]));
  // The role is checked before the session's age, as the API does.
  const allowed = (name, fn) => args => {
    if ((RANK[fx.me.role] || 0) < RANK[MUTATION_ROLE[name]]) throw refuse("FORBIDDEN", "Your Fleet role does not allow this.", {requiredRole: MUTATION_ROLE[name]});
    if (options.reauth && FRESH.includes(name)) throw refuse("FORBIDDEN", "Sign in again to do this.", {reason: "REAUTH_REQUIRED"});
    return fn(args);
  };
  const newest = (orgId, kind) => fx.operations.find(o => o.organizationId === orgId && o.kind === kind) || null;
  const provisioningOf = id => {
    const o = org(id);
    const p = fx.provisioning[id] || {gates: []};
    const build = newest(id, "PROVISION");
    return {
      organization: o, operation: build, filesTotal: fx.filesTotal, gates: p.gates,
      canGoLive: o.status === "PROVISIONING" && p.gates.every(g => !g.required || g.passed),
    };
  };
  const approvalView = a => ({...a, canDecide: a.status === "PENDING" && fx.me.role === "ENGINEER" && a.requestedByEmail !== fx.me.email});
  let serial = 0;
  const queue = (kind, o, more = {}) => {
    const item = {id: `op-new-${++serial}`, kind, status: "QUEUED", organizationId: o.id, organizationName: o.name, ring: o.ring, step: null, filesApplied: 0, errorMessage: null,
      requestedByEmail: fx.me.email, requestedAt: "2026-12-10T10:00:00.000Z", startedAt: null, finishedAt: null, ...more};
    fx.operations.unshift(item);
    return item;
  };
  const mutations = {
    provisionOrganization: ({input}) => {
      if (!/^[a-z][a-z0-9]{2,29}$/.test(input.code)) throw refuse("VALIDATION_FAILED", "Use 3 to 30 lower-case letters and digits, starting with a letter.", {field: "input.code"});
      if (fx.organizations.some(o => o.code === input.code)) throw refuse("CONFLICT", "An organization already uses that code.", {field: "code"});
      const id = `0000000${fx.organizations.length}-0000-4000-8000-00000000000${fx.organizations.length}`;
      const created = {id, code: input.code, name: input.name.trim(), schemaName: `org_${input.code}`, status: "PROVISIONING", createdAt: "2026-12-10T10:00:00.000Z",
        clinicGroupCount: 0, clinicCount: 0, activeClinicCount: 0, staffCount: 0, clientCount: 0, patientCount: 0, lastActivityAt: null,
        ring: input.ring == null ? 2 : input.ring, ownerEmail: input.ownerEmail.trim().toLowerCase(), schemaReady: false, liveAt: null, suspendedAt: null, suspendedReason: null};
      fx.organizations.push(created);
      fx.provisioning[id] = {gates: Object.values(fx.provisioning)[0].gates.map(g => ({...g, passed: false, detail: g.id === "owner-invited" ? created.ownerEmail : g.detail}))};
      queue("PROVISION", created);
      return provisioningOf(id);
    },
    retryProvisioning: ({organizationId}) => {
      const o = org(organizationId);
      if (o.schemaReady) throw refuse("CONFLICT", "That organization is already built.");
      const build = newest(organizationId, "PROVISION");
      if (build && (build.status === "QUEUED" || build.status === "RUNNING")) throw refuse("CONFLICT", "A build of this organization is already queued or running.");
      queue("PROVISION", o);
      return provisioningOf(organizationId);
    },
    inviteOrganizationOwner: ({organizationId}) => {
      const o = org(organizationId);
      if (!o.schemaReady) throw refuse("CONFLICT", "Its schema has not been built yet.");
      if (o.status !== "PROVISIONING") throw refuse("CONFLICT", "The owner of a live organization resets their own password from the sign-in page.");
      if (!o.ownerEmail) throw refuse("CONFLICT", "That organization has no owner email on record.");
      const gates = (fx.provisioning[organizationId] || {gates: []}).gates;
      for (const g of gates) if (g.id === "owner-invited") g.passed = true;
      return {organizationId, email: o.ownerEmail, temporaryPassword: "Fx7!tempPass-2026"};
    },
    markOrganizationLive: ({organizationId}) => {
      const p = provisioningOf(organizationId);
      if (p.organization.status !== "PROVISIONING") throw refuse("CONFLICT", "Only an organization that is being set up can go live.");
      if (!p.canGoLive) throw refuse("CONFLICT", `Not ready to go live: ${p.gates.filter(g => g.required && !g.passed).map(g => g.label).join("; ")}.`);
      Object.assign(p.organization, {status: "LIVE", liveAt: "2026-12-10T10:00:00.000Z"});
      return p.organization;
    },
    setOrganizationRing: ({organizationId, ring}) => {
      if (!Number.isInteger(ring) || ring < 0 || ring > 2) throw refuse("VALIDATION_FAILED", "ring must be 0, 1 or 2", {field: "ring"});
      const o = org(organizationId);
      o.ring = ring;
      return o;
    },
    suspendOrganization: ({organizationId, reason}) => {
      const r = reasonOf(reason);
      const o = org(organizationId);
      if (o.status !== "LIVE") throw refuse("CONFLICT", "Only a live organization can be suspended.");
      Object.assign(o, {status: "SUSPENDED", suspendedAt: "2026-12-10T10:00:00.000Z", suspendedReason: r});
      return o;
    },
    resumeOrganization: ({organizationId, reason}) => {
      reasonOf(reason);
      const o = org(organizationId);
      if (o.status !== "SUSPENDED") throw refuse("CONFLICT", "Only a suspended organization can be resumed.");
      Object.assign(o, {status: "LIVE", suspendedAt: null, suspendedReason: null});
      return o;
    },
    runMigrations: ({ring, reason}) => {
      reasonOf(reason);
      const r = fx.migrations.rings.find(x => x.ring === ring);
      if (!r) throw refuse("VALIDATION_FAILED", "ring must be 0, 1 or 2", {field: "ring"});
      if (r.blockedReason) throw refuse("CONFLICT", r.blockedReason);
      const behind = fx.migrations.organizations.filter(s => s.ring === ring && s.filesPending > 0 && !["QUEUED", "RUNNING"].includes((newest(s.organizationId, "MIGRATE") || {}).status));
      if (!behind.length) throw refuse("CONFLICT", `Nothing to do: every organization in ring ${ring} is up to date or already queued.`);
      return behind.map(s => queue("MIGRATE", org(s.organizationId)));
    },
    requestApproval: ({input}) => {
      const r = reasonOf(input.reason);
      const o = org(input.organizationId);
      if (o.status === "DELETED") throw refuse("CONFLICT", "That organization has already been deleted.");
      if (input.action === "RESTORE_ORGANIZATION") {
        if (!input.backupId) throw refuse("VALIDATION_FAILED", "Choose the backup to restore.", {field: "input.backupId"});
        const b = (fx.backups[o.id] || []).find(x => x.id === input.backupId);
        if (!b) throw refuse("NOT_FOUND", "That backup was not found for this organization.");
        if (b.status !== "SUCCEEDED") throw refuse("CONFLICT", "Only a finished backup can be restored.");
      }
      if (fx.approvals.some(a => a.status === "PENDING" && a.action === input.action && a.organizationId === o.id)) throw refuse("CONFLICT", "There is already an open request for this on that organization.");
      const created = {id: `ap-new-${++serial}`, action: input.action, status: "PENDING", organizationId: o.id, organizationName: o.name, backupId: input.backupId || null, reason: r,
        requestedByEmail: fx.me.email, requestedAt: "2026-12-10T10:00:00.000Z", decidedByEmail: null, decidedAt: null, decisionNote: null, executedAt: null, expiresAt: "2026-12-11T10:00:00.000Z"};
      fx.approvals.unshift(created);
      return approvalView(created);
    },
    decideApproval: ({id, approve, note}) => {
      const a = fx.approvals.find(x => x.id === id);
      if (!a) throw refuse("NOT_FOUND", "That request was not found.");
      if (a.requestedByEmail === fx.me.email) throw refuse("FORBIDDEN", "A request cannot be decided by the person who made it.", {reason: "SECOND_PERSON_REQUIRED"});
      if (a.status !== "PENDING") throw refuse("CONFLICT", "That request is no longer waiting for a decision.");
      const executes = approve && a.action === "DELETE_ORGANIZATION";
      Object.assign(a, {status: !approve ? "REJECTED" : executes ? "EXECUTED" : "APPROVED", decidedByEmail: fx.me.email, decidedAt: "2026-12-10T10:00:00.000Z", decisionNote: note || null, executedAt: executes ? "2026-12-10T10:00:00.000Z" : null});
      if (executes) { const o = fx.organizations.find(x => x.id === a.organizationId); if (o) o.status = "DELETED"; }
      return approvalView(a);
    },
  };
  // ---- Phase 4: flags, switches, settings, announcements, support sessions, data requests ----
  const counted = () => fx.organizations.filter(o => ["PROVISIONING", "LIVE", "SUSPENDED"].includes(o.status));
  const flagView = f => ({
    ...f,
    enabledCount: counted().filter(o => {
      const own = f.overrides.find(x => x.organizationId === o.id);
      if (own) return own.enabled;
      if (f.rolloutRing != null && o.ring <= f.rolloutRing) return true;
      return f.defaultEnabled;
    }).length,
    organizationCount: counted().length,
  });
  const flagOf = key => {
    const f = fx.featureFlags.find(x => x.key === key);
    if (!f) throw refuse("NOT_FOUND", "That flag was not found.");
    return f;
  };
  const settingOf = key => {
    const found = fx.settings.find(x => x.key === key);
    if (!found) throw refuse("NOT_FOUND", "That setting was not found.");
    return found;
  };
  const inLimits = (setting, value) => {
    if (!Number.isInteger(value) || value < setting.min || value > setting.max) throw refuse("VALIDATION_FAILED", `Choose a value from ${setting.min} to ${setting.max} ${setting.unit}.`, {field: "value"});
  };
  const phase = a => (a.stored === "DRAFT" ? "DRAFT" : a.stored === "WITHDRAWN" ? "WITHDRAWN" : Date.parse(a.startsAt) > Date.now() ? "SCHEDULED" : Date.parse(a.endsAt) <= Date.now() ? "ENDED" : "LIVE");
  const announcementView = a => ({...a, status: phase(a)});
  const announcementOf = id => {
    const a = fx.announcements.find(x => x.id === id);
    if (!a) throw refuse("NOT_FOUND", "That announcement was not found.");
    return a;
  };
  const announcementValues = input => {
    const ids = input.organizationIds || [];
    if (ids.some(id => !fx.organizations.some(o => o.id === id))) throw refuse("VALIDATION_FAILED", "An organization in the audience was not found.", {field: "input.organizationIds"});
    if ((input.roles || []).some(r => !STAFF_ROLES.includes(r))) throw refuse("VALIDATION_FAILED", "A role in the audience is not a staff role.", {field: "input.roles"});
    if (input.ring != null && (input.ring < 0 || input.ring > 2)) throw refuse("VALIDATION_FAILED", "ring must be 0, 1 or 2", {field: "input.ring"});
    if (input.startsAt && input.endsAt && !(Date.parse(input.endsAt) > Date.parse(input.startsAt))) throw refuse("VALIDATION_FAILED", "The end must be after the start.", {field: "input.endsAt"});
    return {
      kind: input.kind, title: lengthOf(input.title, 3, 150, "Give a title of 3 to 150 characters.", "input.title"), body: lengthOf(input.body, 3, 2000, "Write a message of 3 to 2000 characters.", "input.body"),
      organizationIds: [...ids], ring: input.ring == null ? null : input.ring, roles: [...(input.roles || [])], startsAt: input.startsAt || null, endsAt: input.endsAt || null,
    };
  };
  const sessionView = x => ({...x, active: !x.closedAt && Date.parse(x.expiresAt) > Date.now()});
  const ownSession = id => {
    const x = fx.supportSessions.find(y => y.id === id);
    if (!x) throw refuse("NOT_FOUND", "That support session was not found.");
    if (x.staffEmail !== fx.me.email) throw refuse("FORBIDDEN", "Only the person who opened a support session can use it.", {reason: "NOT_YOUR_SESSION"});
    return x;
  };
  const requestView = r => ({...r, overdue: !r.closedAt && Date.parse(r.dueAt) < Date.now()});
  const byNewest = key => (a, b) => (a[key] < b[key] ? 1 : a[key] > b[key] ? -1 : 0);
  const controls = {
    createFeatureFlag: ({input}) => {
      if (!/^[a-z][a-z0-9_]{2,79}$/.test(input.key)) throw refuse("VALIDATION_FAILED", "Use 3 to 80 lower-case letters, digits and underscores.", {field: "input.key"});
      const description = lengthOf(input.description, 5, 300, "Describe it in 5 to 300 characters.", "input.description");
      if (input.rolloutRing != null && (input.rolloutRing < 0 || input.rolloutRing > 2)) throw refuse("VALIDATION_FAILED", "ring must be 0, 1 or 2", {field: "input.rolloutRing"});
      if (fx.featureFlags.some(f => f.key === input.key)) throw refuse("CONFLICT", "A flag already uses that key.", {field: "input.key"});
      const created = {key: input.key, description, kind: input.kind, defaultEnabled: input.defaultEnabled, rolloutRing: input.rolloutRing == null ? null : input.rolloutRing, overrides: [],
        createdByEmail: fx.me.email, createdAt: NOW_ISO(), updatedAt: NOW_ISO(), archivedAt: null};
      fx.featureFlags.push(created);
      fx.featureFlags.sort((a, b) => (!!a.archivedAt - !!b.archivedAt) || a.key.localeCompare(b.key));
      return flagView(created);
    },
    updateFeatureFlag: ({key, change}) => {
      const f = flagOf(key);
      if (change.description == null && change.defaultEnabled == null && change.rolloutRing == null) throw refuse("VALIDATION_FAILED", "Change at least one thing.", {field: "change"});
      if (change.rolloutRing != null && (change.rolloutRing < -1 || change.rolloutRing > 2)) throw refuse("VALIDATION_FAILED", "rolloutRing must be -1, 0, 1 or 2", {field: "change.rolloutRing"});
      const description = change.description != null ? lengthOf(change.description, 5, 300, "Describe it in 5 to 300 characters.", "change.description") : null;
      if (f.archivedAt) throw refuse("CONFLICT", "An archived flag cannot be changed.");
      if (description != null) f.description = description;
      if (change.defaultEnabled != null) f.defaultEnabled = change.defaultEnabled;
      if (change.rolloutRing != null) f.rolloutRing = change.rolloutRing === -1 ? null : change.rolloutRing;
      f.updatedAt = NOW_ISO();
      return flagView(f);
    },
    archiveFeatureFlag: ({key}) => {
      const f = flagOf(key);
      if (f.archivedAt) throw refuse("CONFLICT", "That flag is already archived.");
      Object.assign(f, {archivedAt: NOW_ISO(), overrides: []});
      return flagView(f);
    },
    setFlagOverride: ({key, organizationId, enabled, reason}) => {
      const r = reasonOf(reason);
      const f = flagOf(key);
      if (f.archivedAt) throw refuse("CONFLICT", "An archived flag cannot change.");
      const o = org(organizationId);
      if (o.status === "DELETED") throw refuse("CONFLICT", "That organization has been deleted.");
      f.overrides = f.overrides.filter(x => x.organizationId !== o.id);
      if (enabled != null) f.overrides.push({organizationId: o.id, organizationName: o.name, enabled, reason: r, setByEmail: fx.me.email, setAt: NOW_ISO()});
      f.overrides.sort((a, b) => a.organizationName.localeCompare(b.organizationName));
      return flagView(f);
    },
    setFleetSwitch: ({key, enabled, reason, message}) => {
      const r = reasonOf(reason);
      const text = message == null ? null : lengthOf(message, 5, 300, "Write a message of 5 to 300 characters.", "message");
      if (key === "MAINTENANCE_BANNER" && enabled && !text) throw refuse("VALIDATION_FAILED", "Write the message the clinic app will show.", {field: "message"});
      const w = fx.fleetSwitches.find(x => x.key === key);
      Object.assign(w, {enabled, reason: r, message: key === "MAINTENANCE_BANNER" ? text : null, changedByEmail: fx.me.email, changedAt: NOW_ISO()});
      return w;
    },
    setSetting: ({key, value, reason}) => {
      const r = reasonOf(reason);
      const x = settingOf(key);
      inLimits(x, value);
      Object.assign(x, {value, reason: r, changedByEmail: fx.me.email, changedAt: NOW_ISO()});
      return x;
    },
    setSettingOverride: ({key, organizationId, value, reason}) => {
      const r = reasonOf(reason);
      const x = settingOf(key);
      if (value != null) inLimits(x, value);
      if (!x.overridable) throw refuse("CONFLICT", "That setting is the same for every organization.");
      const o = org(organizationId);
      x.overrides = x.overrides.filter(y => y.organizationId !== o.id);
      if (value != null) x.overrides.push({organizationId: o.id, organizationName: o.name, value, reason: r, changedByEmail: fx.me.email, changedAt: NOW_ISO()});
      x.overrides.sort((a, b) => a.organizationName.localeCompare(b.organizationName));
      return x;
    },
    createAnnouncement: ({input}) => {
      const created = {id: `an-new-${++serial}`, ...announcementValues(input), stored: "DRAFT", createdByEmail: fx.me.email, publishedByEmail: null, publishedAt: null, createdAt: NOW_ISO()};
      fx.announcements.unshift(created);
      return announcementView(created);
    },
    updateAnnouncement: ({id, input}) => {
      const a = announcementOf(id);
      const values = announcementValues(input);
      if (a.stored !== "DRAFT") throw refuse("CONFLICT", "Only a draft can be changed. Withdraw it and write a new one.");
      Object.assign(a, values);
      return announcementView(a);
    },
    publishAnnouncement: ({id}) => {
      const a = announcementOf(id);
      if (a.stored !== "DRAFT" || !a.startsAt || !a.endsAt || Date.parse(a.endsAt) <= Date.now()) throw refuse("CONFLICT", "Only a draft with a start and an end still ahead can be published.");
      Object.assign(a, {stored: "PUBLISHED", publishedByEmail: fx.me.email, publishedAt: NOW_ISO()});
      return announcementView(a);
    },
    withdrawAnnouncement: ({id}) => {
      const a = announcementOf(id);
      if (a.stored === "WITHDRAWN") throw refuse("CONFLICT", "That announcement is already withdrawn.");
      a.stored = "WITHDRAWN";
      return announcementView(a);
    },
    openSupportSession: ({organizationId, reason, minutes}) => {
      const r = reasonOf(reason);
      if (!Number.isInteger(minutes) || minutes < 1) throw refuse("VALIDATION_FAILED", "minutes must be a whole number of at least 1", {field: "minutes"});
      const o = org(organizationId);
      if (!o.schemaReady || o.status === "DELETED") throw refuse("CONFLICT", "That organization has no data to look at.");
      const longest = settingOf("support.maxSessionMinutes").value;
      if (minutes > longest) throw refuse("VALIDATION_FAILED", `A support session lasts at most ${longest} minutes.`, {field: "minutes"});
      const opened = {id: `ss-new-${++serial}`, organizationId: o.id, organizationName: o.name, staffEmail: fx.me.email, reason: r,
        openedAt: NOW_ISO(), expiresAt: new Date(Date.now() + minutes * 60000).toISOString(), closedAt: null, lookupCount: 0};
      fx.supportSessions.unshift(opened);
      return sessionView(opened);
    },
    closeSupportSession: ({id}) => {
      const x = ownSession(id);
      if (x.closedAt) throw refuse("CONFLICT", "That session is already closed.");
      x.closedAt = NOW_ISO();
      return sessionView(x);
    },
    supportLookup: ({sessionId, entity, id}) => {
      if (!UUID.test(id)) throw refuse("VALIDATION_FAILED", "id is not an id", {field: "id"});
      const x = ownSession(sessionId);
      if (!sessionView(x).active) throw refuse("FORBIDDEN", "That support session has ended. Open a new one.", {reason: "SESSION_ENDED"});
      const found = fx.supportRecords[id] && fx.supportRecords[id].entity === entity && x.organizationId === FIXTURE_ORG_ID ? fx.supportRecords[id] : null;
      x.lookupCount += 1;
      return {entity, id, found: !!found, fields: found ? found.fields : [], changes: found ? found.changes : []};
    },
    createDataRequest: ({input}) => {
      const o = org(input.organizationId);
      const subject = lengthOf(input.subject, 3, 200, "Say what it is about in 3 to 200 characters.", "input.subject");
      const requestedBy = lengthOf(input.requestedBy, 3, 200, "Say who asked in 3 to 200 characters.", "input.requestedBy");
      if (Date.parse(input.dueAt) < Date.parse(input.receivedAt)) throw refuse("VALIDATION_FAILED", "The due date cannot be before the date it was received.", {field: "input.dueAt"});
      const n = fx.dataRequests.length + 1;
      const created = {id: `dr-new-${++serial}`, reference: `DR-${String(n).padStart(4, "0")}`, organizationId: o.id, organizationName: o.name, kind: input.kind, subject, requestedBy,
        receivedAt: input.receivedAt, dueAt: input.dueAt, status: "RECEIVED", closedAt: null,
        events: [{status: "RECEIVED", note: input.note ? String(input.note).trim() || null : null, staffEmail: fx.me.email, createdAt: NOW_ISO()}]};
      fx.dataRequests.unshift(created);
      return requestView(created);
    },
    updateDataRequest: ({id, status, note}) => {
      const r = fx.dataRequests.find(x => x.id === id);
      if (!r) throw refuse("NOT_FOUND", "That data request was not found.");
      if (r.closedAt) throw refuse("CONFLICT", "That request is closed.");
      Object.assign(r, {status, closedAt: ["DONE", "REFUSED"].includes(status) ? NOW_ISO() : null});
      r.events.push({status, note: note ? String(note).trim() || null : null, staffEmail: fx.me.email, createdAt: NOW_ISO()});
      return requestView(r);
    },
  };
  // ---- Phase 5: subscriptions, invoices, where each organization stands, usage ----
  const today = () => new Date().toISOString().slice(0, 10);
  const plusDays = (day, n) => new Date(Date.parse(day + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);
  const daysSince = day => Math.round((Date.parse(today() + "T00:00:00Z") - Date.parse(day + "T00:00:00Z")) / 86400000);
  const isoDay = (value, field) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) throw refuse("VALIDATION_FAILED", "Use a date like 2026-12-31.", {field});
    return value;
  };
  const wholeIn = (value, min, max, field) => {
    if (!Number.isInteger(value) || value < min || value > max) throw refuse("VALIDATION_FAILED", `${field} must be a whole number from ${min} to ${max}.`, {field});
    return value;
  };
  const listed = id => {
    const o = org(id);
    if (o.status === "DELETED") throw refuse("NOT_FOUND", "That organization was not found.");
    return o;
  };
  const usageOf = o => (o.schemaReady ? fx.usage[o.id] || {activeClinics: 0, seats: 0, storageBytes: 0, monthStart: `${today().slice(0, 7)}-01`, emailsThisMonth: 0, smsThisMonth: 0, whatsappThisMonth: 0} : null);
  const subscriptionView = x => {
    const o = org(x.organizationId);
    const clinics = (usageOf(o) || {activeClinics: 0}).activeClinics;
    return {...x, activeClinics: clinics, monthlyAmountPaise: x.status === "ACTIVE" ? x.pricePerClinicPaise * clinics : 0};
  };
  const invoiceView = i => ({...i, totalPaise: i.amountPaise + i.taxPaise, overdueDays: i.status === "ISSUED" && i.dueOn < today() ? daysSince(i.dueOn) : null});
  const afterDaysFor = organizationId => {
    const x = settingOf("billing.restrictAfterDays");
    const own = x.overrides.find(y => y.organizationId === organizationId);
    return own ? own.value : x.value;
  };
  const standingOf = o => {
    const open = fx.invoices.filter(i => i.organizationId === o.id && i.status === "ISSUED").map(invoiceView);
    const after = afterDaysFor(o.id);
    const due = open.filter(i => plusDays(i.dueOn, after) <= today()).map(i => i.dueOn).sort();
    const sub = fx.subscriptions.find(x => x.organizationId === o.id);
    return {
      organizationId: o.id, organizationName: o.name, organizationStatus: o.status, subscription: sub ? subscriptionView(sub) : null,
      openInvoices: open.length, openAmountPaise: open.reduce((a, i) => a + i.totalPaise, 0), overdueInvoices: open.filter(i => i.overdueDays > 0).length,
      restrictAfterDays: after, restrictedSince: due.length ? plusDays(due[0], after) : null, suspendedAt: o.status === "SUSPENDED" ? o.suspendedAt : null,
    };
  };
  const usageView = o => ({organizationId: o.id, organizationName: o.name, ...usageOf(o)});
  const invoiceOf = id => {
    if (!UUID.test(String(id || ""))) throw refuse("VALIDATION_FAILED", "id is not an id", {field: "id"});
    const i = fx.invoices.find(x => x.id === id);
    if (!i) throw refuse("NOT_FOUND", "That invoice was not found.");
    return i;
  };
  const issued = i => { if (i.status !== "ISSUED") throw refuse("CONFLICT", "Only an issued invoice can be changed."); return i; };
  const billing = {
    setSubscription: ({organizationId, input}) => {
      const values = {
        pricePerClinicPaise: wholeIn(input.pricePerClinicPaise, 0, 100000000, "input.pricePerClinicPaise"),
        startsOn: isoDay(input.startsOn, "input.startsOn"), trialEndsOn: input.trialEndsOn == null ? null : isoDay(input.trialEndsOn, "input.trialEndsOn"),
        notes: input.notes == null ? null : String(input.notes).trim() || null,
      };
      if (values.trialEndsOn && values.trialEndsOn < values.startsOn) throw refuse("VALIDATION_FAILED", "The trial cannot end before the subscription starts.", {field: "input.trialEndsOn"});
      const o = listed(organizationId);
      let x = fx.subscriptions.find(y => y.organizationId === o.id);
      const existed = !!x;
      if (!x) { x = {organizationId: o.id, organizationName: o.name, currency: "INR", createdByEmail: fx.me.email, changedByEmail: null}; fx.subscriptions.push(x); }
      Object.assign(x, values, {status: "ACTIVE", cancelledAt: null, cancelReason: null, updatedAt: NOW_ISO()}, existed ? {changedByEmail: fx.me.email} : {});
      return subscriptionView(x);
    },
    cancelSubscription: ({organizationId, reason}) => {
      const r = reasonOf(reason);
      const o = listed(organizationId);
      const x = fx.subscriptions.find(y => y.organizationId === o.id && y.status === "ACTIVE");
      if (!x) throw refuse("CONFLICT", "That organization has no active subscription.");
      Object.assign(x, {status: "CANCELLED", cancelledAt: NOW_ISO(), cancelReason: r, changedByEmail: fx.me.email, updatedAt: NOW_ISO()});
      return subscriptionView(x);
    },
    recordInvoice: ({input}) => {
      const number = lengthOf(input.number, 1, 60, "Type the invoice number, up to 60 characters.", "input.number");
      const values = {
        periodStart: isoDay(input.periodStart, "input.periodStart"), periodEnd: isoDay(input.periodEnd, "input.periodEnd"),
        clinicCount: wholeIn(input.clinicCount, 0, 100000, "input.clinicCount"),
        amountPaise: wholeIn(input.amountPaise, 0, 10000000000, "input.amountPaise"), taxPaise: wholeIn(input.taxPaise, 0, 10000000000, "input.taxPaise"),
        issuedOn: isoDay(input.issuedOn, "input.issuedOn"), dueOn: isoDay(input.dueOn, "input.dueOn"),
      };
      if (values.periodEnd < values.periodStart) throw refuse("VALIDATION_FAILED", "The period cannot end before it starts.", {field: "input.periodEnd"});
      if (values.dueOn < values.issuedOn) throw refuse("VALIDATION_FAILED", "The due date cannot be before the invoice was issued.", {field: "input.dueOn"});
      const o = listed(input.organizationId);
      if (fx.invoices.some(i => i.number === number)) throw refuse("CONFLICT", "An invoice with that number is already recorded.", {field: "input.number"});
      const created = {id: `1a7b0c11-0000-4000-8000-${String(++serial).padStart(12, "0")}`, organizationId: o.id, organizationName: o.name, number, ...values, status: "ISSUED",
        paidOn: null, paymentReference: null, voidReason: null, createdByEmail: fx.me.email, createdAt: NOW_ISO()};
      fx.invoices.unshift(created);
      return invoiceView(created);
    },
    markInvoicePaid: ({id, paidOn, reference}) => {
      isoDay(paidOn, "paidOn");
      const ref = lengthOf(reference, 3, 120, "Give the payment reference, 3 to 120 characters.", "reference");
      const found = invoiceOf(id);
      if (paidOn < found.issuedOn || paidOn > today()) throw refuse("VALIDATION_FAILED", "The payment date must be between the issue date and today.", {field: "paidOn"});
      const i = issued(found);
      Object.assign(i, {status: "PAID", paidOn, paymentReference: ref});
      return invoiceView(i);
    },
    voidInvoice: ({id, reason}) => {
      const r = reasonOf(reason);
      const i = issued(invoiceOf(id));
      Object.assign(i, {status: "VOID", voidReason: r});
      return invoiceView(i);
    },
    changeInvoiceDueDate: ({id, dueOn, reason}) => {
      isoDay(dueOn, "dueOn");
      reasonOf(reason);
      const i = invoiceOf(id);
      if (dueOn < i.issuedOn) throw refuse("VALIDATION_FAILED", "The due date cannot be before the invoice was issued.", {field: "dueOn"});
      if (i.status !== "ISSUED") throw refuse("CONFLICT", "Only an issued invoice can move.");
      i.dueOn = dueOn;
      return invoiceView(i);
    },
  };
  const issuedFirst = (a, b) => (a.issuedOn < b.issuedOn ? 1 : a.issuedOn > b.issuedOn ? -1 : 0);
  return {
    Query: each({
      me,
      team: guard(() => fx.team),
      organizations: guard(() => fx.organizations),
      organization: guard(({id}) => ({organization: org(id), ...fx.details[id]})),
      auditEvents: guard(({filter, page}) => {
        org(filter.organizationId);
        const rows = (fx.auditEvents[filter.organizationId] || []).filter(e =>
          (!filter.clinicId || e.clinicId === filter.clinicId) && (!filter.action || e.action === filter.action) &&
          (!filter.entityTable || e.entityTable === filter.entityTable) && (filter.success == null || e.success === filter.success) &&
          inRange(e.occurredAt, filter.from, filter.to));
        return paged(rows, page);
      }),
      dataAccessEvents: guard(({filter, page}) => {
        org(filter.organizationId);
        const rows = (fx.dataAccessEvents[filter.organizationId] || []).filter(e =>
          (!filter.clinicId || e.clinicId === filter.clinicId) && (!filter.entityType || e.entityType === filter.entityType) && inRange(e.occurredAt, filter.from, filter.to));
        return paged(rows, page);
      }),
      activity: guard(({page}) => paged(fx.activity, page)),
      referenceData: guard(({organizationId}) => { org(organizationId); return fx.referenceData[organizationId] || fx.emptyReferenceData; }),
      appReleases: guard(() => fx.appReleases),
      overview: guard(() => fx.overview),
      syncSummary: guard(({organizationId}) => { org(organizationId); return summaryFor(organizationId, fx.devices[organizationId]); }),
      devices: guard(({filter, page}) => {
        org(filter.organizationId);
        const rows = (fx.devices[filter.organizationId] || []).filter(d =>
          (!filter.clinicId || d.clinicId === filter.clinicId) && (!filter.state || d.state === filter.state) && (!filter.appVersion || d.appVersion === filter.appVersion));
        return paged(rows, page);
      }),
      syncFailures: guard(({organizationId, page}) => { org(organizationId); return paged(fx.syncFailures[organizationId] || [], page); }),
      queues: guard(() => fx.queues),
      jobs: guard(() => fx.jobs),
      jobRuns: guard(({filter, page}) => paged(fx.jobRuns.filter(r => !filter || ((!filter.jobName || r.jobName === filter.jobName) && (!filter.status || r.status === filter.status))), page)),
      securitySummary: guard(({organizationId}) => { org(organizationId); return fx.securitySummary[organizationId] || {organizationId, last24h: 0, warningsLast24h: 0, byType: []}; }),
      securityEvents: guard(({filter, page}) => {
        org(filter.organizationId);
        const rows = (fx.securityEvents[filter.organizationId] || []).filter(e =>
          (!filter.eventType || e.eventType === filter.eventType) && (!filter.severity || e.severity === filter.severity) && inRange(e.occurredAt, filter.from, filter.to));
        return paged(rows, page);
      }),
      provisioning: guard(({organizationId}) => provisioningOf(organizationId)),
      operations: guard(({filter, page}) => {
        if (filter && filter.organizationId) org(filter.organizationId);
        const rows = fx.operations.filter(o => !filter || ((!filter.organizationId || o.organizationId === filter.organizationId) && (!filter.kind || o.kind === filter.kind) && (!filter.status || o.status === filter.status)));
        return paged(rows, page);
      }),
      migrations: guard(() => ({...fx.migrations, organizations: fx.migrations.organizations.map(s => ({...s, lastOperation: newest(s.organizationId, "MIGRATE")}))})),
      backupOverview: guard(() => fx.organizations.filter(o => o.schemaReady && o.status !== "DELETED").map(o => {
        const list = fx.backups[o.id] || [];
        const ok = list.find(b => b.status === "SUCCEEDED");
        const passed = list.find(b => b.restoreTest && b.restoreTest.status === "PASSED");
        return {organizationId: o.id, organizationName: o.name, status: o.status, lastBackup: list[0] || null, lastSuccessAt: ok ? ok.finishedAt : null, lastPassedRestoreTestAt: passed ? passed.restoreTest.finishedAt : null};
      })),
      backups: guard(({organizationId}) => { org(organizationId); return fx.backups[organizationId] || []; }),
      approvals: guard(({status}) => fx.approvals.filter(a => !status || a.status === status).map(approvalView)),
      featureFlags: guard(({includeArchived}) => fx.featureFlags.filter(f => includeArchived === true || !f.archivedAt).map(flagView)),
      fleetSwitches: guard(() => [...fx.fleetSwitches].sort((a, b) => a.key.localeCompare(b.key))),
      settings: guard(() => fx.settings),
      announcements: guard(() => [...fx.announcements].sort(byNewest("createdAt")).map(announcementView)),
      supportSessions: guard(({organizationId}) => fx.supportSessions.filter(x => !organizationId || x.organizationId === organizationId).sort(byNewest("openedAt")).map(sessionView)),
      dataRequests: guard(({status}) => fx.dataRequests.filter(r => !status || r.status === status).sort(byNewest("receivedAt")).map(requestView)),
      billing: guard(() => fx.organizations.filter(o => o.status !== "DELETED").sort((a, b) => a.name.localeCompare(b.name)).map(standingOf)),
      invoices: guard(({organizationId, status}) => {
        if (organizationId) org(organizationId);
        return fx.invoices.filter(i => (!organizationId || i.organizationId === organizationId) && (!status || i.status === status)).sort(issuedFirst).map(invoiceView);
      }),
      usage: guard(({organizationId}) => {
        const o = listed(organizationId);
        if (!o.schemaReady) throw refuse("CONFLICT", "That organization has no data to count yet.");
        return usageView(o);
      }),
      usageOverview: guard(() => fx.organizations.filter(o => o.status !== "DELETED" && o.schemaReady).sort((a, b) => a.name.localeCompare(b.name)).map(usageView)),
    }),
    Mutation: each(Object.fromEntries(Object.entries({
      savePreferences: ({preferences}) => { fx.me = {...fx.me, preferences}; return fx.me; },
      ...mutations,
      ...controls,
      ...billing,
    }).map(([name, fn]) => [name, guard(allowed(name, fn))]))),
  };
}

const json = (status, body) => ({ok: status >= 200 && status < 300, status, json: async () => body});

export function createFixtureApi(sdlText, options = {}) {
  const schema = parseSchema(sdlText);
  const fixtures = makeFixtures({empty: !!options.empty});
  if (options.role) fixtures.me.role = options.role;
  const resolvers = resolversFor(fixtures, options);
  const config = options.config === undefined ? LOCAL_CONFIG : options.config;
  const calls = [];
  async function fetch(url, init = {}) {
    if (String(url).endsWith("config.json")) return config ? json(200, config) : json(404, {});
    const headers = Object.fromEntries(Object.entries(init.headers || {}).map(([k, v]) => [k.toLowerCase(), v]));
    const body = JSON.parse(init.body);
    calls.push({url: String(url), headers, query: body.query, variables: body.variables});
    if (options.fail === "network") throw new TypeError("Failed to fetch");
    if (!headers["x-local-fleet-sub"] && !headers.authorization) return json(200, {data: null, errors: [{message: JSON.stringify({code: "UNAUTHENTICATED", message: "No sign-in on the request", details: null, requestId: "req_fixture"})}]});
    return json(200, execute(schema, resolvers, body.query, body.variables));
  }
  // `options` is returned so a check can switch failures on after the session has started.
  return {fetch, calls, fixtures, schema, options};
}
