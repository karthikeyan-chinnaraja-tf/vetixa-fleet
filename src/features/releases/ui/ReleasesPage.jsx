// ReleasesPage.jsx — Migrations. Against the admin API: schema versions, rings and the migrations queued
// (ReleasesLive.jsx). In sample mode: the design's releases and migrations page (ReleasesSample.jsx).
import React from "react";
import {C, FI, btnLine, FleetShell, Remote} from "../../../shared/ui/index.js";
import {useReleases} from "../application/useReleases.js";
import {ReleasesSample, sampleActions} from "./ReleasesSample.jsx";
import {ReleasesLive} from "./ReleasesLive.jsx";

export default function ReleasesPage() {
  const remote = useReleases();
  const sample = !!remote.data && remote.data.source === "sample";
  const live = !!remote.data && remote.data.source === "api";
  return (
    <FleetShell
      active="releases"
      wired
      title={sample ? "Releases & migrations" : "Migrations"}
      caption={sample ? "One runner · one schema at a time · each in its own transaction" : "Every organization's schema version, migrated ring by ring"}
      updated={sample ? "Updated 3 min ago" : undefined}
      actions={sample ? sampleActions : live ? <button style={btnLine} onClick={remote.reload}><FI name="refresh" size={13} color={C.inkSoft}/>Refresh</button> : null}
    >
      <Remote remote={remote} what="migrations">{page => (page.source === "api" ? <ReleasesLive m={page} remote={remote}/> : <ReleasesSample data={page}/>)}</Remote>
    </FleetShell>
  );
}
