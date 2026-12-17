// flags.rules.js — what state a flag is in. No React, no data access.
import {resolveFlag} from "../../../shared/domain/controls.js";

// Sample mode: the design's flag list.
export const rolloutPct = flag => Math.round((flag.on / flag.of) * 100);

export const flagStatus = flag => {
  if (flag.kind === "kill switch") return {id: "kill", label: "Kill switch", tone: "idle"};
  if (flag.on === 0) return {id: "off", label: "Off", tone: "idle"};
  if (flag.on === flag.of) return flag.stale ? {id: "stale", label: "Stale", tone: "warn"} : {id: "on", label: "On for all", tone: "ok"};
  return {id: "rolling", label: "Rolling out", tone: "info"};
};

export const flagFilters = flags => ({
  all: flags,
  rolling: flags.filter(f => flagStatus(f).id === "rolling"),
  overrides: flags.filter(f => f.overrides > 0),
  stale: flags.filter(f => flagStatus(f).id === "stale"),
});

// Api mode: a flag as the admin API counts it, over the organizations that are live, being set up or suspended.
export function liveFlagState(flag) {
  if (flag.archived) return {id: "archived", label: "Archived", tone: "idle"};
  if (flag.organizationCount === 0) return {id: "none", label: "No organizations", tone: "idle"};
  if (flag.enabledCount === 0) return {id: "off", label: "Off for all", tone: "idle"};
  if (flag.enabledCount === flag.organizationCount) return {id: "on", label: "On for all", tone: "ok"};
  return {id: "some", label: "On for some", tone: "info"};
}

export function liveFlagChips(flags) {
  const n = test => flags.filter(test).length;
  const chips = [
    {id: "all", label: "All", n: flags.length},
    {id: "some", label: "On for some", n: n(f => liveFlagState(f).id === "some")},
    {id: "overrides", label: "Has overrides", n: n(f => f.overrides.length > 0), accent: true},
  ];
  if (flags.some(f => f.archived)) chips.push({id: "archived", label: "Archived", n: n(f => f.archived)});
  return chips;
}
export function filterFlags(flags, id) {
  if (id === "all") return flags;
  if (id === "archived") return flags.filter(f => f.archived);
  const active = flags.filter(f => !f.archived);
  if (id === "some") return active.filter(f => liveFlagState(f).id === "some");
  return active.filter(f => f.overrides.length > 0);
}

export function liveFlagKpis(flags) {
  const active = flags.filter(f => !f.archived);
  const overrides = active.reduce((a, f) => a + f.overrides.length, 0);
  return [
    {label: "Flags", value: String(active.length), sub: `${active.filter(f => f.kind === "KILL_SWITCH").length} kill switches`, tone: "idle"},
    {label: "On for some", value: String(active.filter(f => liveFlagState(f).id === "some").length), sub: "by ring or override", tone: "info"},
    {label: "Rolled out by ring", value: String(active.filter(f => f.rolloutRing != null).length), sub: "rings decide them", tone: "idle"},
    {label: "Overrides", value: String(overrides), sub: `on ${active.filter(f => f.overrides.length).length} flags`, tone: "idle"},
  ];
}

// The organizations an override can be set for: not deleted, and without one on this flag already.
export const overrideChoices = (orgs, flag) => orgs.filter(o => o.status !== "DELETED" && !flag.overrides.some(x => x.organizationId === o.id));

// What an organization gets, in words, for the flag's detail.
export const resolvedWords = (flag, org) => {
  const r = resolveFlag(flag, org);
  return `${r.on ? "On" : "Off"} for ${org.name}`;
};

export const replaceFlag = (list, flag) => (list.some(f => f.key === flag.key) ? list.map(f => (f.key === flag.key ? flag : f)) : [...list, flag].sort((a, b) => (a.archived - b.archived) || a.key.localeCompare(b.key)));

// The change the edit form asks for: only what differs from the flag. Null when nothing does.
export function flagChange(flag, form) {
  const change = {};
  const description = String(form.description || "").trim();
  if (description && description !== flag.description) change.description = description;
  const def = form.defaultEnabled === "on";
  if (def !== flag.defaultEnabled) change.defaultEnabled = def;
  const ring = form.rolloutRing === "" ? null : Number(form.rolloutRing);
  if (ring !== flag.rolloutRing) change.rolloutRing = ring == null ? -1 : ring;
  return Object.keys(change).length ? change : null;
}

export const EMPTY_NEW_FLAG = {key: "", description: "", kind: "RELEASE", defaultEnabled: "off", rolloutRing: ""};
export const toFlagInput = form => ({
  key: String(form.key || "").trim(), description: String(form.description || "").trim(), kind: form.kind,
  defaultEnabled: form.defaultEnabled === "on", rolloutRing: form.rolloutRing === "" ? null : Number(form.rolloutRing),
});
