// SyncPage.jsx — Sync and queues. Against the admin API: what an organization's devices last reported, the changes
// a device gave up on, and the server queues. In sample mode: the design's page (SyncSample.jsx).
import React from "react";
import {C, FI, btnLine, btnInk, FleetShell, Remote} from "../../../shared/ui/index.js";
import {useSync} from "../application/useSync.js";
import {SyncSample} from "./SyncSample.jsx";
import {SyncLive} from "./SyncLive.jsx";

export default function SyncPage() {
  const remote = useSync();
  const live = !!remote.data && remote.data.source === "api";
  const sample = !!remote.data && remote.data.source === "sample";
  return (
    <FleetShell
      active="sync"
      wired
      title={sample ? "Sync & job queues" : "Sync and queues"}
      caption={sample ? "Device sync from app heartbeats · server queues mirrored from AWS" : "What each device last reported, and the server queues"}
      updated={sample ? "Updated 1 min ago" : undefined}
      actions={live ? <button style={btnLine} onClick={remote.reload}><FI name="refresh" size={13} color={C.inkSoft}/>Refresh</button> : sample ? (
        <React.Fragment>
          <button style={btnLine}><FI name="download" size={13} color={C.inkSoft}/>Export</button>
          <button style={btnInk}><FI name="refresh" size={13} color={C.card}/>Refresh</button>
        </React.Fragment>
      ) : null}
    >
      <Remote remote={remote} what="sync and queues">{page => (page.source === "api" ? <SyncLive orgs={page.orgs}/> : <SyncSample data={page}/>)}</Remote>
    </FleetShell>
  );
}
