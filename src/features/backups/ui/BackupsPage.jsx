// BackupsPage.jsx — Backups and restore. Against the admin API: each organization's backups and restore tests, and
// asking to restore (BackupsLive.jsx). In sample mode: the design's page (BackupsSample.jsx).
import React from "react";
import {C, FI, btnLine, FleetShell, Remote} from "../../../shared/ui/index.js";
import {useBackups, sampleBackupsView} from "../application/useBackups.js";
import {BackupsSample, sampleActions} from "./BackupsSample.jsx";
import {BackupsLive} from "./BackupsLive.jsx";

export default function BackupsPage() {
  const remote = useBackups();
  const sample = !!remote.data && remote.data.source === "sample";
  const live = !!remote.data && remote.data.source === "api";
  return (
    <FleetShell
      active="backups"
      wired
      title="Backups & restore"
      caption={sample ? "Instance backups for everything · a nightly dump per org for restoring one org quickly" : "One organization's backups, their restore tests, and asking to restore"}
      updated={sample ? "Updated 6 min ago" : undefined}
      actions={sample ? sampleActions : live ? <button style={btnLine} onClick={remote.reload}><FI name="refresh" size={13} color={C.inkSoft}/>Refresh</button> : null}
    >
      <Remote remote={remote} what="backups">{page => (page.source === "api" ? <BackupsLive page={page}/> : <BackupsSample view={sampleBackupsView(page)}/>)}</Remote>
    </FleetShell>
  );
}
