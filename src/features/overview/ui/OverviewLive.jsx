// OverviewLive.jsx — the fleet as the admin API counts it. Uptime, latency, storage, incidents, the rollout and
// data-quality checks are not in the API, so they are not on this page.
import React from "react";
import {C, FI, Card, CardHead, Mono, KpiStrip, FilterChips, Rows, KvRows, NoteBox, CardFoot, OrgCell, Elsewhere, VersionRows, DeviceStateLegend, btnSm} from "../../../shared/ui/index.js";
import {useOverviewSettings} from "../application/useOverview.js";
import {formatDateTime, timeAgo} from "../../../shared/domain/time.js";
import {num} from "../../../shared/domain/numbers.js";
import {overviewKpis, overviewChips, filterOverview, overviewRowTone, lookReasons} from "../domain/overview.rules.js";

const GRID = "minmax(170px,1.4fr) 50px 46px 56px 54px 50px 58px 64px 96px minmax(84px,0.7fr)";
const COLS = [
  {label: "Organization"}, {label: "Clinics", right: true}, {label: "Staff", right: true}, {label: "Devices", right: true}, {label: "Failing", right: true},
  {label: "Silent", right: true}, {label: "Unsent", right: true}, {label: "Given up", right: true}, {label: "Warnings 24h", right: true}, {label: "Last activity"},
];
const N = ({n, hot}) => <Mono size={11.5} color={n && hot ? hot : n ? C.inkSoft : C.muted} weight={n && hot ? 700 : 500}>{num(n)}</Mono>;

function Organizations({orgs}) {
  const [chip, setChip] = React.useState("all");
  const rows = filterOverview(orgs, chip);
  return (
    <Card>
      <CardHead icon="org" title="Organizations" caption="One row per organization · every number is the admin API's count"
        right={<a href="#organizations" style={btnSm}>All organizations<FI name="arrowUR" size={12} color={C.inkSoft}/></a>}/>
      <FilterChips chips={overviewChips(orgs)} value={chip} onChange={setChip}/>
      {rows.length === 0 && <div style={{padding: "12px 14px", fontSize: 12, color: C.muted}}>{orgs.length ? "No organization is in this group." : "There are no organizations yet."}</div>}
      {rows.length > 0 && (
        <Rows grid={GRID} gap={8} cols={COLS} items={rows} keyOf={o => o.id} tone={overviewRowTone}
          cells={o => [
            <a href={`#${o.route}`} style={{display: "block", minWidth: 0, textDecoration: "none", color: "inherit"}}><OrgCell code={o.mark} color={o.color} name={o.name} sub={o.code}/></a>,
            <N n={o.clinics}/>, <N n={o.staff}/>, <N n={o.devices}/>, <N n={o.failing} hot={C.redInk}/>, <N n={o.silent} hot={C.rust}/>,
            <N n={o.pending}/>, <N n={o.failed} hot={C.redInk}/>, <N n={o.warnings} hot={C.rust}/>,
            <span className="fl-nw" title={formatDateTime(o.lastActivityAt)} style={{minWidth: 0}}><Mono size={10.5} color={C.muted}>{timeAgo(o.lastActivityAt) || "None yet"}</Mono></span>,
          ]}
          sub={o => lookReasons(o).length > 0 && (
            <div style={{display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap"}}>
              <span style={{flex: "1 1 200px", minWidth: 0, fontSize: 11, color: C.inkSoft, lineHeight: 1.4}}>{lookReasons(o).join(" · ")}</span>
              <a href={`#${o.route}-sync`} style={{fontSize: 11}}>Devices and sync</a>
            </div>
          )}/>
      )}
      <CardFoot><span>Unsent: changes devices have not pushed yet. Given up: changes a device stopped retrying. Needs a look marks an organization with a failing or silent device, a change given up, or a security warning in 24 hours.</span></CardFoot>
    </Card>
  );
}

export function OverviewLive({page}) {
  const settings = useOverviewSettings();
  const t = page.totals;
  const unknownQueues = page.deadLetters == null;
  return (
    <React.Fragment>
      <KpiStrip items={overviewKpis(page)} min={168}/>
      <div className="fl-cols">
        <div className="fl-main">
          <Organizations orgs={page.orgs}/>
        </div>
        <div className="fl-rail">
          <Card>
            <CardHead icon="monitor" title="App versions in use" caption="Every device that has reported, by platform and version"/>
            <VersionRows versions={page.versions}/>
            <CardFoot><a href="#app-releases">App releases</a></CardFoot>
          </Card>
          <Card>
            <CardHead icon="clock" title="Jobs, queues and security" caption="Fleet-wide"/>
            <KvRows rows={[
              ["Scheduled jobs", num(t.jobs)],
              ["Unhealthy jobs", num(t.unhealthyJobs), t.unhealthyJobs ? "crit" : undefined],
              ["Dead-letter messages", unknownQueues ? "Unknown" : num(page.deadLetters), unknownQueues ? "warn" : page.deadLetters ? "crit" : undefined],
              ["Security warnings, 24 hours", num(t.warnings), t.warnings ? "warn" : undefined],
            ]}/>
            {unknownQueues && <NoteBox>The queues could not be read, so the number of dead-letter messages is unknown. It is not zero. Sync and queues shows the reason.</NoteBox>}
            <NoteBox>An unhealthy job has failed, is late, is stuck or never ran. A dead-letter message failed every retry.</NoteBox>
            <CardFoot><a href="#jobs">Scheduled jobs</a><a href="#sync">Sync and queues</a><a href="#security-events">Security events</a></CardFoot>
          </Card>
          <DeviceStateLegend settings={settings}/>
          <Elsewhere>
            Uptime, latency and storage are in CloudWatch. Incidents, the rollout by ring and data-quality checks are not in the admin API. Fleet shows state and does not alert.
          </Elsewhere>
        </div>
      </div>
    </React.Fragment>
  );
}
