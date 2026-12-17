// UsagePage.jsx — Usage and quotas. Against the admin API: clinics, seats, storage and messages per organization,
// counted when asked; nothing is limited. In sample mode: the earlier design with plan limits.
import React from "react";
import {C, FI, btnLine, btnInk, FleetShell, Remote} from "../../../shared/ui/index.js";
import {useUsage, sampleUsageView} from "../application/useUsage.js";
import {UsageSample} from "./UsageSample.jsx";
import {UsageLive} from "./UsageLive.jsx";

export default function UsagePage() {
  const remote = useUsage();
  const live = !!remote.data && remote.data.source === "api";
  const sample = !!remote.data && remote.data.source === "sample";
  return (
    <FleetShell
      active="usage"
      wired
      title="Usage & quotas"
      caption={live ? "Clinics, seats, storage and messages per organization, counted when you ask · nothing is limited"
        : "Measured against each org's plan · soft limits · invoices are on Billing & payments"}
      updated={sample ? "Updated 12 min ago" : undefined}
      actions={live ? <button style={btnLine} onClick={remote.reload}><FI name="refresh" size={13} color={C.inkSoft}/>Count again</button>
        : sample ? <React.Fragment>
          <button style={btnLine}><FI name="download" size={13} color={C.inkSoft}/>Export CSV</button>
          <button style={btnInk}><FI name="refresh" size={13} color={C.card}/>Refresh</button>
        </React.Fragment> : null}
    >
      <Remote remote={remote} what="usage">{page => (page.source === "api" ? <UsageLive page={page}/> : <UsageSample {...sampleUsageView(page)}/>)}</Remote>
    </FleetShell>
  );
}
