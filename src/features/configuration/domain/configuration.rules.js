// configuration.rules.js — rules for fleet-wide settings. No React, no data access.

// A setting has a current value and the default it ships with.
export const isChanged = setting => setting.value !== setting.def;

// "org" settings may be overridden for one organization; "fleet" settings apply to every org.
export const SCOPE_LABEL = {fleet: "Fleet-wide", org: "Org can override"};

export const allSettings = groups => groups.flatMap(g => g.items);

export function summarize(groups, overrides) {
  const all = allSettings(groups);
  return {
    total: all.length,
    changed: all.filter(isChanged).length,
    overridable: all.filter(s => s.scope === "org").length,
    overrides: overrides.length,
    orgsWithOverrides: new Set(overrides.map(o => o.code)).size,
  };
}

// Which groups and settings a filter leaves. Groups with nothing left are dropped.
export function applyFilter(groups, filter) {
  const keep = filter === "changed" ? isChanged : filter === "org" ? (s => s.scope === "org") : () => true;
  return groups
    .map(g => ({...g, items: g.items.filter(keep)}))
    .filter(g => g.items.length > 0);
}

const num = text => parseFloat(String(text).replace(/,/g, ""));

// A new value for one setting. Returns a message, or null when the value is acceptable.
export function validate(setting, draft) {
  const text = String(draft).trim();
  if (!text) return "A value is required.";
  if (setting.min == null && setting.max == null) return null;
  const n = num(text);
  if (Number.isNaN(n)) return "Enter a number.";
  if (setting.min != null && n < setting.min) return `Must be at least ${setting.min}.`;
  if (setting.max != null && n > setting.max) return `Must be at most ${setting.max}.`;
  return null;
}

// Settings that only make sense together. `values` maps a setting key to its current value.
export function crossChecks(values) {
  const v = key => num(values[key]);
  return [
    {label: "Restrictions start after the last reminder", ok: v("billing.restrictDay") > 15},
    {label: "Quota steps rise: warn, notify, stop", ok: v("usage.warnPct") < v("usage.notifyPct") && v("usage.notifyPct") < v("usage.stopPct")},
    {label: "Schema dumps are kept longer than the restore drill interval", ok: v("backup.dumpRetention") > v("backup.drillEvery")},
    {label: "Lock timeout is shorter than the statement timeout", ok: v("migr.lockTimeout") < v("migr.stmtTimeout")},
    {label: "A device goes stale well after its heartbeat interval", ok: v("sync.staleAfter") * 60 > v("sync.heartbeat") * 3},
  ];
}

export const valuesByKey = groups => Object.fromEntries(allSettings(groups).map(s => [s.key, s.value]));

// ---- Api mode: the four fleet-wide switches and the settings some code reads ----
// What each switch does, from the admin API's contract. `alarm` is the state that stops work for every organization.
export const SWITCH_INFO = {
  PROVISIONING: {label: "Provisioning", on: "New organizations can be provisioned and queued builds run.", off: "New organizations are refused and queued builds wait.", alarm: false},
  MIGRATIONS: {label: "Migrations", on: "Rings can be migrated and queued migrations run.", off: "No ring can be migrated and queued migrations wait.", alarm: false},
  OUTBOUND_REMINDERS: {label: "Outbound reminders", on: "Due reminders are sent.", off: "Due reminders are held. They go out when it is back on.", alarm: false},
  MAINTENANCE_BANNER: {label: "Maintenance banner", on: "Every clinic app shows the message as a banner.", off: "No banner is shown.", alarm: true},
};
const ORDER = ["PROVISIONING", "MIGRATIONS", "OUTBOUND_REMINDERS", "MAINTENANCE_BANNER"];
export const switchInfo = key => SWITCH_INFO[key] || {label: String(key), on: "On.", off: "Off.", alarm: false};
export const orderSwitches = list => [...list].sort((a, b) => (ORDER.indexOf(a.key) + 1 || 99) - (ORDER.indexOf(b.key) + 1 || 99));

// A switch whose state stops work (a pause switch off, or the banner on) is marked.
export const switchStopsWork = w => (switchInfo(w.key).alarm ? w.enabled : !w.enabled);
export function switchPill(w) {
  if (w.key === "MAINTENANCE_BANNER") return w.enabled ? {label: "Showing", tone: "warn"} : {label: "Off", tone: "idle"};
  return w.enabled ? {label: "On", tone: "ok"} : {label: "Paused", tone: "crit"};
}

// The banner's message: required to turn it on, 5 to 300 characters.
export function bannerProblem(text) {
  const n = String(text || "").trim().length;
  if (n < 5) return "Write the message the clinic app will show, in at least 5 characters.";
  if (n > 300) return "Keep the message under 300 characters.";
  return null;
}

export function configKpis(switches, settings) {
  const paused = (switches || []).filter(w => w.key !== "MAINTENANCE_BANNER" && !w.enabled);
  const banner = (switches || []).find(w => w.key === "MAINTENANCE_BANNER");
  const items = [];
  if (switches) {
    items.push({label: "Paused switches", value: String(paused.length), sub: paused.length ? paused.map(w => switchInfo(w.key).label.toLowerCase()).join(", ") : "everything runs", tone: paused.length ? "crit" : "ok"});
    items.push({label: "Maintenance banner", value: banner && banner.enabled ? "On" : "Off", sub: banner && banner.enabled ? "shown in every clinic app" : "not shown", tone: banner && banner.enabled ? "warn" : "idle"});
  }
  if (settings) {
    items.push({label: "Settings", value: String(settings.length), sub: `${settings.filter(s => s.value !== s.defaultValue).length} changed from the default`, tone: "idle"});
    items.push({label: "Organization values", value: String(settings.reduce((a, s) => a + s.overrides.length, 0)), sub: "an organization's own value", tone: "idle"});
  }
  return items;
}

export const replaceSwitch = (list, w) => list.map(x => (x.key === w.key ? w : x));
export const replaceSetting = (list, s) => list.map(x => (x.key === s.key ? s : x));
// The organizations a setting's own value can be added for: not deleted, and without one already.
export const settingOverrideChoices = (orgs, setting) => orgs.filter(o => o.status !== "DELETED" && !setting.overrides.some(x => x.organizationId === o.id));
