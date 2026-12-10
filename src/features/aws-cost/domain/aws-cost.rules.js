// aws-cost.rules.js — margin arithmetic. No React, no data access.
export const COST_PARTS = [
  {key: "db", label: "Database"},
  {key: "compute", label: "API"},
  {key: "storage", label: "Storage"},
  {key: "messages", label: "Messages"},
];

export const totalCost = cost => COST_PARTS.reduce((a, p) => a + cost[p.key], 0);
export const marginPct = (price, cost) => Math.round(((price - cost) / price) * 100);
export const marginState = pct => (pct < 0 ? {tone: "crit", label: "Loss"} : pct < 40 ? {tone: "warn", label: "Thin"} : {tone: "ok", label: "Healthy"});
export const inr = amount => "₹" + Math.round(amount).toLocaleString("en-IN");
