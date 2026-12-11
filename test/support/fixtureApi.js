// fixtureApi.js — a stand-in for the Fleet admin API, behind the fetch interface. It checks every request
// against the SDL, so a query the real API would refuse fails here too.
//   createFixtureApi(sdlText, options) -> {fetch, calls, fixtures}
//   options.fail        "graphql" answers every data query with an INTERNAL error; "network" rejects the request
//   options.failOnly    a list of query names that answer with an INTERNAL error while the others still work
//   options.meError     a code (UNAUTHENTICATED, FORBIDDEN) the me query answers with
//   options.empty       no organizations, nobody on the team, no jobs, release feed and queues unavailable
//   options.config      what config.json answers; null means there is no config.json
import {parseSchema, execute} from "./miniGraphql.js";
import {makeFixtures, summaryFor} from "../fixtures/fleetFixtures.js";

export const LOCAL_CONFIG = {
  stage: "dev",
  apiUrl: "http://fixture.test/graphql",
  auth: {mode: "local", localSub: "local-fleet-engineer-sub"},
  environments: [{stage: "dev", label: "Dev", url: ""}, {stage: "qa", label: "Stage", url: "https://fleet-stage.fixture.test/"}, {stage: "prod", label: "Production", url: "https://fleet.fixture.test/"}],
};

const refuse = (code, message) => { const e = new Error(message); e.code = code; return e; };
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
    }),
    Mutation: {
      savePreferences: guard(({preferences}) => { fx.me = {...fx.me, preferences}; return fx.me; }),
    },
  };
}

const json = (status, body) => ({ok: status >= 200 && status < 300, status, json: async () => body});

export function createFixtureApi(sdlText, options = {}) {
  const schema = parseSchema(sdlText);
  const fixtures = makeFixtures({empty: !!options.empty});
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
