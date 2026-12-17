// OverviewPage.jsx — Fleet overview. Against the admin API: the fleet's counts, one row per organization, the app
// versions in use. In sample mode: the design's board (OverviewSample.jsx).
import React from "react";
import {C, FI, btnLine, btnInk, FleetShell, Remote} from "../../../shared/ui/index.js";
import {formatDateTime} from "../../../shared/domain/time.js";
import {useOverview} from "../application/useOverview.js";
import {OverviewSample} from "./OverviewSample.jsx";
import {OverviewLive} from "./OverviewLive.jsx";

export default function OverviewPage() {
  const remote = useOverview();
  const live = !!remote.data && remote.data.source === "api";
  const sample = !!remote.data && remote.data.source === "sample";
  return (
    <FleetShell
      active="overview"
      wired
      title="Fleet overview"
      caption={sample ? "42 organizations · schema-per-org · ap-south-1" : "Every organization, as the admin API last counted it"}
      updated={sample ? "Updated 2 min ago" : live ? `Counted ${formatDateTime(remote.data.generatedAt)}` : undefined}
      actions={live ? <button style={btnLine} onClick={remote.reload}><FI name="refresh" size={13} color={C.inkSoft}/>Refresh</button> : sample ? (
        <React.Fragment>
          <button style={btnLine}><FI name="download" size={13} color={C.inkSoft}/>Export</button>
          <button style={btnInk}><FI name="refresh" size={13} color={C.card}/>Refresh</button>
        </React.Fragment>
      ) : null}
    >
      <Remote remote={remote} what="the fleet overview">{page => (page.source === "api" ? <OverviewLive page={page}/> : <OverviewSample data={page}/>)}</Remote>
    </FleetShell>
  );
}
