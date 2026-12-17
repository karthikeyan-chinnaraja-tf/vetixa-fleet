// FleetShell.jsx — app shell: top bar, environment strip, module rail, page head.
import React from "react";
import {FONT_SANS, FONT_MONO} from "../designSystem.jsx";
import {C} from "../opsBits.jsx";
import {THEMES, CHROME, ThemeCtx, FI, Dot} from "../fleetBits.jsx";
import {DataNote} from "../remoteBits.jsx";
import {useTheme} from "../theme.js";
import {useMenu, MENU_STRIP} from "../menu.js";
import {useViewport} from "../viewport.js";
import {useSession, signOut} from "../../application/session.js";
import {environmentFor} from "../../infrastructure/config.js";
import {roleLabel, initialsOf} from "../../domain/fleetRoles.js";
import {Rail} from "./Rail.jsx";
import {itemById} from "./navigation.js";

// What the shell says about where Fleet is running. In sample mode there is no stage.
function environmentOf(session) {
  if (session.mode === "sample") return {sample: true, label: "Sample data", prod: false, others: [], mismatch: null};
  return {sample: false, ...environmentFor(session.config, session.me && session.me.stage)};
}

// `wired` says the page (or the open tab of it) reads the admin API. Any other page is sample data in every mode.
function FleetShell({active, children, title, caption, actions, updated, identity, tabs, wired = false}) {
  const [theme, set] = useTheme();
  const menu = useMenu();
  const viewport = useViewport();
  const session = useSession();
  const env = environmentOf(session);
  const T = CHROME;
  // Below the wide layout the menu is always the strip alone; on a narrow screen it is a bar along the bottom.
  const railWidth = viewport === "wide" ? menu.width : MENU_STRIP;
  const page = itemById(active);
  const isDeferred = !!(page && page.deferred);

  return (
    <ThemeCtx.Provider value={T}>
      <div style={{
        width: "100%", minHeight: "100vh", background: C.bg,
        fontFamily: FONT_SANS, color: C.ink, display: "flex", flexDirection: "column",
      }}>
        <TopBar theme={theme} set={set} T={T} viewport={viewport} env={env} me={session.me}/>
        {T.showEnvStrip && <EnvStrip env={env} session={session} live={wired && !env.sample}/>}
        <div style={{flex: 1, display: "grid", gridTemplateColumns: viewport === "narrow" ? "minmax(0, 1fr)" : `${railWidth}px minmax(0, 1fr)`, minHeight: 0}}>
          <Rail active={active} T={T} menu={menu} viewport={viewport} mode={session.mode}/>
          <main style={{minWidth: 0, padding: viewport === "narrow" ? "10px 10px 76px" : "12px 16px 22px", display: "flex", flexDirection: "column", gap: T.gap}}>
            <PageHead title={title} caption={caption} actions={actions} updated={updated} identity={identity}/>
            {isDeferred && <DataNote label="Deferred screen">Not part of the first release, so it is hidden from the menu. Everything on it is sample data.</DataNote>}
            {!isDeferred && !wired && !env.sample && <DataNote>This screen is not connected to the admin API yet. Everything on it is sample data.</DataNote>}
            {tabs}
            {children}
          </main>
        </div>
      </div>
    </ThemeCtx.Provider>
  );
}

// A small segmented control for the top bar.
function Segmented({label, options, value, onChange, T}) {
  return (
    <div style={{display: "flex", alignItems: "center", gap: 7, flexShrink: 0}}>
      <span className="fl-wide" style={{fontSize: 9.5, fontWeight: 700, letterSpacing: 0.8, textTransform: "uppercase", color: T.topSub, whiteSpace: "nowrap"}}>{label}</span>
      <div style={{display: "flex", gap: 3, padding: 3, background: T.topWell, border: `1px solid ${T.topLine}`, borderRadius: 9}}>
        {options.map(o => (
          <button key={o.id} onClick={() => onChange(o.id)} title={o.note} aria-pressed={value === o.id} style={{
            padding: "4px 9px", borderRadius: 6, border: 0, cursor: "pointer", fontFamily: FONT_SANS,
            fontSize: 11, fontWeight: value === o.id ? 600 : 500, whiteSpace: "nowrap",
            background: value === o.id ? C.terra : "transparent",
            color: value === o.id ? C.onAccent : T.topSub,
          }}>{o.label}</button>
        ))}
      </div>
    </div>
  );
}

