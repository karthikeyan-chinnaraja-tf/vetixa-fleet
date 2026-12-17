// config.js — the runtime config: which backend stage this Fleet talks to and how people sign in.
// One config.json per deployment sits next to index.html. When it cannot be read (single-file build,
// file://, the published design copy) Fleet runs in sample mode and makes no network calls.
// "local" is what the local admin API calls itself; it is never a deployment of its own.
export const STAGE_LABELS = {local: "Local", dev: "Dev", qa: "Stage", prod: "Production"};

export const DEFAULT_CONFIG = {
  stage: "dev",
  apiUrl: "http://localhost:4001/graphql",
  auth: {mode: "local", localSub: "local-fleet-engineer-sub"},
  environments: [
    {stage: "dev", label: "Dev", url: ""},
    {stage: "qa", label: "Stage", url: ""},
    {stage: "prod", label: "Production", url: ""},
  ],
};

const text = value => (typeof value === "string" ? value.trim() : "");

function normalizeAuth(raw) {
  const auth = raw && typeof raw === "object" ? raw : {};
  if (auth.mode === "cognito") {
    const domain = text(auth.domain).replace(/\/+$/, "");
    const clientId = text(auth.clientId);
    const redirectUri = text(auth.redirectUri);
    if (!domain || !clientId || !redirectUri) throw new Error("config.json: cognito sign-in needs domain, clientId and redirectUri");
    return {mode: "cognito", domain, clientId, redirectUri};
  }
  return {mode: "local", localSub: text(auth.localSub) || DEFAULT_CONFIG.auth.localSub};
}

// Fills gaps from the default and refuses a config that would send tokens somewhere unintended.
export function normalizeConfig(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("config.json is not an object");
  const stage = text(raw.stage) || DEFAULT_CONFIG.stage;
  const apiUrl = text(raw.apiUrl);
  if (!apiUrl) throw new Error("config.json has no apiUrl");
  const auth = normalizeAuth(raw.auth);
  if (auth.mode === "local" && stage === "prod") throw new Error("config.json: local sign-in is not allowed on prod");
  const environments = (Array.isArray(raw.environments) ? raw.environments : DEFAULT_CONFIG.environments)
    .filter(e => e && typeof e === "object" && text(e.stage))
    .map(e => ({stage: text(e.stage), label: text(e.label) || STAGE_LABELS[text(e.stage)] || text(e.stage), url: text(e.url)}));
  return {stage, apiUrl, auth, environments};
}

export const stageLabel = (stage, environments = []) =>
  (environments.find(e => e.stage === stage) || {}).label || STAGE_LABELS[stage] || stage;

// The other environments this one can jump to: never itself, never one without an address.
export const otherEnvironments = (config, stage = config.stage) =>
  config.environments.filter(e => e.stage !== stage && e.url);

// Where Fleet is running, for the marker in the top bar. The API is the authority on its own stage, so the
// marker follows it once the person is known. A config that names a different deployed stage is worth seeing.
export function environmentFor(config, apiStage) {
  const stage = text(apiStage) || config.stage;
  return {
    stage, prod: stage === "prod",
    label: stageLabel(stage, config.environments),
    others: otherEnvironments(config, stage),
    mismatch: stage !== config.stage && stage !== "local" ? `config.json says ${config.stage}` : null,
  };
}

// Resolves to {mode: "api", config}, {mode: "sample", reason} when there is no config to read, or
// {mode: "invalid", reason} when a config was read and is wrong. Never rejects.
export async function loadConfig(fetchImpl, url = "config.json") {
  if (typeof fetchImpl !== "function") return {mode: "sample", reason: "fetch is not available"};
  let raw;
  try {
    const res = await fetchImpl(url, {cache: "no-store"});
    if (!res.ok) return {mode: "sample", reason: `config.json answered ${res.status}`};
    raw = await res.json();
  } catch (e) {
    return {mode: "sample", reason: (e && e.message) || "config.json could not be read"};
  }
  try {
    return {mode: "api", config: normalizeConfig(raw)};
  } catch (e) {
    return {mode: "invalid", reason: e.message};
  }
}
