// ProvisioningPage.jsx — Provisioning. Against the admin API: start an organization, follow its build, invite its
// owner and mark it live (ProvisioningLive.jsx). In sample mode: the design's wizard (ProvisioningSample.jsx).
import React from "react";
import {C, FI, btnLine, FleetShell, Remote} from "../../../shared/ui/index.js";
import {useProvisioning} from "../application/useProvisioning.js";
import {blockedChecks} from "../domain/provisioning.rules.js";
import {ProvisioningSample, sampleActions} from "./ProvisioningSample.jsx";
import {ProvisioningLive} from "./ProvisioningLive.jsx";

export default function ProvisioningPage() {
  const remote = useProvisioning();
  const sample = !!remote.data && remote.data.source === "sample";
  const live = !!remote.data && remote.data.source === "api";
  return (
    <FleetShell
      active="provision"
      wired
      title={sample ? "Provision a new organization" : "Provisioning"}
      caption={sample ? "Creates an isolated schema, its first clinic, and the owner invite in one run" : "A new organization: its schema, its owner and the gates before it goes live"}
      updated={sample ? "Draft saved 12s ago" : undefined}
      actions={sample ? sampleActions(blockedChecks(remote.data.CHECKS)) : live ? <button style={btnLine} onClick={remote.reload}><FI name="refresh" size={13} color={C.inkSoft}/>Refresh</button> : null}
    >
      <Remote remote={remote} what="organizations">{page => (page.source === "api" ? <ProvisioningLive page={page} remote={remote}/> : <ProvisioningSample data={page}/>)}</Remote>
    </FleetShell>
  );
}
