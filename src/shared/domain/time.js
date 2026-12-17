// time.js — how the API's timestamps (ISO 8601) read on screen. An empty string means there is nothing to show.
const parse = iso => {
  const t = typeof iso === "string" && iso ? Date.parse(iso) : NaN;
  return Number.isNaN(t) ? null : t;
};
const fmt = (options, timeZone) => new Intl.DateTimeFormat("en-GB", {...options, timeZone});

export function formatDate(iso, timeZone) {
  const t = parse(iso);
  return t == null ? "" : fmt({day: "2-digit", month: "short", year: "numeric"}, timeZone).format(t);
}

export function formatDateTime(iso, timeZone) {
  const t = parse(iso);
  if (t == null) return "";
  return `${formatDate(iso, timeZone)}, ${fmt({hour: "2-digit", minute: "2-digit", hour12: false}, timeZone).format(t)}`;
}

export function timeAgo(iso, now = Date.now(), timeZone) {
  const t = parse(iso);
  if (t == null) return "";
  const minutes = Math.floor((now - t) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  return formatDate(iso, timeZone);
}

// A date picked in a <input type="date"> as the start or the end of that day, in the viewer's own time zone.
export function dayBoundary(day, end) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day || "")) return null;
  const [y, m, d] = day.split("-").map(Number);
  const at = end ? new Date(y, m - 1, d, 23, 59, 59, 999) : new Date(y, m - 1, d, 0, 0, 0, 0);
  return Number.isNaN(at.getTime()) ? null : at.toISOString();
}

// A calendar day from the API (AWSDate, YYYY-MM-DD). It has no time zone, so it is read and shown as written.
const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
const dayTime = day => {
  const m = DAY.exec(day || "");
  if (!m) return null;
  const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return new Date(t).toISOString().slice(0, 10) === day ? t : null;
};
export const isDay = day => dayTime(day) != null;
export function formatDay(day) {
  const t = dayTime(day);
  return t == null ? "" : fmt({day: "2-digit", month: "short", year: "numeric"}, "UTC").format(t);
}
export function addDays(day, n) {
  const t = dayTime(day);
  return t == null ? null : new Date(t + n * 86400000).toISOString().slice(0, 10);
}
export const daysBetween = (from, to) => {
  const a = dayTime(from);
  const b = dayTime(to);
  return a == null || b == null ? null : Math.round((b - a) / 86400000);
};
// Today in the viewer's own calendar.
export function todayDay(d = new Date()) {
  const pad = n => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
