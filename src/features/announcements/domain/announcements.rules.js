// announcements.rules.js — kinds and states of a notice. No React, no data access.
export const KIND = {
  maintenance: {label: "Maintenance", tone: "warn"},
  whatsnew: {label: "What's new", tone: "info"},
  billing: {label: "Billing", tone: "idle"},
  notice: {label: "Notice", tone: "idle"},
};

export const STATE = {
  live: {label: "Live", tone: "ok"},
  scheduled: {label: "Scheduled", tone: "info"},
  draft: {label: "Draft", tone: "idle"},
  ended: {label: "Ended", tone: "idle"},
};

export const announcementFilters = list => ({
  all: list,
  live: list.filter(a => a.state === "live"),
  scheduled: list.filter(a => a.state === "scheduled"),
  draft: list.filter(a => a.state === "draft"),
  ended: list.filter(a => a.state === "ended"),
});

// ---- Api mode ----
export const LIVE_KIND = {
  MAINTENANCE: {label: "Maintenance", tone: "warn"},
  WHATS_NEW: {label: "What's new", tone: "info"},
  NOTICE: {label: "Notice", tone: "idle"},
  BILLING: {label: "Billing", tone: "idle"},
};
export const liveKind = kind => LIVE_KIND[kind] || {label: String(kind || "Unknown"), tone: "idle"};

export const LIVE_STATUS = {
  DRAFT: {label: "Draft", tone: "idle", meaning: "Not shown. Only a draft can be changed."},
  SCHEDULED: {label: "Scheduled", tone: "info", meaning: "Published; its start is still ahead."},
  LIVE: {label: "Live", tone: "ok", meaning: "Shown now in the clinic apps it reaches."},
  ENDED: {label: "Ended", tone: "idle", meaning: "Published; its end has passed."},
  WITHDRAWN: {label: "Withdrawn", tone: "idle", meaning: "Taken down. It is not shown again."},
};
export const liveStatus = status => LIVE_STATUS[status] || {label: String(status || "Unknown"), tone: "idle", meaning: ""};
const STATUS_ORDER = ["LIVE", "SCHEDULED", "DRAFT", "ENDED", "WITHDRAWN"];
export function statusChips(list) {
  return [{id: "all", label: "All", n: list.length}, ...STATUS_ORDER.map(s => ({id: s, label: LIVE_STATUS[s].label, n: list.filter(a => a.status === s).length, accent: s === "LIVE"}))];
}
export const filterAnnouncements = (list, id) => (id === "all" ? list : list.filter(a => a.status === id));

export function announcementKpis(list) {
  const n = s => list.filter(a => a.status === s).length;
  return [
    {label: "Live now", value: String(n("LIVE")), sub: "shown in the clinic app", tone: n("LIVE") ? "ok" : "idle"},
    {label: "Scheduled", value: String(n("SCHEDULED")), sub: "published, start ahead", tone: n("SCHEDULED") ? "info" : "idle"},
    {label: "Drafts", value: String(n("DRAFT")), sub: "not shown", tone: "idle"},
    {label: "Ended or withdrawn", value: String(n("ENDED") + n("WITHDRAWN")), sub: "no longer shown", tone: "idle"},
  ];
}

// The clinic app's staff roles, as the admin API takes them. CLIENT never sees an announcement.
export const STAFF_ROLES = [
  {value: "PLATFORM_ADMIN", label: "Organization owner"}, {value: "CLINIC_ADMIN", label: "Clinic admin"}, {value: "MANAGER", label: "Manager"},
  {value: "VET", label: "Vet"}, {value: "TECHNICIAN", label: "Technician"}, {value: "GROOMER", label: "Groomer"}, {value: "RECEPTIONIST", label: "Receptionist"},
  {value: "FINANCE", label: "Finance"}, {value: "INVENTORY", label: "Inventory"}, {value: "SUPPORT", label: "Support"},
];
export const roleName = r => (STAFF_ROLES.find(x => x.value === r) || {label: r}).label;

// Who an announcement reaches. Empty lists and a null ring mean everyone.
export function audienceWords(a, orgs) {
  const name = id => ((orgs || []).find(o => o.id === id) || {}).name;
  const names = a.organizationIds.map(name);
  const who = a.organizationIds.length === 0 ? "Every organization"
    : names.every(Boolean) ? names.join(", ") : `${a.organizationIds.length} ${a.organizationIds.length === 1 ? "organization" : "organizations"}`;
  const ring = a.ring == null ? "every ring" : `ring ${a.ring}`;
  const roles = a.roles.length === 0 ? "every staff role" : a.roles.map(roleName).join(", ");
  return {who, ring, roles, line: `${who} · ${ring} · ${roles}`};
}

const pad = n => String(n).padStart(2, "0");
// A time for <input type="datetime-local">, in the viewer's own time zone, and back.
export function toLocalInput(iso) {
  const t = iso ? new Date(iso) : null;
  if (!t || Number.isNaN(t.getTime())) return "";
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}T${pad(t.getHours())}:${pad(t.getMinutes())}`;
}
export function fromLocalInput(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value || "");
  if (!m) return null;
  const t = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]));
  return Number.isNaN(t.getTime()) ? null : t.toISOString();
}

export const EMPTY_ANNOUNCEMENT = {kind: "NOTICE", title: "", body: "", organizationIds: [], ring: "", roles: [], startsAt: "", endsAt: ""};
export const toForm = a => ({kind: a.kind, title: a.title, body: a.body, organizationIds: [...a.organizationIds], ring: a.ring == null ? "" : String(a.ring), roles: [...a.roles], startsAt: toLocalInput(a.startsAt), endsAt: toLocalInput(a.endsAt)});

// What is wrong with the form, field by field. An empty object means it can be saved.
export function formProblems(form) {
  const p = {};
  const title = form.title.trim().length;
  const body = form.body.trim().length;
  if (title < 3 || title > 150) p.title = "A title of 3 to 150 characters.";
  if (body < 3 || body > 2000) p.body = "A message of 3 to 2,000 characters.";
  if (form.startsAt && !fromLocalInput(form.startsAt)) p.startsAt = "Pick a date and a time.";
  if (form.endsAt && !fromLocalInput(form.endsAt)) p.endsAt = "Pick a date and a time.";
  const s = fromLocalInput(form.startsAt);
  const e = fromLocalInput(form.endsAt);
  if (s && e && Date.parse(e) <= Date.parse(s)) p.endsAt = "The end must be after the start.";
  return p;
}

// Empty lists and a missing ring are sent as they are; the API reads them as everyone.
export const toAnnouncementInput = form => ({
  kind: form.kind, title: form.title.trim(), body: form.body.trim(), organizationIds: [...form.organizationIds],
  ring: form.ring === "" ? null : Number(form.ring), roles: [...form.roles], startsAt: fromLocalInput(form.startsAt), endsAt: fromLocalInput(form.endsAt),
});

// Why a draft cannot be published yet, or null. The API needs a start and an end, with the end still ahead.
export function publishProblem(a, now = Date.now()) {
  if (a.status !== "DRAFT") return "Only a draft can be published.";
  if (!a.startsAt || !a.endsAt) return "Set a start and an end before publishing.";
  if (Date.parse(a.endsAt) <= now) return "Its end has passed. Change the end first.";
  return null;
}
export const canWithdraw = a => a.status !== "WITHDRAWN";

export const replaceAnnouncement = (list, a) => (list.some(x => x.id === a.id) ? list.map(x => (x.id === a.id ? a : x)) : [a, ...list]);
