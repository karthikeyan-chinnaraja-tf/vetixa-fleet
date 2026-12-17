// provisioning.rules.js — rules for building a new organization. No React, no data access.
export const GO_LIVE_GATES = 7;
export const blockedChecks = checks => checks.filter(c => !c.ok).length;
export const isLive = gates => gates.every(g => g.ok);

// The code names the schema and the file storage prefix for life, so it is as strict as the API's.
export const CODE_PATTERN = /^[a-z][a-z0-9]{2,29}$/;
export const SCHEMA_PREFIX = "org_";
export const schemaNameFor = code => (CODE_PATTERN.test(code || "") ? `${SCHEMA_PREFIX}${code}` : "");
export const EMPTY_FORM = {name: "", code: "", ownerName: "", ownerEmail: "", ring: "2"};

// One problem per field, or none. A field nobody has typed in yet says nothing.
export function formProblems(form) {
  const p = {};
  const name = form.name.trim(), owner = form.ownerName.trim(), email = form.ownerEmail.trim();
  if (name.length < 2 || name.length > 150) p.name = "2 to 150 characters.";
  if (!CODE_PATTERN.test(form.code)) p.code = "3 to 30 lower-case letters and digits, starting with a letter.";
  else if (["petcare", "platform", "public"].includes(form.code)) p.code = "That code is reserved.";
  if (owner.length < 2 || owner.length > 150) p.ownerName = "2 to 150 characters.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255) p.ownerEmail = "An email address, for example owner@clinic.in.";
  return p;
}
export const formReady = form => Object.keys(formProblems(form)).length === 0;

// The organization a page opens on: the first still being set up, else the first one listed.
export function defaultOrganization(orgs) {
  const open = orgs.filter(o => o.status !== "DELETED");
  const first = open.find(o => o.status === "PROVISIONING") || open[0] || orgs[0];
  return first ? first.id : "";
}

export function splitGates(gates) {
  const required = gates.filter(g => g.required);
  const advice = gates.filter(g => !g.required);
  return {required, advice, requiredPassed: required.filter(g => g.passed).length, advicePassed: advice.filter(g => g.passed).length};
}

// What the build of the schema says, in words. A null operation is an organization Fleet did not build.
export function buildSummary(p) {
  const op = p.operation;
  if (!op) return {tone: "idle", label: "Not built by Fleet", text: p.organization.schemaReady ? "This organization existed before Fleet listed it, so there is no build to show." : "No build has been queued."};
  const files = `${op.filesApplied} of ${p.filesTotal} migration files applied`;
  if (op.status === "QUEUED") return {tone: "info", label: "Queued", text: "Waiting for the background runner."};
  if (op.status === "RUNNING") return {tone: "info", label: "Running", text: `${op.step || "Building"} · ${files}`};
  if (op.status === "SUCCEEDED") return {tone: "ok", label: "Built", text: files};
  if (op.status === "FAILED") return {tone: "crit", label: "Failed", text: `${op.step || "Building"} · ${files}`};
  return {tone: "idle", label: op.status, text: files};
}

// What the signed-in person may do to this organization's build now. can(action) comes from their Fleet role.
export function provisioningActions(p, can) {
  const o = p.organization;
  const open = o.status !== "DELETED";
  const op = p.operation;
  return {
    retry: open && !o.schemaReady && !!op && op.status === "FAILED" && can("retryProvisioning"),
    // A live owner resets their own password from the sign-in page; the API refuses it here.
    invite: o.status === "PROVISIONING" && o.schemaReady && !!o.owner && can("inviteOwner"),
    markLive: p.canGoLive && can("markLive"),
    readOnly: !can("inviteOwner"),
  };
}

export const orgChoiceLabel = (o, statusLabel) => `${o.name} · ${statusLabel(o.status).label}`;
