// JobsSample.jsx — sample mode only: the design's job list, with next runs, pausing and notes the admin API does not have.
import React from "react";
import {C, Pill, Card, CardHead, Mono, KpiStrip, FilterChips, RuleList, Rows, Two, btnXs, RED} from "../../../shared/ui/index.js";
import {RESULT, needsAttention} from "../domain/jobs.rules.js";

const JB_GRID = "minmax(190px,1.8fr) 118px minmax(96px,0.9fr) 62px minmax(96px,0.9fr) 78px";

export function JobsSample({sets, kpis, next}) {
  const [filter, setFilter] = React.useState("all");
  return (
    <React.Fragment>
      <KpiStrip items={kpis}/>
      <div className="fl-cols">
        <div className="fl-main">
          <Card>
            <CardHead icon="clock" title="Jobs" caption="Times in IST"/>
            <FilterChips value={filter} onChange={setFilter} chips={[
              {id: "all", label: "All", n: sets.all.length},
              {id: "attention", label: "Needs attention", n: sets.attention.length, accent: true},
              {id: "running", label: "Running", n: sets.running.length},
              {id: "paused", label: "Paused", n: sets.paused.length},
            ]}/>
            <Rows grid={JB_GRID} items={sets[filter]} keyOf={j => j.id}
              cols={[{label: "Job"}, {label: "Schedule"}, {label: "Last run"}, {label: "Took", right: true}, {label: "Next run"}, {label: "Result", right: true}]}
              tone={j => (j.result === "failed" ? "crit" : needsAttention(j) ? "warn" : null)}
              cells={j => [
                <Two a={j.id} b={j.what} mono/>,
                <Mono size={10.5} color={C.inkSoft}>{j.every}</Mono>,
                <Mono size={10.5} color={C.muted}>{j.last}</Mono>,
                <Mono size={10.5} color={C.muted}>{j.took}</Mono>,
                <Mono size={10.5} color={j.next === "overdue" ? RED : C.muted}>{j.next}</Mono>,
                <Pill tone={RESULT[j.result].tone} dot={false} >{RESULT[j.result].label}</Pill>,
              ]}
              sub={j => (j.note || j.result === "paused") && (
                <div style={{display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap"}}>
                  <span style={{flex: 1, minWidth: 200, fontSize: 11, color: j.result === "failed" ? C.rust : C.inkSoft, lineHeight: 1.4}}>{j.note || "Paused by a.menon until billing goes live."}</span>
                  {j.result !== "paused" && <button style={btnXs}>Run now</button>}
                  <button style={btnXs}>{j.result === "paused" ? "Resume" : "View runs"}</button>
                </div>
              )}/>
          </Card>
        </div>

        <div className="fl-rail">
          <Card>
            <CardHead icon="calendar" title="Next up" caption="The next five runs"/>
            <div style={{padding: "4px 0"}}>
              {next.map(n => (
                <div key={n.id} style={{display: "flex", alignItems: "center", gap: 10, padding: "5px 12px"}}>
                  <span className="fl-nw" style={{flex: 1, minWidth: 0}}><Mono size={11} color={C.ink} weight={600}>{n.id}</Mono></span>
                  <Mono size={10.5} color={C.muted}>{n.when}</Mono>
                </div>
              ))}
            </div>
          </Card>
          <Card>
            <CardHead icon="list" title="What every job must do" caption="So this page can be trusted"/>
            <RuleList rules={[
              "Write one row to platform.job_runs when it starts and when it ends.",
              "Be safe to run twice. Run now is always allowed.",
              "A job that misses two runs raises an alert, even if nothing failed.",
              "Pausing a job needs a reason and shows who paused it.",
            ]}/>
          </Card>
        </div>
      </div>
    </React.Fragment>
  );
}
