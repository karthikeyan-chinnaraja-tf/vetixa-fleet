// useJobs.js — jobs, their filter sets and the headline numbers.
import {jobsRepository} from "../infrastructure/jobs.repository.js";
import {jobFilters} from "../domain/jobs.rules.js";

export function useJobs() {
  const {JOBS, NEXT} = jobsRepository.load();
  const sets = jobFilters(JOBS);
  const count = r => JOBS.filter(j => j.result === r).length;
  const kpis = [
    {label: "Scheduled jobs", value: String(JOBS.length), sub: "EventBridge rules to Lambda", tone: "idle"},
    {label: "Failed last run", value: String(count("failed")), sub: "dunning-reminders", tone: "crit", pulse: true},
    {label: "Partial", value: String(count("partial")), sub: "nightly-schema-dump", tone: "warn"},
    {label: "Late", value: String(count("late")), sub: "missed its schedule", tone: "warn"},
    {label: "Running now", value: String(count("running")), sub: "usage-rollup", tone: "info"},
  ];
  return {sets, kpis, next: NEXT};
}
