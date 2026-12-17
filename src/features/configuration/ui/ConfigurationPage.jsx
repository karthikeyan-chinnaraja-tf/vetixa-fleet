// ConfigurationPage.jsx — Configuration. Against the admin API: the four fleet-wide switches and the settings some
// code reads, with each organization's own values. In sample mode: the design's page (ConfigurationSample.jsx).
import React from "react";
import {C, FI, btnLine, FleetShell, Remote} from "../../../shared/ui/index.js";
import {useConfiguration, useConfigPermissions} from "../application/useConfiguration.js";
import {ConfigurationSample} from "./ConfigurationSample.jsx";
import {ConfigurationLive} from "./ConfigurationLive.jsx";

export default function ConfigurationPage() {
  const remote = useConfiguration();
  const perms = useConfigPermissions();
  const live = !!remote.data && remote.data.source === "api";
  const sample = !!remote.data && remote.data.source === "sample";
  return (
    <FleetShell
      active="configuration"
      wired
      title="Configuration"
      caption={live ? "Fleet-wide switches, and the settings the code reads" : "Fleet-wide thresholds, schedules and defaults. Each module reads its numbers from here"}
      updated={sample ? "Last changed 9 days ago by a.menon" : undefined}
      actions={live ? <button style={btnLine} onClick={remote.reload}><FI name="refresh" size={13} color={C.inkSoft}/>Refresh</button>
        : sample ? <a href="#audit" style={{...btnLine, textDecoration: "none"}}><FI name="history" size={13} color={C.inkSoft}/>Change history</a> : null}
    >
      <Remote remote={remote} what="configuration">{page => (page.source === "api" ? <ConfigurationLive page={page} perms={perms}/> : <ConfigurationSample data={page}/>)}</Remote>
    </FleetShell>
  );
}
