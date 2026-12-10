// useHealth.js — the page's use case: SLOs with their state worked out, orgs worst first.
import {healthRepository} from "../infrastructure/health.repository.js";
import {budgetLeft, sloTone, sloLabel, worstFirst} from "../domain/health.rules.js";

export function useHealth() {
  const {ORGS, SERVICES, SLOS, DATABASE} = healthRepository.load();
  const slos = SLOS.map(s => ({...s, budget: budgetLeft(s), tone: sloTone(s), label: sloLabel(s)}));
  const breached = slos.filter(s => s.tone === "crit");
  const kpis = [
    {label: "Uptime 30d", value: "99.94", unit: "%", sub: "objective 99.90 · met", tone: "ok"},
    {label: "Error budget left", value: String(slos[0].budget), unit: "%", sub: "API availability · 30 days", tone: slos[0].tone},
    {label: "p95 API latency", value: "268", unit: "ms", sub: "objective 400 ms", tone: "ok"},
    {label: "SLOs breached", value: String(breached.length), sub: breached.map(s => s.name.toLowerCase()).join(" · "), tone: breached.length ? "crit" : "ok", pulse: breached.length > 0},
    {label: "Database CPU", value: "41", unit: "%", sub: "pg-prod-02 · last hour", tone: "ok"},
    {label: "Connections", value: "38", sub: "of 180 · 0 pinned", tone: "ok"},
  ];
  return {kpis, slos, orgs: worstFirst(ORGS).slice(0, 8), services: SERVICES, database: DATABASE};
}
