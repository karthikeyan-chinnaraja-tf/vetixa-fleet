// FleetShell.jsx — app shell: top bar, environment strip, module rail, page head.
import React from "react";
import {FONT_SANS, FONT_MONO} from "../designSystem.jsx";
import {C} from "../opsBits.jsx";
import {THEMES, CHROME, ThemeCtx, FI, Dot} from "../fleetBits.jsx";
import {useTheme} from "../theme.js";
import {useMenu, MENU_STRIP} from "../menu.js";
import {useViewport} from "../viewport.js";
import {Rail} from "./Rail.jsx";

function FleetShell({active, children, title, caption, actions, updated, identity, tabs}) {
  const [theme, set] = useTheme();
  const menu = useMenu();
  const viewport = useViewport();
  const T = CHROME;
  // Below the wide layout the menu is always the strip alone; on a narrow screen it is a bar along the bottom.
  const railWidth = viewport === "wide" ? menu.width : MENU_STRIP;

  return (
    <ThemeCtx.Provider value={T}>
      <div style={{
        width: "100%", minHeight: "100vh", background: C.bg,
        fontFamily: FONT_SANS, color: C.ink, display: "flex", flexDirection: "column",
      }}>
        <TopBar theme={theme} set={set} T={T} viewport={viewport}/>
        {T.showEnvStrip && <EnvStrip T={T}/>}
        <div style={{flex: 1, display: "grid", gridTemplateColumns: viewport === "narrow" ? "minmax(0, 1fr)" : `${railWidth}px minmax(0, 1fr)`, minHeight: 0}}>
          <Rail active={active} T={T} menu={menu} viewport={viewport}/>
          <main style={{minWidth: 0, padding: viewport === "narrow" ? "10px 10px 76px" : "12px 16px 22px", display: "flex", flexDirection: "column", gap: T.gap}}>
            <PageHead title={title} caption={caption} actions={actions} updated={updated} identity={identity}/>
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

function TopBar({theme, set, T, viewport}) {
  const themes = Object.values(THEMES);
  const next = themes[(themes.findIndex(t => t.id === theme) + 1) % themes.length];
  return (
    <header style={{
      height: 42, padding: viewport === "narrow" ? "0 10px" : "0 12px 0 14px", background: T.topBg,
      borderBottom: `1px solid ${T.topLine}`, display: "flex", alignItems: "center", gap: viewport === "narrow" ? 9 : 14,
      position: "sticky", top: 0, zIndex: 30,
    }}>
      <div style={{display: "flex", alignItems: "center", gap: 10, minWidth: 0}}>
        <div style={{
          width: 24, height: 24, borderRadius: 7, background: C.terra, color: C.onAccent,
          display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
        }}><FI name="layers" size={14} color={C.onAccent} stroke={1.9}/></div>
        <div style={{fontSize: 14.5, fontWeight: 600, letterSpacing: -0.2, color: T.topFg}}>Fleet</div>
        <span className="fl-from-mid" style={{
          fontSize: 9.5, fontWeight: 700, letterSpacing: 0.8, textTransform: "uppercase",
          padding: "2.5px 8px", borderRadius: 999, background: T.envBg, color: T.envFg,
          border: `1px solid ${T.envLine}`,
        }}>Internal</span>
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

      <div className="fl-from-wide" style={{width: 1, height: 22, background: T.topLine}}/>

      <a className="fl-from-wide" href="https://claude.ai/artifact/1LeKQyL7DWZvUmpvza2gfg" target="_blank" rel="noopener" style={{
        display: "inline-flex", alignItems: "center", gap: 6, textDecoration: "none", flexShrink: 0,
        fontSize: 11.5, color: T.topSub, whiteSpace: "nowrap",
      }}>
        <FI name="external" size={12} color={T.topSub}/> Clinics app
      </a>

      <div style={{display: "flex", alignItems: "center", gap: 8}}>
        <div style={{
          width: 28, height: 28, borderRadius: 99, background: C.sageDark, color: C.onAccent,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 10.5, fontWeight: 700,
        }}>RK</div>
      </div>
    </header>
  );
}

function EnvStrip({T}) {
  // The strip is always one line, so the menu can stick at a fixed offset. Less important cells drop out as the window narrows.
  const cell = (label, value, mono = true, from = "") => (
    <div className={from} style={{display: "flex", alignItems: "center", gap: 6, whiteSpace: "nowrap", flexShrink: 0}}>
      <span style={{fontSize: 9.5, fontWeight: 700, letterSpacing: 0.7, textTransform: "uppercase", color: C.muted}}>{label}</span>
      <span style={{fontFamily: mono ? FONT_MONO : FONT_SANS, fontSize: 11, color: C.inkSoft, fontWeight: 500}}>{value}</span>
    </div>
  );
  return (
    <div style={{
      padding: "4px 16px", background: C.cardAlt, borderBottom: `1px solid ${C.line}`,
      display: "flex", alignItems: "center", gap: 20, height: 28, overflow: "hidden", boxSizing: "border-box",
      position: "sticky", top: 42, zIndex: 25,
    }}>
      <span style={{
        display: "inline-flex", alignItems: "center", gap: 6,
        fontSize: 9.5, fontWeight: 700, letterSpacing: 0.8, textTransform: "uppercase",
        padding: "3px 9px", borderRadius: 999, background: C.ink, color: C.card, flexShrink: 0, whiteSpace: "nowrap",
      }}><Dot tone="ok" size={5} pulse/> Production</span>
      {cell("Region", "ap-south-1", true, "fl-from-mid")}
      {cell("Tenancy", "schema-per-org", true, "fl-from-wide")}
      {cell("Database", "pg-prod-02", true, "fl-from-mid")}
      {cell("Console", "v1.0.0", true, "fl-from-wide")}
      {cell("Data", "sample")}
      <div style={{marginLeft: "auto", display: "flex", alignItems: "center", gap: 16, minWidth: 0}}>
        {cell("Acting as", "r.kulkarni@ops", false)}
        <span className="fl-from-xwide" style={{fontSize: 10.5, color: C.muted, whiteSpace: "nowrap"}}>All actions are audit-logged</span>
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
