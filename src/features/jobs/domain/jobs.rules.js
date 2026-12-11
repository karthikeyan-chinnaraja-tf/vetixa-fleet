// jobs.rules.js — a job's state, its schedule in plain words, and how long a run took. No React, no data access.
import {num} from "../../../shared/domain/numbers.js";

// ---- Sample mode: results of a scheduled run in the design ----
export const RESULT = {
  ok: {label: "OK", tone: "ok"},
  partial: {label: "Partial", tone: "warn"},
  failed: {label: "Failed", tone: "crit"},
  running: {label: "Running", tone: "info"},
  late: {label: "Late", tone: "warn"},
  paused: {label: "Paused", tone: "idle"},
};

export const needsAttention = job => ["failed", "partial", "late"].includes(job.result);

export const jobFilters = jobs => ({
  all: jobs,
  attention: jobs.filter(needsAttention),
  running: jobs.filter(j => j.result === "running"),
  paused: jobs.filter(j => j.result === "paused"),
});

// ---- The admin API: the state is decided by the API. Fleet shows it and never works it out again. ----
// A meaning is the API contract's own sentence (FleetJobState in fleet.schema.gql); most states have none.
export const JOB_STATE = {
  OK: {label: "OK", tone: "ok", meaning: ""},
  RUNNING: {label: "Running", tone: "info", meaning: ""},
  FAILED: {label: "Failed", tone: "crit", meaning: ""},
  LATE: {label: "Late", tone: "warn", meaning: "No run started in twice the job's interval."},
  STUCK: {label: "Stuck", tone: "crit", meaning: "Still marked running long after its time limit."},
  NEVER_RAN: {label: "Never ran", tone: "warn", meaning: ""},
};
export const RUN_STATUS = {
  RUNNING: {label: "Running", tone: "info"},
  SUCCEEDED: {label: "Succeeded", tone: "ok"},
  FAILED: {label: "Failed", tone: "crit"},
};
const words = value => { const w = String(value || "unknown").toLowerCase().replace(/_/g, " "); return w.charAt(0).toUpperCase() + w.slice(1); };
// A state this build does not know is shown by its own name.
export const jobState = state => JOB_STATE[state] || {label: words(state), tone: "idle", meaning: ""};
export const runStatus = status => RUN_STATUS[status] || {label: words(status), tone: "idle"};

// The same four states the API counts as unhealthy in the fleet overview.
const UNHEALTHY = ["FAILED", "LATE", "STUCK", "NEVER_RAN"];
export const isUnhealthy = job => UNHEALTHY.includes(job.state);
export const jobRowTone = job => (job.state === "FAILED" || job.state === "STUCK" ? "crit" : isUnhealthy(job) ? "warn" : null);

export const filterJobs = (jobs, chip) => (chip === "attention" ? jobs.filter(isUnhealthy) : chip === "running" ? jobs.filter(j => j.state === "RUNNING") : jobs);
export const jobChips = jobs => [
  {id: "all", label: "All", n: jobs.length},
  {id: "attention", label: "Needs a look", n: jobs.filter(isUnhealthy).length, accent: true},
  {id: "running", label: "Running", n: jobs.filter(j => j.state === "RUNNING").length},
];

export function jobKpis(jobs) {
  const sum = key => jobs.reduce((a, j) => a + j[key], 0);
  const unhealthy = jobs.filter(isUnhealthy).length;
  const failures = sum("failures24h");
  return [
    {label: "Scheduled jobs", value: num(jobs.length), sub: "known to the admin API", tone: "idle"},
    {label: "Need a look", value: num(unhealthy), sub: "failed, late, stuck or never ran", tone: unhealthy ? "crit" : "idle"},
    {label: "Running now", value: num(jobs.filter(j => j.state === "RUNNING").length), sub: "by the state the API reports", tone: "idle"},
    {label: "Runs in 24 hours", value: num(sum("runs24h")), sub: "across all jobs", tone: "idle"},
    {label: "Failures in 24 hours", value: num(failures), sub: "across all jobs", tone: failures ? "crit" : "idle"},
  ];
}

