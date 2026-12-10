// useAdoption.js — works out each org's state and puts the quiet ones first.
import {adoptionRepository} from "../infrastructure/adoption.repository.js";
import {FEATURES, activeShare, adoptionState} from "../domain/adoption.rules.js";

export function useAdoption() {
  const {orgs, FEATURE_USE} = adoptionRepository.load();
  const rows = orgs.map(o => ({...o, share: activeShare(o), state: adoptionState(o)})).sort((a, b) => a.trend - b.trend);
  const quiet = rows.filter(r => r.state.tone !== "ok");
  const kpis = [
    {label: "Weekly active staff", value: rows.reduce((a, r) => a + r.wau, 0).toLocaleString(), sub: "across the orgs shown", tone: "idle"},
    {label: "Visits per day", value: rows.reduce((a, r) => a + r.visits[r.visits.length - 1], 0).toLocaleString(), sub: "yesterday", tone: "idle"},
    {label: "Going quiet", value: String(quiet.length), sub: "falling use or few active staff", tone: "warn"},
    {label: "Using billing", value: "52", unit: "%", sub: "of orgs · newest module", tone: "info"},
  ];
  return {rows, quiet, kpis, features: FEATURES.map((name, i) => ({name, pct: FEATURE_USE[i]}))};
}
