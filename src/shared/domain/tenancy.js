// tenancy.js — words for the admin API's tenancy values: organization status, rings, operations, approvals.
export const RINGS = [0, 1, 2];
export const RING_NOTE = {0: "first", 1: "second", 2: "last, the default"};
export const ringLabel = ring => (typeof ring === "number" ? `Ring ${ring}` : "No ring");

export const ORG_STATUS = {
  LIVE: {tone: "ok", label: "Live"},
  PROVISIONING: {tone: "info", label: "Onboarding"},
  SUSPENDED: {tone: "warn", label: "Suspended"},
  DELETED: {tone: "idle", label: "Deleted"},
};
export const orgStatus = status => ORG_STATUS[status] || {tone: "idle", label: String(status || "Unknown")};

export const OPERATION_KIND = {PROVISION: "Build schema", MIGRATE: "Migrate"};
export const OPERATION_STATUS = {
  QUEUED: {tone: "info", label: "Queued"},
  RUNNING: {tone: "info", label: "Running"},
  SUCCEEDED: {tone: "ok", label: "Succeeded"},
  FAILED: {tone: "crit", label: "Failed"},
};
export const operationStatus = status => OPERATION_STATUS[status] || {tone: "idle", label: String(status || "Unknown")};
export const operationKind = kind => OPERATION_KIND[kind] || String(kind || "");

// What the background runner does with queued work, for the line under a list of operations.
export const RUNNER_NOTE = "A background runner carries out queued work. On a deployed stage it picks work up every 5 minutes; on a local API every 3 seconds.";

export const APPROVAL_ACTION = {DELETE_ORGANIZATION: "Delete organization", RESTORE_ORGANIZATION: "Restore organization"};
export const APPROVAL_STATUS = {
  PENDING: {tone: "info", label: "Waiting for a decision"},
  APPROVED: {tone: "ok", label: "Approved"},
  REJECTED: {tone: "idle", label: "Rejected"},
  EXECUTED: {tone: "ok", label: "Carried out"},
  EXPIRED: {tone: "idle", label: "Expired"},
};
export const approvalAction = action => APPROVAL_ACTION[action] || String(action || "");
export const approvalStatus = status => APPROVAL_STATUS[status] || {tone: "idle", label: String(status || "Unknown")};

export const DELETE_NOTE = "Deleting keeps the data: the status becomes Deleted, the organization's sign-ins stop working, and its schema is kept until someone purges it by hand. A second Engineer must approve, and approving carries out the deletion at once.";
export const RESTORE_NOTE = "A restore needs a second Engineer's approval. Approving does not restore anything by itself: it lets the restore tool (npm run org:restore in petcare-backend) run it within 24 hours.";
export const SUSPEND_NOTE = "The clinic app becomes read only: each device sends the changes it queued, then its changes are refused. Reading and export keep working. Resuming lifts it.";
