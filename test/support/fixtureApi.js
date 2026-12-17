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
import {parseSchema, execute} from "./miniGraphql.js";
import {makeFixtures, summaryFor} from "../fixtures/fleetFixtures.js";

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
};
const FRESH = ["suspendOrganization", "resumeOrganization", "runMigrations", "requestApproval", "decideApproval"];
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
    }),
    Mutation: each(Object.fromEntries(Object.entries({
      savePreferences: ({preferences}) => { fx.me = {...fx.me, preferences}; return fx.me; },
      ...mutations,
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
