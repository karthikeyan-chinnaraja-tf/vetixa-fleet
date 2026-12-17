// JobsLive.jsx — the jobs and their runs as the admin API returns them. The API sets each job's state.
// Next run times, pausing and "run now" are not in the API, so they are not on this page.
import React from "react";
import {C, Pill, Card, CardHead, Mono, KpiStrip, FilterChips, Rows, NoteBox, SelectField, PagedBody, Elsewhere, FI, btnSm, btnXs} from "../../../shared/ui/index.js";
import {formatDateTime, timeAgo} from "../../../shared/domain/time.js";
import {num} from "../../../shared/domain/numbers.js";
import {useJobRuns} from "../application/useJobs.js";
import {JOB_STATE, RUN_STATUS, jobState, runStatus, isUnhealthy, jobRowTone, filterJobs, jobChips, jobKpis, describeSchedule, formatDuration, EMPTY_RUN_FILTER} from "../domain/jobs.rules.js";

const JOB_GRID = "minmax(150px,1.2fr) 88px minmax(170px,1.4fr) minmax(120px,1fr) 96px 58px 64px";
const RUN_GRID = "118px minmax(150px,1.3fr) 96px 104px 92px 92px";

const Quiet = ({children}) => <span className="fl-nw" style={{fontSize: 11, color: C.muted, minWidth: 0}}>{children}</span>;
const Ago = ({iso}) => (iso ? <span className="fl-nw" title={formatDateTime(iso)} style={{minWidth: 0}}><Mono size={10.5} color={C.muted}>{timeAgo(iso)}</Mono></span> : <Quiet>Never</Quiet>);
const took = run => formatDuration(run.durationMs) || (run.status === "RUNNING" ? "still running" : "duration not recorded");

function Schedule({expression}) {
  const plain = describeSchedule(expression);
  return (
    <div style={{minWidth: 0}}>
      {plain && <div className="fl-nw" title={plain} style={{fontSize: 12, fontWeight: 600}}>{plain}</div>}
      <div className="fl-nw" title={expression}><Mono size={10.5} color={plain ? C.muted : C.inkSoft}>{expression}</Mono></div>
    </div>
  );
}

