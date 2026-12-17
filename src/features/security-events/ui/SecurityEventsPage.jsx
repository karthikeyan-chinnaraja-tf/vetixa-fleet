// SecurityEventsPage.jsx — Security events. Against the admin API: what the clinic API refused or flagged, one
// organization at a time. In sample mode: the design's page (SecurityEventsSample.jsx).
import React from "react";
import {C, FI, btnLine, FleetShell, Remote} from "../../../shared/ui/index.js";
import {useSecurityEvents, sampleSecurityView} from "../application/useSecurityEvents.js";
import {SecurityEventsSample} from "./SecurityEventsSample.jsx";
import {SecurityEventsLive} from "./SecurityEventsLive.jsx";

export default function SecurityEventsPage() {
  const remote = useSecurityEvents();
  const live = !!remote.data && remote.data.source === "api";
  const sample = !!remote.data && remote.data.source === "sample";
  return (
    <FleetShell
      active="security"
      wired
      title="Security events"
      caption={sample ? "Sign-in trouble, new devices and role changes in the clinic app · across every org" : "What the clinic API refused or flagged, one organization at a time"}
      updated={sample ? "Updated just now" : undefined}
      actions={live ? <button style={btnLine} onClick={remote.reload}><FI name="refresh" size={13} color={C.inkSoft}/>Refresh</button>
        : sample ? <button style={btnLine}><FI name="download" size={13} color={C.inkSoft}/>Export</button> : null}
    >
      <Remote remote={remote} what="security events">{page => (page.source === "api" ? <SecurityEventsLive orgs={page.orgs}/> : <SecurityEventsSample {...sampleSecurityView(page)}/>)}</Remote>
    </FleetShell>
  );
}
