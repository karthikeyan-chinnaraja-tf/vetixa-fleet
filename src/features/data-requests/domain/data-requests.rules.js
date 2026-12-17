// data-requests.rules.js — kinds and states of a data request. No React, no data access.
import {dayBoundary} from "../../../shared/domain/time.js";

export const REQUEST_KIND = {
  export: {label: "Export", tone: "info"},
  delete: {label: "Delete", tone: "crit"},
  correct: {label: "Correct", tone: "idle"},
  offboard: {label: "Org offboarding", tone: "warn"},
};

export const REQUEST_STATE = {
  new: {label: "New", tone: "info"},
  verifying: {label: "Verifying", tone: "warn"},
  working: {label: "In progress", tone: "info"},
  waiting: {label: "Waiting on clinic", tone: "idle"},
  done: {label: "Done", tone: "ok"},
};

export const isOpen = request => request.state !== "done";
export const requestFilters = list => ({
  open: list.filter(isOpen),
  done: list.filter(r => r.state === "done"),
  all: list,
});

// ---- Api mode ----

export const LIVE_KIND = {
  EXPORT: {label: "Export", tone: "info"},
  DELETE: {label: "Delete", tone: "crit"},
  CORRECT: {label: "Correct", tone: "idle"},
  OFFBOARD: {label: "Offboard", tone: "warn"},
};
export const liveKind = kind => LIVE_KIND[kind] || {label: String(kind || "Unknown"), tone: "idle"};
export const LIVE_STATUS = {
  RECEIVED: {label: "Received", tone: "info"},
  VERIFYING: {label: "Verifying", tone: "warn"},
  WORKING: {label: "In progress", tone: "info"},
  DONE: {label: "Done", tone: "ok"},
  REFUSED: {label: "Refused", tone: "idle"},
};
export const STATUS_ORDER = ["RECEIVED", "VERIFYING", "WORKING", "DONE", "REFUSED"];
export const liveStatus = status => LIVE_STATUS[status] || {label: String(status || "Unknown"), tone: "idle"};
export const CLOSING = ["DONE", "REFUSED"];
export const isClosed = r => !!r.closedAt || CLOSING.includes(r.status);

export function requestChips(list) {
  const n = test => list.filter(test).length;
  return [
    {id: "open", label: "Open", n: n(r => !isClosed(r))},
    {id: "overdue", label: "Overdue", n: n(r => r.overdue), accent: true},
    {id: "DONE", label: "Done", n: n(r => r.status === "DONE")},
    {id: "REFUSED", label: "Refused", n: n(r => r.status === "REFUSED")},
    {id: "all", label: "All", n: list.length},
  ];
}
export function filterRequests(list, id) {
  if (id === "open") return list.filter(r => !isClosed(r));
  if (id === "overdue") return list.filter(r => r.overdue);
  if (id === "all") return list;
  return list.filter(r => r.status === id);
}
export function requestKpis(list) {
  const open = list.filter(r => !isClosed(r));
  const overdue = list.filter(r => r.overdue).length;
  return [
    {label: "Open requests", value: String(open.length), sub: open.length ? STATUS_ORDER.slice(0, 3).map(s => `${open.filter(r => r.status === s).length} ${LIVE_STATUS[s].label.toLowerCase()}`).join(" · ") : "nothing waiting", tone: open.length ? "info" : "idle"},
    {label: "Overdue", value: String(overdue), sub: "past due and not closed", tone: overdue ? "crit" : "ok"},
    {label: "Done", value: String(list.filter(r => r.status === "DONE").length), sub: "closed as done", tone: "idle"},
    {label: "Refused", value: String(list.filter(r => r.status === "REFUSED").length), sub: "closed as refused", tone: "idle"},
  ];
}

// When it is due, in words, from the viewer's clock. The API decides overdue; this only says how far.
export function dueWords(r, now = Date.now()) {
  if (isClosed(r)) return "closed";
  const days = Math.floor((Date.parse(r.dueAt) - now) / 86400000);
  if (Number.isNaN(days)) return "";
  if (r.overdue) return days >= -1 ? "overdue" : `${-days} days overdue`;
  if (days < 1) return "due within a day";
  return `due in ${days} days`;
}

// Where an open request can go next: any other status. A closed one goes nowhere.
export const nextStatuses = r => (isClosed(r) ? [] : STATUS_ORDER.filter(s => s !== r.status));

// A subject or "requested by" must never carry contact details. Names cannot be spotted, so the form says so too.
export function contactProblem(text) {
  const t = String(text || "");
  if (/[^\s@]+@[^\s@]+\.[^\s@]+/.test(t)) return "That looks like an email address. Never type contact details here.";
  if (/(?:\d[\s-]?){10,}/.test(t)) return "That looks like a phone number. Never type contact details here.";
  return null;
}

const pad = n => String(n).padStart(2, "0");
export const today = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const emptyRequest = () => ({organizationId: "", kind: "EXPORT", subject: "", requestedBy: "", receivedDay: today(), dueDay: "", note: ""});

export function requestProblems(form) {
  const p = {};
  const len = (key, min, max, message) => { const n = String(form[key] || "").trim().length; if (n < min || n > max) p[key] = message; };
  if (!form.organizationId) p.organizationId = "Choose the organization.";
  len("subject", 3, 200, "Say what it is about in 3 to 200 characters.");
  if (!p.subject && contactProblem(form.subject)) p.subject = contactProblem(form.subject);
  len("requestedBy", 3, 200, "Say who asked, by role, in 3 to 200 characters.");
  if (!p.requestedBy && contactProblem(form.requestedBy)) p.requestedBy = contactProblem(form.requestedBy);
  if (!dayBoundary(form.receivedDay)) p.receivedDay = "Pick the day it was received.";
  if (!dayBoundary(form.dueDay, true)) p.dueDay = "Pick the day it is due.";
  else if (dayBoundary(form.receivedDay) && form.dueDay < form.receivedDay) p.dueDay = "The due day cannot be before the day it was received.";
  if (String(form.note || "").trim().length > 1000) p.note = "Keep the note under 1,000 characters.";
  return p;
}

// Received at the start of its day and due at the end of its day, both in the viewer's time zone.
export function toDataRequestInput(form) {
  const input = {
    organizationId: form.organizationId, kind: form.kind, subject: form.subject.trim(), requestedBy: form.requestedBy.trim(),
    receivedAt: dayBoundary(form.receivedDay), dueAt: dayBoundary(form.dueDay, true),
  };
  if (form.note && form.note.trim()) input.note = form.note.trim();
  return input;
}

export const replaceRequest = (list, r) => (list.some(x => x.id === r.id) ? list.map(x => (x.id === r.id ? r : x)) : [r, ...list]);
