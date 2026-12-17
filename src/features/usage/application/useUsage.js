// useUsage.js — the page's use cases: every organization's usage, and one organization counted again on request.
// Sample mode measures the earlier plan design instead.
import {useRemote} from "../../../shared/application/useRemote.js";
import {usageRepository} from "../infrastructure/usage.repository.js";
import {PLAN_LIMITS} from "../../../shared/domain/plans.js";
import {meterTones, usageState} from "../domain/usage.rules.js";

export const useUsage = () => useRemote(() => usageRepository.load(), []);
export const useOrganizationUsage = organizationId => useRemote(() => (organizationId ? usageRepository.organization(organizationId) : null), [organizationId]);

const sum = (rows, key) => rows.reduce((a, r) => a + r.used[key], 0);

// Sample mode only.
export function sampleUsageView({rows, TOPUPS}) {
  const orgs = rows.map(r => {
    const limits = PLAN_LIMITS[r.plan];
    const tones = meterTones(r.used, limits);
    return {...r, limits, tones, state: usageState(tones)};
  });
  const near = orgs.filter(o => o.state.tone === "warn").length;
  const over = orgs.filter(o => o.state.tone === "crit").length;
  const kpis = [
    {label: "Near a limit", value: String(near), sub: "at 80% or more of any quota", tone: near ? "warn" : "ok"},
    {label: "Over a limit", value: String(over), sub: "messages or storage", tone: over ? "crit" : "ok", pulse: over > 0},
    {label: "Seats in use", value: sum(orgs, "seats").toLocaleString(), sub: "across the orgs shown", tone: "idle"},
    {label: "Storage used", value: Math.round(sum(orgs, "storage")).toLocaleString(), unit: "GB", sub: "files and attachments in S3", tone: "idle"},
    {label: "SMS 30d", value: sum(orgs, "sms").toLocaleString(), sub: "all orgs", tone: "idle"},
    {label: "WhatsApp 30d", value: sum(orgs, "wa").toLocaleString(), sub: "all orgs", tone: "idle"},
  ];
  const sets = {all: orgs, warn: orgs.filter(o => o.state.tone === "warn"), crit: orgs.filter(o => o.state.tone === "crit")};
  return {kpis, sets, topups: TOPUPS, plans: PLAN_LIMITS};
}
