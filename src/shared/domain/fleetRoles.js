// fleetRoles.js — Fleet's three roles. They live in Fleet's own sign-in and are never clinic-app roles.
export const FLEET_ROLES = ["VIEWER", "OPS", "ENGINEER"];
export const ROLE_LABELS = {VIEWER: "Viewer", OPS: "Ops", ENGINEER: "Engineer"};
export const roleLabel = role => ROLE_LABELS[role] || "Unknown role";

export function initialsOf(name) {
  const words = String(name || "").replace(/[^\p{L}\p{N}\s.@-]/gu, "").split(/[\s.@-]+/).filter(Boolean);
  return (words.slice(0, 2).map(w => w[0]).join("") || "?").toUpperCase();
}

// Who may do what, mirroring the admin API's handler map (petcare-backend, fleet.handlers.ts). The API is the
// authority: this only hides what it would refuse. Every query is open to all three roles.
const RANK = {VIEWER: 1, OPS: 2, ENGINEER: 3};
export const roleAtLeast = (role, minimum) => (RANK[role] || 0) >= (RANK[minimum] || Infinity);

export const ACTION_ROLE = {
  provision: "OPS", retryProvisioning: "OPS", inviteOwner: "OPS", markLive: "OPS",
  suspend: "OPS", resume: "OPS",
  setRing: "ENGINEER", runMigrations: "ENGINEER", requestApproval: "ENGINEER", decideApproval: "ENGINEER",
  createFlag: "ENGINEER", changeFlag: "ENGINEER", archiveFlag: "ENGINEER", overrideFlag: "ENGINEER",
  setSwitch: "ENGINEER", setSetting: "ENGINEER", overrideSetting: "ENGINEER",
  announce: "OPS", dataRequest: "OPS", openSupport: "OPS",
  subscription: "OPS", invoice: "OPS",
};
export const canDo = (role, action) => !!ACTION_ROLE[action] && roleAtLeast(role, ACTION_ROLE[action]);
// These answer FORBIDDEN with details.reason REAUTH_REQUIRED when the sign-in is older than 15 minutes.
export const NEEDS_FRESH_SIGN_IN = ["suspend", "resume", "runMigrations", "requestApproval", "decideApproval", "setSwitch", "openSupport"];
