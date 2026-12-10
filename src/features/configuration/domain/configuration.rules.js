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
    {label: "Read-only comes before suspension", ok: v("billing.readOnlyDay") < v("billing.suspendDay")},
    {label: "Quota steps rise: warn, notify, stop", ok: v("usage.warnPct") < v("usage.notifyPct") && v("usage.notifyPct") < v("usage.stopPct")},
    {label: "Schema dumps are kept longer than the restore drill interval", ok: v("backup.dumpRetention") > v("backup.drillEvery")},
    {label: "Lock timeout is shorter than the statement timeout", ok: v("migr.lockTimeout") < v("migr.stmtTimeout")},
    {label: "A device goes stale well after its heartbeat interval", ok: v("sync.staleAfter") * 60 > v("sync.heartbeat") * 3},
  ];
}

export const valuesByKey = groups => Object.fromEntries(allSettings(groups).map(s => [s.key, s.value]));
