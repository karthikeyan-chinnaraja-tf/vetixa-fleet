// SubscriptionsPage.jsx — Subscriptions. Against the admin API: each organization's subscription (one flat price per
// clinic per month) and where it stands on paying. In sample mode: the earlier plan design.
import React from "react";
import {C, FI, btnLine, FleetShell, Remote} from "../../../shared/ui/index.js";
import {useSubscriptions, useSubscriptionPermissions, sampleSubscriptionsView} from "../application/useSubscriptions.js";
import {SubscriptionsSample} from "./SubscriptionsSample.jsx";
import {SubscriptionsLive} from "./SubscriptionsLive.jsx";

export default function SubscriptionsPage() {
  const remote = useSubscriptions();
  const perms = useSubscriptionPermissions();
  const live = !!remote.data && remote.data.source === "api";
  const sample = !!remote.data && remote.data.source === "sample";
  return (
    <FleetShell
      active="subscriptions"
      wired
      title="Subscriptions"
      caption={live ? "One flat price per clinic per month for each organization, and where it stands on paying"
        : "Each org's plan, cycle, add-ons and payment state · the state decides what the clinic can do"}
      updated={sample ? "Updated 3 min ago" : undefined}
      actions={<React.Fragment>
        {sample && <a href="#plans" style={{...btnLine, textDecoration: "none"}}>Plans & modules</a>}
        <a href="#billing" style={{...btnLine, textDecoration: "none"}}>Invoices</a>
        {live && <button style={btnLine} onClick={remote.reload}><FI name="refresh" size={13} color={C.inkSoft}/>Refresh</button>}
      </React.Fragment>}
    >
      <Remote remote={remote} what="subscriptions">{page => (page.source === "api" ? <SubscriptionsLive page={page} remote={remote} perms={perms}/> : <SubscriptionsSample {...sampleSubscriptionsView(page)}/>)}</Remote>
    </FleetShell>
  );
}
