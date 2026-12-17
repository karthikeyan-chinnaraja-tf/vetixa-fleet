// deviceState.js — the state the admin API gives a device, and how it reads on screen. No React, no data access.
// The API decides the state from the device's last report. Fleet shows it and never works it out again.
// FAILING is the contract's own sentence. SILENT and BEHIND depend on two settings, so their meaning carries the values.
import {num} from "./numbers.js";

export const DEVICE_STATES = ["HEALTHY", "BEHIND", "FAILING", "SILENT"];

export const DEVICE_STATE = {
  HEALTHY: {label: "Healthy", tone: "ok", meaning: ""},
  BEHIND: {label: "Behind", tone: "info", meaning: "Unsent changes and no successful push for longer than the behind setting."},
  FAILING: {label: "Failing", tone: "crit", meaning: "It holds changes it has stopped retrying."},
  SILENT: {label: "Silent", tone: "warn", meaning: "No report for longer than the silent setting."},
};

// Silent and behind are two Fleet settings, and an organization may have its own value for each.
export const SILENT_SETTING = "sync.silentAfterHours";
export const BEHIND_SETTING = "sync.behindAfterMinutes";
export const THRESHOLDS_NOTE = "The admin API sets each state. Silent and behind follow the sync.silentAfterHours and sync.behindAfterMinutes settings on Configuration, and an organization may have its own values.";

export const hoursWords = n => (n >= 48 && n % 24 === 0 ? `${n / 24} days` : n === 1 ? "1 hour" : `${n} hours`);
export const minutesWords = n => (n === 60 ? "1 hour" : n > 60 && n % 60 === 0 ? `${n / 60} hours` : n === 1 ? "1 minute" : `${n} minutes`);

// The two thresholds for one organization (its own value, else the fleet value), or the fleet values when no
// organization is given. `settings` is the mapped list from the settings query. Null when either is missing.
export function deviceThresholds(settings, organizationId) {
  const pick = key => {
    const s = (settings || []).find(x => x.key === key);
    if (!s) return null;
    const own = organizationId ? s.overrides.find(o => o.organizationId === organizationId) : null;
    return {value: own ? own.value : s.value, own: !!own, others: s.overrides.length};
  };
  const silent = pick(SILENT_SETTING);
  const behind = pick(BEHIND_SETTING);
  if (!silent || !behind) return null;
  return {silentAfterHours: silent.value, behindAfterMinutes: behind.value, silentOwn: silent.own, behindOwn: behind.own, overrides: Math.max(silent.others, behind.others)};
}

const silentWords = t => (t ? `no report for ${hoursWords(t.silentAfterHours)}` : "no report for longer than the silent setting");
const behindWords = t => (t ? `unsent changes, no push for ${minutesWords(t.behindAfterMinutes)}` : "unsent changes, no push for longer than the behind setting");

// A state this build does not know is shown by its own name, never folded into a known one.
export function deviceState(state, thresholds) {
  if (state === "SILENT" && thresholds) return {...DEVICE_STATE.SILENT, meaning: `No report for ${hoursWords(thresholds.silentAfterHours)}.`};
  if (state === "BEHIND" && thresholds) return {...DEVICE_STATE.BEHIND, meaning: `Unsent changes and no successful push for ${minutesWords(thresholds.behindAfterMinutes)}.`};
  if (DEVICE_STATE[state]) return DEVICE_STATE[state];
  const words = String(state || "unknown").toLowerCase().replace(/_/g, " ");
  return {label: words.charAt(0).toUpperCase() + words.slice(1), tone: "idle", meaning: ""};
}
export const deviceRowTone = state => (state === "FAILING" ? "crit" : state === "BEHIND" || state === "SILENT" ? "warn" : null);

export const EMPTY_DEVICE_FILTER = {state: "", clinicId: "", appVersion: ""};

// The numbers the API returns for one organization. Nothing here is estimated. `thresholds` words the silent and
// behind tiles; without them the tiles name the settings instead of their values.
export function syncKpis(s, thresholds) {
  return [
    {label: "Devices", value: num(s.devices), sub: s.devices ? `${num(s.healthy)} healthy` : "none has reported yet", tone: "idle"},
    {label: "Failing", value: num(s.failing), sub: "hold changes they stopped retrying", tone: s.failing ? "crit" : "idle"},
    {label: "Silent", value: num(s.silent), sub: silentWords(thresholds), tone: s.silent ? "warn" : "idle"},
    {label: "Behind", value: num(s.behind), sub: behindWords(thresholds), tone: s.behind ? "info" : "idle"},
    {label: "Unsent changes", value: num(s.pending), sub: "waiting on devices to push", tone: "idle"},
    {label: "Changes given up", value: num(s.failed), sub: "devices stopped retrying these", tone: s.failed ? "crit" : "idle"},
  ];
}

// State chips for the device list. The counts are the organization's totals, so they are left off
// while another filter narrows the list.
export function deviceStateChips(summary, filter) {
  const counted = summary && !filter.clinicId && !filter.appVersion;
  const n = key => (counted ? summary[key] : undefined);
  return [
    {id: "", label: "All", n: n("devices")},
    {id: "FAILING", label: "Failing", n: n("failing"), accent: true},
    {id: "SILENT", label: "Silent", n: n("silent")},
    {id: "BEHIND", label: "Behind", n: n("behind")},
    {id: "HEALTHY", label: "Healthy", n: n("healthy")},
  ];
}

// The versions an organization's devices run, for a picker. One entry per version, whatever the platform.
export const versionChoices = versions => [...new Set(versions.map(v => v.version))].sort((a, b) => b.localeCompare(a, undefined, {numeric: true}));

// Biggest group first; the share is of all the devices in the list.
export function versionShares(versions) {
  const total = versions.reduce((a, v) => a + v.devices, 0);
  return [...versions].sort((a, b) => b.devices - a.devices || a.platform.localeCompare(b.platform) || b.version.localeCompare(a.version, undefined, {numeric: true}))
    .map(v => ({...v, share: total ? (v.devices / total) * 100 : 0}));
}
