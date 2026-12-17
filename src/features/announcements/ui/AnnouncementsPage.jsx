// AnnouncementsPage.jsx — notices shown inside the clinic app. Against the admin API: every announcement with its
// audience and status, and writing, publishing and withdrawing one. In sample mode: the design (AnnouncementsSample.jsx).
import React from "react";
import {C, FI, btnLine, btnTerra, FleetShell, Remote} from "../../../shared/ui/index.js";
import {useAnnouncements, useAnnouncementPermissions, sampleAnnouncementsView} from "../application/useAnnouncements.js";
import {AnnouncementsSample} from "./AnnouncementsSample.jsx";
import {AnnouncementsLive} from "./AnnouncementsLive.jsx";

export default function AnnouncementsPage() {
  const remote = useAnnouncements();
  const perms = useAnnouncementPermissions();
  const live = !!remote.data && remote.data.source === "api";
  const sample = !!remote.data && remote.data.source === "sample";
  return (
    <FleetShell
      active="announcements"
      wired
      title="Announcements"
      caption="Notices shown inside the clinic app · to every organization or a chosen few"
      updated={sample ? "Updated 2 min ago" : undefined}
      actions={live ? <button style={btnLine} onClick={remote.reload}><FI name="refresh" size={13} color={C.inkSoft}/>Refresh</button>
        : sample ? <button style={btnTerra}><FI name="plus" size={13} color={C.onAccent}/>New announcement</button> : null}
    >
      <Remote remote={remote} what="announcements">{page => (page.source === "api" ? <AnnouncementsLive page={page} remote={remote} perms={perms}/> : <AnnouncementsSample {...sampleAnnouncementsView(page)}/>)}</Remote>
    </FleetShell>
  );
}