function JobsCard({jobs, onSeeRuns}) {
  const [chip, setChip] = React.useState("all");
  const rows = filterJobs(jobs, chip);
  return (
    <Card>
      <CardHead icon="clock" title="Jobs" caption="The state comes from the admin API · cron times are UTC"/>
      <FilterChips chips={jobChips(jobs)} value={chip} onChange={setChip}/>
      {rows.length === 0 && <div style={{padding: "12px 14px", fontSize: 12, color: C.muted}}>{jobs.length ? "No job is in this state." : "The admin API reports no scheduled jobs."}</div>}
      {rows.length > 0 && (
        <Rows grid={JOB_GRID} items={rows} keyOf={j => j.name} tone={jobRowTone}
          cols={[{label: "Job"}, {label: "State"}, {label: "Schedule"}, {label: "Last run"}, {label: "Last success"}, {label: "Runs 24h", right: true}, {label: "Failed 24h", right: true}]}
          cells={j => [
            <span className="fl-nw" title={j.name} style={{minWidth: 0}}><Mono size={11.5} color={C.ink} weight={600}>{j.name}</Mono></span>,
            <Pill tone={jobState(j.state).tone} dot={false}>{jobState(j.state).label}</Pill>,
            <Schedule expression={j.schedule}/>,
            j.lastRun ? (
              <div style={{minWidth: 0, display: "flex", flexDirection: "column"}}>
                <Ago iso={j.lastRun.startedAt}/>
                <span className="fl-nw" style={{fontSize: 10.5, color: C.muted}}>{runStatus(j.lastRun.status).label.toLowerCase()} · {took(j.lastRun)}</span>
              </div>
            ) : <Quiet>Never</Quiet>,
            <Ago iso={j.lastSuccessAt}/>,
            <Mono size={12} color={C.inkSoft}>{num(j.runs24h)}</Mono>,
            <Mono size={12} color={j.failures24h ? C.redInk : C.muted} weight={j.failures24h ? 600 : 500}>{num(j.failures24h)}</Mono>,
          ]}
          sub={j => {
            const error = j.lastRun ? j.lastRun.error : "";
            const note = error || jobState(j.state).meaning || (j.lastRun ? "" : "No run has been recorded for this job.");
            if (!note && !isUnhealthy(j)) return null;
            return (
              <div style={{display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap"}}>
                <span style={{flex: "1 1 200px", minWidth: 0, fontSize: 11, color: error ? C.rust : C.inkSoft, lineHeight: 1.4, overflowWrap: "anywhere"}}>{note}</span>
                <button style={btnXs} onClick={() => onSeeRuns(j.name)}>See its runs</button>
              </div>
            );
          }}/>
      )}
    </Card>
  );
}

function RunsCard({jobs, filter, setFilter, anchor}) {
  const paged = useJobRuns(filter);
  const set = key => value => setFilter({...filter, [key]: value});
  const names = jobs.map(j => j.name);
  if (filter.jobName && !names.includes(filter.jobName)) names.unshift(filter.jobName);
  const filtered = !!(filter.jobName || filter.status);
  return (
    <div ref={anchor}>
      <Card>
        <CardHead icon="history" title="Runs" caption="One record per run, newest first"
          right={<button style={btnSm} onClick={paged.reload}><FI name="refresh" size={12} color={C.inkSoft}/>Refresh</button>}/>
        <div style={{padding: "7px 12px", borderBottom: `1px solid ${C.line}`, display: "flex", alignItems: "center", gap: "7px 12px", flexWrap: "wrap"}}>
          <SelectField id="job-runs-job" label="Job" value={filter.jobName} onChange={set("jobName")} options={[{value: "", label: "All jobs"}, ...names.map(n => ({value: n, label: n}))]}/>
          <SelectField id="job-runs-status" label="Status" value={filter.status} onChange={set("status")}
            options={[{value: "", label: "Any"}, ...Object.keys(RUN_STATUS).map(s => ({value: s, label: RUN_STATUS[s].label}))]}/>
          {filtered && <button style={btnSm} onClick={() => setFilter(EMPTY_RUN_FILTER)}>Clear</button>}
        </div>
        <PagedBody paged={paged} what="job runs" empty={filtered ? "No runs match these filters." : "No run has been recorded yet."}>
          {items => (
            <Rows grid={RUN_GRID} items={items} keyOf={r => r.id} tone={r => (r.status === "FAILED" ? "crit" : null)}
              cols={[{label: "Started"}, {label: "Job"}, {label: "Status"}, {label: "Took"}, {label: "Processed", right: true}, {label: "Failed", right: true}]}
              cells={r => [
                <span className="fl-nw"><Mono size={10.5} color={C.muted}>{formatDateTime(r.startedAt)}</Mono></span>,
                <span className="fl-nw" title={r.job} style={{minWidth: 0}}><Mono size={11} color={C.ink} weight={600}>{r.job}</Mono></span>,
                <Pill tone={runStatus(r.status).tone} dot={false}>{runStatus(r.status).label}</Pill>,
                <span className="fl-nw" style={{minWidth: 0}}><Mono size={10.5} color={C.muted}>{took(r)}</Mono></span>,
                r.processed == null ? <Quiet>Not recorded</Quiet> : <Mono size={12} color={C.inkSoft}>{num(r.processed)}</Mono>,
                r.failed == null ? <Quiet>Not recorded</Quiet> : <Mono size={12} color={r.failed ? C.redInk : C.muted} weight={r.failed ? 600 : 500}>{num(r.failed)}</Mono>,
              ]}
              sub={r => r.error && <div style={{fontSize: 11, color: C.rust, lineHeight: 1.4, overflowWrap: "anywhere"}}>{r.error}</div>}/>
          )}
        </PagedBody>
      </Card>
    </div>
  );
}

export function JobsLive({jobs}) {
  const [runFilter, setRunFilter] = React.useState(EMPTY_RUN_FILTER);
  const anchor = React.useRef(null);
  const seeRuns = jobName => {
    setRunFilter({jobName, status: ""});
    const el = anchor.current;
    if (el && typeof el.scrollIntoView === "function") el.scrollIntoView({block: "start"});
  };
  const explained = Object.values(JOB_STATE).filter(s => s.meaning);
  return (
    <React.Fragment>
      <KpiStrip items={jobKpis(jobs)} min={160}/>
      <div className="fl-cols">
        <div className="fl-main">
          <JobsCard jobs={jobs} onSeeRuns={seeRuns}/>
          <RunsCard jobs={jobs} filter={runFilter} setFilter={setRunFilter} anchor={anchor}/>
        </div>
        <div className="fl-rail">
          <Card>
            <CardHead icon="list" title="What the states mean" caption="Set by the admin API"/>
            <div style={{padding: "7px 12px 3px"}}>
              {explained.map(s => (
                <div key={s.label} style={{display: "flex", alignItems: "flex-start", gap: 9, padding: "3px 0"}}>
                  <span style={{flexShrink: 0, width: 62}}><Pill tone={s.tone} dot={false}>{s.label}</Pill></span>
                  <span style={{fontSize: 11.5, color: C.inkSoft, lineHeight: 1.45}}>{s.meaning}</span>
                </div>
              ))}
              <div style={{fontSize: 11.5, color: C.inkSoft, lineHeight: 1.45, padding: "5px 0 3px"}}>Needs a look counts jobs that failed, are late, are stuck or never ran.</div>
            </div>
            <NoteBox style={{marginTop: 5}}>Fleet shows the state the API reports and does not work it out again.</NoteBox>
          </Card>
          <Card>
            <CardHead icon="clock" title="Reading a schedule" caption="As deployed"/>
            <div style={{padding: "8px 12px 10px", fontSize: 11.5, color: C.inkSoft, lineHeight: 1.5}}>
              The plain words are read from the expression under them. Cron times are UTC. A schedule Fleet cannot read shows the expression only.
            </div>
          </Card>
          <Elsewhere>
            Fleet shows what each job last did. It cannot start, pause or re-run a job, and the API has no next run time. Alarms for a failed or late job are in CloudWatch.
          </Elsewhere>
        </div>
      </div>
    </React.Fragment>
  );
}
