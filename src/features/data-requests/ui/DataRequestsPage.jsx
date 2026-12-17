// DataRequestsPage.jsx — Data requests: export, correction and deletion of personal data, and offboarding an
// organization. Against the admin API: the record of each request and its steps. In sample mode: the design.
import React from "react";
import {C, FI, btnLine, btnTerra, FleetShell, Remote} from "../../../shared/ui/index.js";
import {useDataRequests, useRequestPermissions, sampleDataRequestsView} from "../application/useDataRequests.js";
import {DataRequestsSample} from "./DataRequestsSample.jsx";
import {DataRequestsLive} from "./DataRequestsLive.jsx";

export default function DataRequestsPage() {
  const remote = useDataRequests();
  const perms = useRequestPermissions();
  const live = !!remote.data && remote.data.source === "api";
  const sample = !!remote.data && remote.data.source === "sample";
  return (
    <FleetShell
      active="datarequests"
      wired
      title="Data requests"
      caption={live ? "Export, correction and deletion of personal data · Fleet keeps the record, an engineer does the work"
        : "Export, correction and deletion of personal data · the clinic is the first contact, Fleet does the work"}
      updated={sample ? "Updated 10 min ago" : undefined}
      actions={live ? <button style={btnLine} onClick={remote.reload}><FI name="refresh" size={13} color={C.inkSoft}/>Refresh</button>
        : sample ? <button style={btnTerra}><FI name="plus" size={13} color={C.onAccent}/>Log a request</button> : null}
    >
      <Remote remote={remote} what="data requests">{page => (page.source === "api" ? <DataRequestsLive page={page} remote={remote} perms={perms}/> : <DataRequestsSample {...sampleDataRequestsView(page)}/>)}</Remote>
    </FleetShell>
  );
}
