// sync.rules.js — rules for device sync and the server queues. No React, no data access.
import {num} from "../../../shared/domain/numbers.js";

// ---- Sample mode: the design's device filters ----
export const STALE_AFTER_HOURS = 24;

export const deviceFilters = devices => ({
  all: devices,
  attention: devices.filter(d => d.tone !== "ok"),
  failing: devices.filter(d => d.failed > 0),
  stale: devices.filter(d => d.state === "Stale"),
  outdated: devices.filter(d => d.state === "Outdated app"),
});

// ---- The admin API: server queues ----
// The API contract's own rule: a dead-letter message failed every retry, and anything above zero needs a person.
export const queueRowTone = queue => (queue.deadLetter > 0 ? "crit" : null);

// One line for the card head, from the rows the API returned. Nothing is said when the queues could not be read.
export function queuesCaption(reading) {
  if (!reading.available) return "";
  const dead = reading.queues.reduce((a, q) => a + q.deadLetter, 0);
  const waiting = reading.queues.reduce((a, q) => a + q.waiting, 0);
  return `${num(reading.queues.length)} ${reading.queues.length === 1 ? "queue" : "queues"} · ${num(waiting)} waiting · ${num(dead)} dead letter`;
}