export const EMPTY_RUN_FILTER = {jobName: "", status: ""};

// ---- A schedule expression in plain words. Cron times are UTC. "" means: show the expression only. ----
const two = n => String(n).padStart(2, "0");
const whole = (text, min, max) => {
  if (!/^\d+$/.test(text)) return null;
  const n = Number(text);
  return n >= min && n <= max ? n : null;
};
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DAY_CODES = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
// A day of the week by name, or by number where 1 is Sunday.
function weekday(text) {
  const byName = DAY_CODES.indexOf(String(text).toUpperCase());
  if (byName >= 0) return byName;
  const n = whole(text, 1, 7);
  return n == null ? null : n - 1;
}
const stepOf = (text, max) => {
  const m = /^(?:\*|0)\/(\d+)$/.exec(text);
  return m ? whole(m[1], 1, max) : null;
};

export function describeSchedule(expression) {
  const text = String(expression == null ? "" : expression).trim();
  const rate = /^rate\(\s*(\d+)\s+(minute|hour|day)s?\s*\)$/i.exec(text);
  if (rate) {
    const n = whole(rate[1], 1, Number.MAX_SAFE_INTEGER);
    const unit = rate[2].toLowerCase();
    return n == null ? "" : n === 1 ? `Every ${unit}` : `Every ${n} ${unit}s`;
  }
  const cron = /^cron\(\s*(.*?)\s*\)$/i.exec(text);
  if (!cron) return "";
  const fields = cron[1].split(/\s+/);
  if (fields.length !== 6) return "";
  const [min, hour, dayOfMonth, month, dayOfWeek, year] = fields;
  if (month !== "*" || year !== "*") return "";
  const everyDay = (dayOfMonth === "*" && dayOfWeek === "?") || (dayOfMonth === "?" && dayOfWeek === "*");

  if (hour === "*" && everyDay) {
    if (min === "*") return "Every minute";
    const everyMinutes = stepOf(min, 59);
    if (everyMinutes != null) return everyMinutes === 1 ? "Every minute" : `Every ${everyMinutes} minutes`;
  }
  const minute = whole(min, 0, 59);
  if (minute == null) return "";
  const everyHours = stepOf(hour, 23);
  if (everyDay && (hour === "*" || everyHours === 1)) return minute === 0 ? "Every hour, on the hour UTC" : `Every hour at ${minute} ${minute === 1 ? "minute" : "minutes"} past the hour UTC`;
  if (everyDay && everyHours != null) return `Every ${everyHours} hours, from 00:${two(minute)} UTC`;
  const h = whole(hour, 0, 23);
  if (h == null) return "";
  const at = `${two(h)}:${two(minute)} UTC`;
  if (everyDay) return `Every day at ${at}`;
  if (dayOfMonth === "?") {
    const one = weekday(dayOfWeek);
    if (one != null) return `Every ${DAY_NAMES[one]} at ${at}`;
    const range = /^([A-Za-z]{3}|\d)-([A-Za-z]{3}|\d)$/.exec(dayOfWeek);
    const from = range ? weekday(range[1]) : null;
    const to = range ? weekday(range[2]) : null;
    return from != null && to != null && from < to ? `${DAY_NAMES[from]} to ${DAY_NAMES[to]} at ${at}` : "";
  }
  if (dayOfWeek === "?") {
    const day = whole(dayOfMonth, 1, 31);
    return day == null ? "" : `On day ${day} of every month at ${at}`;
  }
  return "";
}

// How long a run took, from the API's milliseconds. "" when the API has no duration.
export function formatDuration(ms) {
  if (typeof ms !== "number" || !Number.isFinite(ms) || ms < 0) return "";
  if (ms < 1000) return `${Math.round(ms)} ms`;
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return seconds % 60 ? `${minutes} min ${seconds % 60} s` : `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return minutes % 60 ? `${hours} hr ${minutes % 60} min` : `${hours} hr`;
}
