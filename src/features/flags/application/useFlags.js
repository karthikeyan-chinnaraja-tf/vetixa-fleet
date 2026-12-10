// useFlags.js — flags with their status, the filter sets and the headline numbers.
import {flagsRepository} from "../infrastructure/flags.repository.js";
import {flagStatus, flagFilters, rolloutPct} from "../domain/flags.rules.js";

export function useFlags() {
  const {FLAG_LIST, FLAG_DETAIL} = flagsRepository.load();
  const flags = FLAG_LIST.map(f => ({...f, status: flagStatus(f), pct: rolloutPct(f)}));
  const sets = flagFilters(flags);
  const kpis = [
    {label: "Flags", value: String(flags.length), sub: "2 kill switches", tone: "idle"},
    {label: "Rolling out", value: String(sets.rolling.length), sub: "on for some orgs", tone: "info"},
    {label: "Org overrides", value: String(flags.reduce((a, f) => a + f.overrides, 0)), sub: `on ${sets.overrides.length} flags`, tone: "idle"},
    {label: "Stale", value: String(sets.stale.length), sub: "on for all for months · remove from code", tone: sets.stale.length ? "warn" : "ok"},
  ];
  return {flags, sets, kpis, detail: FLAG_DETAIL};
}
