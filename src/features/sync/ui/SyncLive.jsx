// SyncLive.jsx — device sync for one organization and the fleet-wide server queues, as the admin API returns them.
// Message delivery, the outbox lag and device actions are not in the API, so they are not on this page.
import React from "react";
import {C, FI, Card, CardHead, Mono, KpiStrip, Rows, CardFoot, Remote, LoadingCard, ErrorCard, OrgPickerBar, Elsewhere, DevicesCard, SyncFailuresCard, DeviceStateLegend, VersionRows, btnSm} from "../../../shared/ui/index.js";
import {formatDateTime, timeAgo} from "../../../shared/domain/time.js";
import {num} from "../../../shared/domain/numbers.js";
import {syncKpis, deviceThresholds, EMPTY_DEVICE_FILTER} from "../../../shared/domain/deviceState.js";
import {useSyncSummary, useSyncClinics, useDevices, useSyncFailures, useQueues, useSyncSettings} from "../application/useSync.js";
import {queueRowTone, queuesCaption} from "../domain/sync.rules.js";

const Q_GRID = "minmax(160px,1.6fr) 84px 84px 84px 96px";
const QCount = ({n, hot}) => <Mono size={12} color={n && hot ? C.redInk : n ? C.inkSoft : C.muted} weight={n && hot ? 700 : 500}>{num(n)}</Mono>;

function QueuesCard({remote}) {
  const reading = remote.status === "ready" ? remote.data : null;
  const caption = ["Fleet-wide, not per organization", reading && queuesCaption(reading), reading && reading.checkedAt && `checked ${timeAgo(reading.checkedAt)}`].filter(Boolean).join(" · ");
  return (
    <Card>
      <CardHead icon="server" title="Server queues" caption={caption}
        right={<button style={btnSm} onClick={remote.reload}><FI name="refresh" size={12} color={C.inkSoft}/>Refresh</button>}/>
      {remote.status === "loading" && <div style={{padding: 10}}><LoadingCard what="the server queues"/></div>}
      {remote.status === "error" && <div style={{padding: 10}}><ErrorCard error={remote.error} what="the server queues" onRetry={remote.reload}/></div>}
      {reading && !reading.available && (
        <div style={{display: "flex", alignItems: "flex-start", gap: 12, padding: "12px 14px"}}>
          <FI name="alert" size={16} color={C.rust}/>
          <div style={{minWidth: 0}}>
            <div style={{fontSize: 12.5, fontWeight: 600}}>The queues could not be read</div>
            <div style={{fontSize: 12, color: C.inkSoft, marginTop: 4, lineHeight: 1.5, overflowWrap: "anywhere"}}>{reading.unavailableReason || "The admin API gave no reason."}</div>
            <div style={{fontSize: 11, color: C.muted, marginTop: 4, lineHeight: 1.5}}>No counts are shown: a zero here would be a guess, not a reading.</div>
          </div>
        </div>
      )}
      {reading && reading.available && reading.queues.length === 0 && <div style={{padding: "12px 14px", fontSize: 12, color: C.muted}}>The admin API reports no queues.</div>}
      {reading && reading.available && reading.queues.length > 0 && (
        <Rows grid={Q_GRID} items={reading.queues} keyOf={q => q.name} tone={queueRowTone}
          cols={[{label: "Queue"}, {label: "Waiting", right: true}, {label: "In flight", right: true}, {label: "Delayed", right: true}, {label: "Dead letter", right: true}]}
          cells={q => [
            <span className="fl-nw" title={q.name} style={{minWidth: 0}}><Mono size={11.5} color={C.ink} weight={600}>{q.name}</Mono></span>,
            <QCount n={q.waiting}/>, <QCount n={q.inFlight}/>, <QCount n={q.delayed}/>, <QCount n={q.deadLetter} hot/>,
          ]}/>
      )}
      <CardFoot><span>Waiting: not picked up yet. In flight: picked up and not finished. Dead letter: failed every retry, so anything above zero needs a person. Alarms and history are in CloudWatch.</span></CardFoot>
    </Card>
  );
}

function OrgSync({organizationId}) {
  const summary = useSyncSummary(organizationId);
  const clinics = useSyncClinics(organizationId);
  const [filter, setFilter] = React.useState(EMPTY_DEVICE_FILTER);
  const devices = useDevices(organizationId, filter);
  const failures = useSyncFailures(organizationId);
  const settings = useSyncSettings();
  const thresholds = settings.status === "ready" ? deviceThresholds(settings.data, organizationId) : null;
  return (
    <React.Fragment>
      <Remote remote={summary} what="the sync summary">{s => <KpiStrip items={syncKpis(s, thresholds)} min={150}/>}</Remote>
      <div className="fl-cols">
        <div className="fl-main">
          <DevicesCard idPrefix="sync" summary={summary.data} clinicsRemote={clinics} filter={filter} onFilter={setFilter} paged={devices}/>
          <SyncFailuresCard paged={failures}/>
        </div>
        <div className="fl-rail">
          {summary.status === "ready" && (
            <Card>
              <CardHead icon="monitor" title="App versions" caption="This organization's devices, by platform and version"/>
              <VersionRows versions={summary.data.versions}/>
              <CardFoot><span title={formatDateTime(summary.data.lastHeartbeatAt)}>{summary.data.lastHeartbeatAt ? `Newest report from a device: ${timeAgo(summary.data.lastHeartbeatAt)}.` : "No device has reported."}</span></CardFoot>
            </Card>
          )}
          <DeviceStateLegend settings={settings} organizationId={organizationId}/>
          <Elsewhere>
            Message delivery, the outbox lag and device actions (request a sync, re-bootstrap, revoke) are not in the admin API. Queue depth over time is in CloudWatch.
          </Elsewhere>
        </div>
      </div>
    </React.Fragment>
  );
}

export function SyncLive({orgs}) {
  const [organizationId, setOrganizationId] = React.useState(orgs.length ? orgs[0].id : "");
  const queues = useQueues();
  const org = orgs.find(o => o.id === organizationId) || null;
  if (!org) {
    return (
      <React.Fragment>
        <QueuesCard remote={queues}/>
        <Card pad="12px 14px"><div style={{fontSize: 12, color: C.muted}}>There are no organizations yet, so no device has reported.</div></Card>
      </React.Fragment>
    );
  }
  return (
    <React.Fragment>
      <QueuesCard remote={queues}/>
      <OrgPickerBar id="sync-org" orgs={orgs} value={organizationId} onChange={setOrganizationId}>
        <span>Devices and changes below are per organization. The server queues above are fleet-wide.</span>
        <a href={`#org-${org.slug}-sync`} style={{marginLeft: "auto"}}>Open {org.name}</a>
      </OrgPickerBar>
      <OrgSync key={organizationId} organizationId={organizationId}/>
    </React.Fragment>
  );
}
