// controls.js — how flags and settings resolve for one organization, as the admin API resolves them. No React,
// no data access. The API is the authority; these rules only explain on screen what it decided.

// A flag is on for an organization when an override says so, else when the organization's ring is at or before the
// flag's rollout ring, else it follows the flag's default.
export function resolveFlag(flag, org) {
  const override = flag.overrides.find(o => o.organizationId === org.id) || null;
  if (override) return {on: override.enabled, source: "override", override};
  if (flag.rolloutRing != null && org.ring != null && org.ring <= flag.rolloutRing) return {on: true, source: "ring", override: null};
  return {on: flag.defaultEnabled, source: "default", override: null};
}

export const FLAG_SOURCE = {
  override: "Override for this organization",
  ring: "Its ring is in the rollout",
  default: "The flag's default",
};

// The rings a rollout covers. Null: rings do not decide the flag.
export function rolloutWords(ring) {
  if (ring == null) return "Rings do not decide";
  if (ring === 0) return "Ring 0";
  if (ring === 1) return "Rings 0 and 1";
  return `Rings 0 to ${ring}`;
}
export const ROLLOUT_CHOICES = [
  {value: "", label: "Rings do not decide it"},
  {value: "0", label: "Ring 0"},
  {value: "1", label: "Rings 0 and 1"},
  {value: "2", label: "Rings 0 to 2"},
];

export const FLAG_KIND = {
  RELEASE: {label: "Release", tone: "info"},
  OPS: {label: "Ops", tone: "idle"},
  KILL_SWITCH: {label: "Kill switch", tone: "warn"},
};
export const flagKind = kind => FLAG_KIND[kind] || {label: String(kind || "Unknown"), tone: "idle"};

// What the admin API accepts as a flag key.
export function flagKeyProblem(key) {
  if (!key) return "Give the flag a key.";
  if (!/^[a-z][a-z0-9_]{2,79}$/.test(key)) return "Use 3 to 80 lower-case letters, digits and underscores, starting with a letter.";
  return null;
}
export function descriptionProblem(text) {
  const n = String(text || "").trim().length;
  if (n < 5) return "Say what it switches, in at least 5 characters.";
  if (n > 300) return "Keep it under 300 characters.";
  return null;
}

// The value a setting has for an organization: its own value, or the fleet value.
export function settingFor(setting, organizationId) {
  const override = setting.overrides.find(o => o.organizationId === organizationId) || null;
  if (override) return {value: override.value, source: "own", override};
  return {value: setting.value, source: setting.value === setting.defaultValue ? "default" : "fleet", override: null};
}
export const SETTING_SOURCE = {own: "This organization's own value", fleet: "The fleet value", default: "The built-in default"};

// A whole number within the setting's limits, or what is wrong with it.
export function settingValueProblem(setting, text) {
  const raw = String(text == null ? "" : text).trim();
  if (!/^-?\d+$/.test(raw)) return "Enter a whole number.";
  const n = Number(raw);
  if (n < setting.min || n > setting.max) return `Choose a value from ${setting.min} to ${setting.max} ${setting.unit}.`;
  return null;
}
export const withUnit = (value, unit) => `${Number(value).toLocaleString("en-IN")} ${unit}`;