function TopBar({theme, set, T, viewport, env, me}) {
  const themes = Object.values(THEMES);
  const next = themes[(themes.findIndex(t => t.id === theme) + 1) % themes.length];
  return (
    <header style={{
      height: 42, padding: viewport === "narrow" ? "0 10px" : "0 12px 0 14px", background: T.topBg,
      borderBottom: `1px solid ${T.topLine}`, borderTop: env.prod ? `3px solid ${C.red}` : 0, display: "flex", alignItems: "center", gap: viewport === "narrow" ? 9 : 14,
      position: "sticky", top: 0, zIndex: 30,
    }}>
      <div style={{display: "flex", alignItems: "center", gap: 10, flexShrink: 0}}>
        <div style={{
          width: 24, height: 24, borderRadius: 7, background: C.terra, color: C.onAccent,
          display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
        }}><FI name="layers" size={14} color={C.onAccent} stroke={1.9}/></div>
        <div style={{fontSize: 14.5, fontWeight: 600, letterSpacing: -0.2, color: T.topFg}}>Fleet</div>
        {/* Under 700px the strip below carries the same marker, so this one makes room for the search box. */}
        <span className="fl-from-mid" style={{
          fontSize: 9.5, fontWeight: 700, letterSpacing: 0.8, textTransform: "uppercase", whiteSpace: "nowrap", flexShrink: 0,
          padding: "2.5px 8px", borderRadius: 999, border: `1px solid ${T.envLine}`,
          background: env.prod ? C.red : env.sample ? C.ink : T.envBg, color: env.sample ? C.card : T.envFg,
        }}>{env.label}</span>
      </div>

      <div className="fl-from-mid" style={{width: 1, height: 22, background: T.topLine}}/>

      <button style={{
        flex: "1 1 120px", maxWidth: 400, minWidth: 0, display: "flex", alignItems: "center", gap: 9,
        padding: "6px 12px", background: T.topWell, border: `1px solid ${T.topLine}`,
        borderRadius: 9, color: T.topSub, fontSize: 12.5, cursor: "pointer",
        fontFamily: FONT_SANS, textAlign: "left", whiteSpace: "nowrap",
      }}>
        <FI name="search" size={13} color={T.topSub}/>
        <span className="fl-nw" style={{flex: 1, minWidth: 0}}>{viewport === "narrow" ? "Jump to…" : "Jump to org, schema, job id…"}</span>
        <span className="fl-from-mid" style={{
          fontFamily: FONT_MONO, fontSize: 10.5, padding: "1px 5px", borderRadius: 4,
          border: `1px solid ${T.topLine}`, color: T.topSub, flexShrink: 0,
        }}>Ctrl K</span>
      </button>

      <div style={{marginLeft: "auto"}}/>
      {/* Theme switcher. The same choice is in Console settings, My preferences. */}
      {viewport === "narrow" ? (
        <button onClick={() => set(next.id)} title={`Theme: ${THEMES[theme].label}. Switch to ${next.label}`} style={{
          padding: "5px 10px", borderRadius: 8, cursor: "pointer", fontFamily: FONT_SANS, fontSize: 11, fontWeight: 600, flexShrink: 0,
          background: T.topWell, border: `1px solid ${T.topLine}`, color: T.topFg,
        }}>{THEMES[theme].label}</button>
      ) : (
        <Segmented label="Theme" options={themes} value={theme} onChange={set} T={T}/>
      )}

      {/* The Clinics app link goes to its design prototype, so it belongs to sample mode only. */}
      {env.sample && <div className="fl-from-wide" style={{width: 1, height: 22, background: T.topLine}}/>}
      {env.sample && (
        <a className="fl-from-wide" href="https://claude.ai/artifact/1LeKQyL7DWZvUmpvza2gfg" target="_blank" rel="noopener" style={{
          display: "inline-flex", alignItems: "center", gap: 6, textDecoration: "none", flexShrink: 0,
          fontSize: 11.5, color: T.topSub, whiteSpace: "nowrap",
        }}>
          <FI name="external" size={12} color={T.topSub}/> Clinics app
        </a>
      )}

      {me && (
        <a href="#console-settings" title={`${me.displayName} · ${roleLabel(me.role)} · open console settings`} aria-label={`Signed in as ${me.displayName}, ${roleLabel(me.role)}`} style={{
          width: 28, height: 28, borderRadius: 99, background: C.sageDark, color: C.onAccent, flexShrink: 0, textDecoration: "none",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 10.5, fontWeight: 700,
        }}>{initialsOf(me.displayName)}</a>
      )}
    </header>
  );
}

