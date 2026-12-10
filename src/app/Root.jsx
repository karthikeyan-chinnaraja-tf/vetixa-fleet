// Root.jsx — decides what the person sees first: the app, the sign-in screen, or why Fleet cannot start.
import React from "react";
import {C, FONT_SANS, FI, Card, Mono, btnTerra, btnLine} from "../shared/ui/index.js";
import {useSession, signIn, signOut, retrySession} from "../shared/application/session.js";
import {stageLabel} from "../shared/infrastructure/config.js";
import {App} from "./App.jsx";

function Gate({session, title, children, actions}) {
  const stage = session.config ? session.config.stage : null;
  return (
    <div style={{minHeight: "100vh", background: C.bg, color: C.ink, fontFamily: FONT_SANS, display: "flex", alignItems: "center", justifyContent: "center", padding: 16}}>
      <Card pad="20px 22px" style={{width: "100%", maxWidth: 420}}>
        <div style={{display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap"}}>
          <div style={{width: 26, height: 26, borderRadius: 7, background: C.terra, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0}}>
            <FI name="layers" size={15} color={C.onAccent} stroke={1.9}/>
          </div>
          <div style={{fontSize: 15, fontWeight: 600}}>Fleet</div>
          {stage && (
            <span style={{
              fontSize: 9.5, fontWeight: 700, letterSpacing: 0.8, textTransform: "uppercase", padding: "2.5px 8px", borderRadius: 999,
              background: stage === "prod" ? C.red : C.terra, color: C.onAccent,
            }}>{stageLabel(stage, session.config.environments)}</span>
          )}
        </div>
        <h1 style={{margin: "16px 0 6px", fontSize: 17, fontWeight: 700, letterSpacing: -0.2}}>{title}</h1>
        <div style={{fontSize: 12.5, color: C.inkSoft, lineHeight: 1.55}}>{children}</div>
        {session.problem && <div role="alert" style={{marginTop: 8, overflowWrap: "anywhere"}}><Mono size={11} color={C.redInk}>{session.problem}</Mono></div>}
        {actions && <div style={{display: "flex", gap: 8, flexWrap: "wrap", marginTop: 16}}>{actions}</div>}
      </Card>
    </div>
  );
}

const hasRoute = () => {
  try { return !!window.location.hash.replace(/^#/, ""); } catch (e) { return false; }
};

export function Root() {
  const session = useSession();
  switch (session.status) {
    case "booting":
      return <Gate session={session} title="Starting Fleet…">Checking who you are.</Gate>;
    case "invalid":
      return <Gate session={session} title="Fleet is not set up correctly">The config.json next to index.html was read and is wrong. Fix it and reload.</Gate>;
    case "signedOut":
      return (
        <Gate session={session} title="Sign in to Fleet" actions={<button style={btnTerra} onClick={signIn}><FI name="key" size={13} color={C.onAccent}/>Sign in</button>}>
          Fleet has its own sign-in, separate from the clinic app. You will be asked for a second factor.
        </Gate>
      );
    case "denied":
      return (
        <Gate session={session} title="You do not have access to Fleet" actions={<React.Fragment>
          {session.canSignOut && <button style={btnTerra} onClick={signOut}>Sign out</button>}
          <button style={btnLine} onClick={retrySession}>Try again</button>
        </React.Fragment>}>
          {session.canSignOut
            ? "This account is not on the Fleet team, or it has been disabled. Ask an engineer on the team to add you."
            : "The admin API did not accept the local sign-in in config.json. Check localSub and that the local seed has run."}
        </Gate>
      );
    case "unreachable":
      return (
        <Gate session={session} title="Fleet could not reach the admin API" actions={<button style={btnTerra} onClick={retrySession}><FI name="refresh" size={13} color={C.onAccent}/>Try again</button>}>
          Nothing can be shown until it answers. Check that the API is running and that apiUrl in config.json is right.
        </Gate>
      );
    default:
      // Against a real API the first screen is one that shows real data.
      return <App initialRoute={session.mode === "api" && !hasRoute() ? "organizations" : undefined}/>;
  }
}
