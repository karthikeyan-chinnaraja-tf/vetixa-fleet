// settings.rules.js — who may do what in Fleet. No React, no data access.
export const ROLES = ["Ops", "Engineer"];

export const can = (permission, role) => permission.allow.includes(role);
