// jobs.repository.js — everything that runs on a clock: each job with its state, and the record of each run.
// The admin API in api mode; jobs.sample.js in sample mode.
import {adminApi, isSampleMode} from "../../../shared/infrastructure/adminApi.js";
import {cleanFilter, pageInput, toPage} from "../../../shared/infrastructure/paging.js";
import {sampleJobs} from "./jobs.sample.js";

const RUN_FIELDS = "id jobName status startedAt finishedAt durationMs recordsProcessed recordsFailed errorMessage";
export const JOBS_QUERY = `query FleetJobs {
  jobs { name schedule state lastRun { ${RUN_FIELDS} } lastSuccessAt runsLast24h failuresLast24h }
}`;
export const JOB_RUNS_QUERY = `query FleetJobRuns($filter: FleetJobRunFilter, $page: FleetPageInput) {
  jobRuns(filter: $filter, page: $page) { items { ${RUN_FIELDS} } nextCursor }
}`;

const count = n => (typeof n === "number" ? n : null);

export const mapJobRun = r => ({
  id: r.id, job: r.jobName, status: r.status, startedAt: r.startedAt, finishedAt: r.finishedAt || null,
  durationMs: count(r.durationMs), processed: count(r.recordsProcessed), failed: count(r.recordsFailed), error: r.errorMessage || "",
});

export const mapJob = j => ({
  name: j.name, schedule: j.schedule, state: j.state, lastRun: j.lastRun ? mapJobRun(j.lastRun) : null,
  lastSuccessAt: j.lastSuccessAt || null, runs24h: j.runsLast24h, failures24h: j.failuresLast24h,
});

export const jobsRepository = {
  load: async () => (isSampleMode() ? sampleJobs() : {source: "api", jobs: (await adminApi.query(JOBS_QUERY)).jobs.map(mapJob)}),
  // filter: {jobName, status}. An empty filter is not sent.
  runs: async (filter, cursor, limit = 25) => {
    const clean = cleanFilter(filter || {}, ["jobName", "status"]);
    const variables = {page: pageInput(cursor, limit)};
    if (Object.keys(clean).length) variables.filter = clean;
    return toPage((await adminApi.query(JOB_RUNS_QUERY, variables)).jobRuns, mapJobRun);
  },
};
