// health.rules.js — SLO arithmetic. No React, no data access.
export const budgetLeft = slo => {
  const allowed = 100 - slo.target;
  const spent = 100 - slo.actual;
  return Math.max(0, Math.round((1 - spent / allowed) * 100));
};

export const sloTone = slo => (slo.actual < slo.target ? "crit" : budgetLeft(slo) < 25 ? "warn" : "ok");
export const sloLabel = slo => ({crit: "Breached", warn: "At risk", ok: "Met"}[sloTone(slo)]);
export const worstFirst = orgs => orgs.filter(o => o.uptime != null).sort((a, b) => a.uptime - b.uptime);
