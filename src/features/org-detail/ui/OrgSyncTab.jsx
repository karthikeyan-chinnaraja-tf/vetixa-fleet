// OrgSyncTab.jsx — Devices and sync for one organization, from the admin API: its summary, its devices and the
// changes a device gave up on. The server queues are fleet-wide, so they are on the Sync and queues page.
import React from "react";
import {Card, CardHead, KpiStrip, CardFoot, Remote, Elsewhere, DevicesCard, SyncFailuresCard, DeviceStateLegend, VersionRows} from "../../../shared/ui/index.js";
import {formatDateTime, timeAgo} from "../../../shared/domain/time.js";
import {syncKpis, deviceThresholds, EMPTY_DEVICE_FILTER} from "../../../shared/domain/deviceState.js";
import {useOrgSyncSummary, useOrgDevices, useOrgSyncFailures, useOrgSettings} from "../application/useOrgDetail.js";

export function OrgSyncTab({detail}) {
  const organizationId = detail.org.id;
  const summary = useOrgSyncSummary(organizationId);
  const [filter, setFilter] = React.useState(EMPTY_DEVICE_FILTER);
  const devices = useOrgDevices(organizationId, filter);
  const failures = useOrgSyncFailures(organizationId);
  const settings = useOrgSettings();
  const thresholds = settings.status === "ready" ? deviceThresholds(settings.data, organizationId) : null;
  return (
    <React.Fragment>
      <Remote remote={summary} what="the sync summary">{s => <KpiStrip items={syncKpis(s, thresholds)} min={150}/>}</Remote>
      <div className="fl-cols">
        <div className="fl-main">
          <DevicesCard idPrefix="org-sync" summary={summary.data} clinics={detail.clinics} filter={filter} onFilter={setFilter} paged={devices}/>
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
            The server queues are shared by every organization: see <a href="#sync">Sync and queues</a>. Device actions (request a sync, re-bootstrap, revoke) are not in the admin API.
          </Elsewhere>
        </div>
      </div>
    </React.Fragment>
  );
}
