// FlagsPage.jsx — Feature flags: a default, an optional rollout by ring, and overrides per organization. Against the
// admin API: the flags, who has each one and why, and an Engineer's changes. In sample mode: the design (FlagsSample.jsx).
import React from "react";
import {C, FI, btnLine, btnTerra, FleetShell, Remote} from "../../../shared/ui/index.js";
import {useFlags, useFlagPermissions, sampleFlagsView} from "../application/useFlags.js";
import {FlagsSample} from "./FlagsSample.jsx";
import {FlagsLive} from "./FlagsLive.jsx";

export default function FlagsPage() {
  const [showArchived, setShowArchived] = React.useState(false);
  const remote = useFlags(showArchived);
  const perms = useFlagPermissions();
  const live = !!remote.data && remote.data.source === "api";
  const sample = !!remote.data && remote.data.source === "sample";
  return (
    <FleetShell
      active="flags"
      wired
      title="Feature flags"
      caption="A default, an optional rollout by ring, and overrides per organization"
      updated={sample ? "Updated 2 min ago" : undefined}
      actions={live ? <button style={btnLine} onClick={remote.reload}><FI name="refresh" size={13} color={C.inkSoft}/>Refresh</button>
        : sample ? <button style={btnTerra}><FI name="plus" size={13} color={C.onAccent}/>New flag</button> : null}
    >
      <Remote remote={remote} what="feature flags">{page => (page.source === "api"
        ? <FlagsLive page={page} remote={remote} perms={perms} showArchived={showArchived} setShowArchived={setShowArchived}/>
        : <FlagsSample {...sampleFlagsView(page)}/>)}</Remote>
    </FleetShell>
  );
}
