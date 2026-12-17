// usage.rules.js — how a row of usage becomes a state against the earlier plan design (sample mode), and the totals
// of what the admin API counted (api mode). No React, no data access.
import {quotaTone} from "../../../shared/domain/quota.js";
import {num} from "../../../shared/domain/numbers.js";
import {storageLabel} from "../../../shared/domain/commercial.js";

export const METERS = [
  {key: "seats", label: "Seats"},
  {key: "storage", label: "Storage GB"},
  {key: "sms", label: "SMS 30d"},
  {key: "wa", label: "WhatsApp 30d"},
];

const RANK = {ok: 0, warn: 1, crit: 2};

export const meterTones = (used, limits) =>
  Object.fromEntries(METERS.map(m => [m.key, quotaTone(used[m.key], limits[m.key])]));

export const usageState = tones => {
  const worst = Object.values(tones).reduce((a, t) => (RANK[t] > RANK[a] ? t : a), "ok");
  return {tone: worst, label: {ok: "Within plan", warn: "Near limit", crit: "Over limit"}[worst]};
};

// ---- Api mode ----
export const NO_SENDER = "Nothing sends SMS or WhatsApp yet, so those counts stay at zero until a sender exists.";

export function usageKpis(rows) {
  const sum = key => rows.reduce((a, r) => a + (r[key] || 0), 0);
  return [
    {label: "Organizations", value: num(rows.length), sub: "built and not deleted", tone: "idle"},
    {label: "Active clinics", value: num(sum("activeClinics")), sub: "across them", tone: "idle"},
    {label: "Seats", value: num(sum("seats")), sub: "active people with a sign-in", tone: "idle"},
    {label: "Storage", value: storageLabel(sum("storageBytes")), sub: "recorded on documents", tone: "idle"},
    {label: "Emails this month", value: num(sum("emails")), sub: "sent", tone: "idle"},
    {label: "SMS this month", value: num(sum("sms")), sub: "no sender exists yet", tone: "idle"},
    {label: "WhatsApp this month", value: num(sum("whatsapp")), sub: "no sender exists yet", tone: "idle"},
  ];
}

export const usageFacts = u => [
  ["Active clinics", num(u.activeClinics)], ["Seats", num(u.seats)], ["Storage", storageLabel(u.storageBytes)],
  ["Emails this month", num(u.emails)], ["SMS this month", num(u.sms)], ["WhatsApp this month", num(u.whatsapp)],
];
