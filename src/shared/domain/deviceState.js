// deviceState.js — the state the admin API gives a device, and how it reads on screen. No React, no data access.
// The API decides the state from the device's last report. Fleet shows it and never works it out again.
// Each meaning is the API contract's own sentence (FleetDeviceState in fleet.schema.gql).
import {num} from "./numbers.js";

export const DEVICE_STATES = ["HEALTHY", "BEHIND", "FAILING", "SILENT"];

export const DEVICE_STATE = {
  HEALTHY: {label: "Healthy", tone: "ok", meaning: ""},
  BEHIND: {label: "Behind", tone: "info", meaning: "Unsent changes and no successful push for an hour."},
  FAILING: {label: "Failing", tone: "crit", meaning: "It holds changes it has stopped retrying."},
  SILENT: {label: "Silent", tone: "warn", meaning: "No report for three days."},
};

export const THRESHOLDS_NOTE = "The admin API sets each state. Its thresholds are working values, not agreed policy.";

// A state this build does not know is shown by its own name, never folded into a known one.
export function deviceState(state) {
  if (DEVICE_STATE[state]) return DEVICE_STATE[state];
  const words = String(state || "unknown").toLowerCase().replace(/_/g, " ");
  return {label: words.charAt(0).toUpperCase() + words.slice(1), tone: "idle", meaning: ""};
}
export const deviceRowTone = state => (state === "FAILING" ? "crit" : state === "BEHIND" || state === "SILENT" ? "warn" : null);

export const EMPTY_DEVICE_FILTER = {state: "", clinicId: "", appVersion: ""};

// The numbers the API returns for one organization. Nothing here is estimated.
export function syncKpis(s) {
  return [
    {label: "Devices", value: num(s.devices), sub: s.devices ? `${num(s.healthy)} healthy` : "none has reported yet", tone: "idle"},
    {label: "Failing", value: num(s.failing), sub: "hold changes they stopped retrying", tone: s.failing ? "crit" : "idle"},
    {label: "Silent", value: num(s.silent), sub: "no report for three days", tone: s.silent ? "warn" : "idle"},
    {label: "Behind", value: num(s.behind), sub: "unsent changes, no push for an hour", tone: s.behind ? "info" : "idle"},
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
