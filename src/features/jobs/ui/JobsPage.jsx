// JobsPage.jsx — Scheduled jobs: everything that runs on a clock. Against the admin API: each job's state and
// the record of each run. In sample mode: the design's list (JobsSample.jsx).
import React from "react";
import {C, FI, btnLine, btnInk, FleetShell, Remote} from "../../../shared/ui/index.js";
import {useJobs, sampleJobsView} from "../application/useJobs.js";
import {JobsSample} from "./JobsSample.jsx";
import {JobsLive} from "./JobsLive.jsx";

export default function JobsPage() {
  const remote = useJobs();
  const live = !!remote.data && remote.data.source === "api";
  const sample = !!remote.data && remote.data.source === "sample";
  return (
    <FleetShell
      active="jobs"
      wired
      title="Scheduled jobs"
      caption="Everything that runs on a clock · one row per job, one record per run"
      updated={sample ? "Updated just now" : undefined}
      actions={live ? <button style={btnLine} onClick={remote.reload}><FI name="refresh" size={13} color={C.inkSoft}/>Refresh</button>
        : sample ? <button style={btnInk}><FI name="refresh" size={13} color={C.card}/>Refresh</button> : null}
    >
      <Remote remote={remote} what="scheduled jobs">{page => (page.source === "api" ? <JobsLive jobs={page.jobs}/> : <JobsSample {...sampleJobsView(page)}/>)}</Remote>
    </FleetShell>
  );
}
