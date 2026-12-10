// usage.rules.js — how a row of usage becomes a state. No React, no data access.
import {quotaTone} from "../../../shared/domain/quota.js";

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
