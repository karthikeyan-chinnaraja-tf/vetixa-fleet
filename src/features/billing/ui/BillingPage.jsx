// BillingPage.jsx — Billing. Against the admin API: invoices raised in the accounting tool and recorded here by hand,
// and what an unpaid one does to its organization. In sample mode: the earlier design.
import React from "react";
import {C, FI, btnLine, btnTerra, FleetShell, Remote} from "../../../shared/ui/index.js";
import {useBilling, useBillingPermissions, sampleBillingView} from "../application/useBilling.js";
import {BillingSample} from "./BillingSample.jsx";
import {BillingLive} from "./BillingLive.jsx";

export default function BillingPage() {
  const remote = useBilling();
  const perms = useBillingPermissions();
  const sample = !!remote.data && remote.data.source === "sample";
  return (
    <FleetShell
      active="billing"
      wired
      title="Billing & payments"
      caption={sample ? "One invoice per org per cycle · raised in the accounting tool · payments recorded here by hand"
        : "Invoices raised in the accounting tool and recorded here by hand · whether each was paid"}
      updated={sample ? "Updated 3 min ago" : undefined}
      actions={<React.Fragment>
        <a href="#subscriptions" style={{...btnLine, textDecoration: "none"}}>Subscriptions</a>
        {sample && <button style={btnLine}><FI name="download" size={13} color={C.inkSoft}/>Export for accounts</button>}
        {sample && <button style={btnTerra}><FI name="plus" size={13} color={C.onAccent}/>Record payment</button>}
      </React.Fragment>}
    >
      <Remote remote={remote} what="billing">{page => (page.source === "api" ? <BillingLive perms={perms}/> : <BillingSample {...sampleBillingView(page)}/>)}</Remote>
    </FleetShell>
  );
}
