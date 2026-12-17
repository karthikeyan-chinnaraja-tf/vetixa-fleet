// fleetRoles.js — Fleet's three roles. They live in Fleet's own sign-in and are never clinic-app roles.
export const FLEET_ROLES = ["VIEWER", "OPS", "ENGINEER"];
export const ROLE_LABELS = {VIEWER: "Viewer", OPS: "Ops", ENGINEER: "Engineer"};
export const roleLabel = role => ROLE_LABELS[role] || "Unknown role";

export function initialsOf(name) {
  const words = String(name || "").replace(/[^\p{L}\p{N}\s.@-]/gu, "").split(/[\s.@-]+/).filter(Boolean);
  return (words.slice(0, 2).map(w => w[0]).join("") || "?").toUpperCase();
}