// One line under the top bar: the environment, the way to the other environments, and who is signed in.
// On production the whole strip is red. It is always one line, so the menu can stick at a fixed offset.
function EnvStrip({env, session, live}) {
  const me = session.me;
  const ink = env.prod ? C.onAccent : C.inkSoft;
  const sub = env.prod ? C.onAccent : C.muted;
  const cell = (label, value, mono = true, from = "") => (
    <div className={from} style={{display: "flex", alignItems: "center", gap: 6, whiteSpace: "nowrap", flexShrink: 0}}>
      <span style={{fontSize: 9.5, fontWeight: 700, letterSpacing: 0.7, textTransform: "uppercase", color: sub}}>{label}</span>
      <span style={{fontFamily: mono ? FONT_MONO : FONT_SANS, fontSize: 11, color: ink, fontWeight: 500}}>{value}</span>
    </div>
  );
  let apiHost = "";
  try { apiHost = env.sample ? "" : new URL(session.config.apiUrl).host; } catch (e) { apiHost = session.config.apiUrl; }
  return (
    <div style={{
      padding: "4px 16px", background: env.prod ? C.red : C.cardAlt, borderBottom: `1px solid ${env.prod ? C.red : C.line}`,
      display: "flex", alignItems: "center", gap: 20, height: 28, overflow: "hidden", boxSizing: "border-box",
      position: "sticky", top: 42, zIndex: 25,
    }}>
      <span style={{
        display: "inline-flex", alignItems: "center", gap: 6,
        fontSize: 9.5, fontWeight: 700, letterSpacing: 0.8, textTransform: "uppercase",
        padding: "3px 9px", borderRadius: 999, flexShrink: 0, whiteSpace: "nowrap",
        background: env.prod ? C.onAccent : C.ink, color: env.prod ? C.redInk : C.card,
      }}>{env.prod ? <FI name="alert" size={11} color={C.redInk}/> : !env.sample && <Dot tone="ok" size={5}/>} {env.label}</span>
      {env.mismatch && cell("Check", env.mismatch, false)}
      {env.others.length > 0 && (
        <div style={{display: "flex", alignItems: "center", gap: 10, whiteSpace: "nowrap", flexShrink: 0}}>
          <span className="fl-from-mid" style={{fontSize: 9.5, fontWeight: 700, letterSpacing: 0.7, textTransform: "uppercase", color: sub}}>Go to</span>
          {env.others.map(e => (
            <a key={e.stage} href={e.url} rel="noopener" style={{display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11, fontWeight: 600, color: env.prod ? C.onAccent : C.terraInk, textDecoration: "underline"}}>
              {e.label}<FI name="external" size={10} color={env.prod ? C.onAccent : C.terraInk}/>
            </a>
          ))}
        </div>
      )}
      {env.sample && cell("Region", "ap-south-1", true, "fl-from-mid")}
      {env.sample && cell("Database", "pg-prod-02", true, "fl-from-mid")}
      {!env.sample && cell("API", apiHost, true, "fl-from-mid")}
      {cell("Tenancy", "schema-per-org", true, "fl-from-wide")}
      {cell("Console", "v1.0.0", true, "fl-from-wide")}
      {cell("Data", live ? "live" : "sample")}
      <div style={{marginLeft: "auto", display: "flex", alignItems: "center", gap: 14, minWidth: 0}}>
        {me && <div className="fl-from-mid">{cell("Acting as", `${me.email} · ${roleLabel(me.role)}`, false)}</div>}
        {session.canSignOut && (
          <button className="fl-from-mid" onClick={signOut} style={{
            padding: "2px 9px", borderRadius: 999, cursor: "pointer", fontFamily: FONT_SANS, fontSize: 10.5, fontWeight: 600, flexShrink: 0,
            background: "transparent", color: ink, border: `1px solid ${env.prod ? C.onAccent : C.line}`,
          }}>Sign out</button>
        )}
      </div>
    </div>
  );
}

function PageHead({title, caption, actions, updated, identity}) {
  // One row: title and caption on the left, stamp and actions on the right. Wraps only when the window is narrow.
  return (
    <div style={{display: "flex", alignItems: "center", gap: "6px 14px", flexWrap: "wrap", minHeight: 30}}>
      {identity || (
        <div style={{flex: "1 1 280px", minWidth: 0, display: "flex", alignItems: "baseline", flexWrap: "wrap", gap: "0 12px"}}>
          {/* The title never gives way to the caption: when there is not room for both, the caption drops to its own line. */}
          <h1 className="fl-nw" style={{margin: 0, fontSize: 18, fontWeight: 700, letterSpacing: -0.3, flexShrink: 0, maxWidth: "100%"}}>{title}</h1>
          {caption && <div className="fl-nw" title={caption} style={{flex: "1 1 180px", fontSize: 11.5, color: C.muted, minWidth: 0}}>{caption}</div>}
        </div>
      )}
      <div style={{display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", minWidth: 0}}>
        {updated && <span style={{fontSize: 10.5, color: C.muted, fontFamily: FONT_MONO, whiteSpace: "nowrap"}}>{updated}</span>}
        {actions}
      </div>
    </div>
  );
}

export {FleetShell};
