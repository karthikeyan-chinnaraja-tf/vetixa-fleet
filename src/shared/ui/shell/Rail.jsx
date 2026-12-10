// Rail.jsx — the side menu. Two levels: a strip of sections, and the selected section's pages beside it.
// - Choosing a section shows its pages; it does not leave the current page.
// - A strip badge counts the pages in a section that need attention.
// - The panel ends with red pages from the other sections, so a problem is never hidden behind a section.
// - Highlight: the pill behind a section's icon marks the section whose pages are showing. It is solid when
//   that is also the section you are in, and a quiet tint when you are only looking. The current page in the
//   panel carries the same tint.
// - Wide windows: the panel can be collapsed to the strip (round button at the foot of the strip, or Ctrl B).
// - Mid-width windows: always the strip; a section's pages open as an overlay.
// - Narrow windows: the sections become a bar along the bottom and the pages open as a sheet above it.
import React from "react";
import {FONT_SANS, FONT_MONO, alpha} from "../designSystem.jsx";
import {C} from "../opsBits.jsx";
import {FI} from "../fleetBits.jsx";
import {MENU_STRIP, MENU_PANEL} from "../menu.js";
import {menuFor, sectionOf, sectionAlert, urgentElsewhere} from "./navigation.js";

// Top bar (42) plus environment strip (28). The menu sticks just under them.
const STICK_TOP = 70;
// Height of the bottom bar on a narrow screen.
const BAR_HEIGHT = 56;
const toneColor = tone => (tone === "red" ? C.red : tone === "terra" ? C.terra : null);
const isTyping = el => !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);

function Badge({it}) {
  if (it.count == null) return null;
  return (
    <span style={{
      minWidth: 20, height: 17, padding: "0 5px", borderRadius: 99, flexShrink: 0,
      display: "inline-flex", alignItems: "center", justifyContent: "center",
      fontFamily: FONT_MONO, fontSize: 10, fontWeight: 600,
      background: toneColor(it.accent) || C.bgDeep, color: it.accent ? C.onAccent : C.inkSoft,
    }}>{it.count}</span>
  );
}

// One page link in the panel.
function Item({it, active, T}) {
  const isActive = it.id === active;
  return (
    <a href={it.href || undefined} aria-current={isActive ? "page" : undefined} style={{
      display: "flex", alignItems: "center", gap: 8, textDecoration: "none", position: "relative",
      padding: it.sub ? "5px 8px 5px 20px" : "6px 8px 6px 10px", borderRadius: 8,
      background: isActive ? alpha(C.terra, "24") : "transparent",
    }}>
      {it.sub && <span aria-hidden="true" style={{position: "absolute", left: 11, top: 0, height: "50%", width: 6, borderLeft: `1px solid ${C.line}`, borderBottom: `1px solid ${C.line}`, borderBottomLeftRadius: 4}}/>}
      <span style={{flex: 1, minWidth: 0, display: "flex", flexDirection: "column"}}>
        <span style={{
          fontSize: it.sub ? 12 : 12.5, fontWeight: isActive ? 600 : 500,
          color: isActive ? T.railActiveFg : T.railFg,
          overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
        }}>{it.label}</span>
        {it.tag && <span style={{fontSize: 10, lineHeight: 1.3, color: T.railSection}}>{it.tag}</span>}
      </span>
      <Badge it={it}/>
    </a>
  );
}

// One section on the strip (or on the bottom bar).
function StripButton({group, shown, here, onClick, T, ground}) {
  const alert = sectionAlert(group);
  const title = alert ? `${group.section} · needs attention: ${alert.pages.join(", ")}` : group.section;
  const solid = shown && here;
  return (
    <button onClick={onClick} aria-pressed={shown} aria-current={here ? "true" : undefined} title={title} style={{
      display: "flex", flexDirection: "column", alignItems: "center", gap: 2, minWidth: 0,
      padding: "4px 0 3px", border: 0, background: "transparent", cursor: "pointer", fontFamily: FONT_SANS,
    }}>
      <span style={{
        position: "relative", width: 44, height: 26, borderRadius: 99, display: "flex", alignItems: "center", justifyContent: "center",
        background: solid ? C.terra : shown ? alpha(C.ink, "1c") : "transparent",
      }}>
        <FI name={group.icon} size={16} color={solid ? C.onAccent : here ? C.terra : shown ? C.ink : T.railFg}/>
        {alert && (
          <span style={{
            position: "absolute", top: -4, right: -3, minWidth: 14, height: 14, padding: "0 3px", borderRadius: 99,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontFamily: FONT_MONO, fontSize: 9, fontWeight: 700, lineHeight: 1,
            background: toneColor(alert.tone), color: C.onAccent, boxShadow: `0 0 0 2px ${ground}`,
          }}>{alert.n}</span>
        )}
      </span>
      <span style={{fontSize: 9, fontWeight: shown || here ? 700 : 500, letterSpacing: 0.1, lineHeight: 1.3, color: here ? C.terraInk : shown ? C.ink : C.muted}}>{group.short}</span>
      {/* You are in this section but looking at another one. */}
      <span aria-hidden="true" style={{width: 14, height: 2, borderRadius: 2, background: here && !shown ? C.terra : "transparent"}}/>
    </button>
  );
}

// The pages of one section, then red pages from everywhere else.
function Panel({groups, group, here, active, T, onBack}) {
  const elsewhere = urgentElsewhere(groups, group);
  return (
    <React.Fragment>
      <div style={{padding: "10px 9px 8px 11px", borderBottom: `1px solid ${C.lineSoft}`}}>
        <div style={{fontSize: 13, fontWeight: 600, color: C.ink, lineHeight: 1.3}}>{group.section}</div>
        <div style={{fontSize: 10.5, color: C.muted, lineHeight: 1.4, marginTop: 1}}>{group.about}</div>
        {group !== here && (
          <button onClick={onBack} style={{
            marginTop: 6, padding: "2px 8px 2px 5px", borderRadius: 6, cursor: "pointer", fontFamily: FONT_SANS,
            display: "inline-flex", alignItems: "center", gap: 3, fontSize: 10.5, fontWeight: 500,
            background: "transparent", border: `1px solid ${C.line}`, color: C.inkSoft,
          }}><FI name="chevLeft" size={10} color={C.inkSoft} stroke={2}/>Back to {here.section}</button>
        )}
      </div>
      <div className="fl-railscroll" style={{flex: 1, minHeight: 0, overflowY: "auto", padding: "7px 7px 10px", display: "flex", flexDirection: "column", gap: 2}}>
        {group.items.map(it => <Item key={it.id} it={it} active={active} T={T}/>)}
      </div>
      {elsewhere.length > 0 && (
        <div style={{borderTop: `1px solid ${C.lineSoft}`, padding: "8px 7px 9px"}}>
          <div style={{fontSize: 9.5, fontWeight: 700, letterSpacing: 0.9, textTransform: "uppercase", color: T.railSection, padding: "0 4px 4px"}}>Needs attention elsewhere</div>
          {elsewhere.map(it => (
            <a key={it.id} href={it.href} style={{display: "flex", alignItems: "center", gap: 8, textDecoration: "none", padding: "3px 4px", borderRadius: 6}}>
              <span aria-hidden="true" style={{width: 6, height: 6, borderRadius: 99, background: C.red, flexShrink: 0}}/>
              <span className="fl-nw" style={{flex: 1, minWidth: 0, fontSize: 11.5, color: C.inkSoft}}>{it.label}</span>
              <span style={{fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 600, color: C.redInk}}>{it.count}</span>
            </a>
          ))}
        </div>
      )}
    </React.Fragment>
  );
}

function Rail({active, T, menu, viewport = "wide", mode = "sample"}) {
  const groups = React.useMemo(() => menuFor(mode, active), [mode, active]);
  const here = sectionOf(groups, active);
  const collapsed = viewport === "wide" ? menu.collapsed : true;
  // Each page mounts its own shell, so both of these reset to the current section on arrival.
  const [shownName, setShown] = React.useState(here.section);
  const shown = groups.find(g => g.section === shownName) || here;
  const [overlay, setOverlay] = React.useState(false); // collapsed only: the panel floating over the page

  React.useEffect(() => {
    const onKey = e => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "b" && !isTyping(e.target)) { e.preventDefault(); menu.toggle(); }
      if (e.key === "Escape") setOverlay(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const pick = group => {
    if (collapsed) setOverlay(!(overlay && group === shown));
    setShown(group.section);
  };
  // With the panel hidden nothing is being looked at, so the pill sits on the section you are in.
  const isShown = g => (collapsed && !overlay ? g === here : g === shown);
  const panel = <Panel groups={groups} group={shown} here={here} active={active} T={T} onBack={() => setShown(here.section)}/>;
  const panelBox = {display: "flex", flexDirection: "column", minWidth: 0, minHeight: 0, background: T.railBg};

  // ---- Narrow: a bar along the bottom, pages in a sheet above it ----
  if (viewport === "narrow") {
    return (
      <React.Fragment>
        {overlay && <div onClick={() => setOverlay(false)} style={{position: "fixed", inset: 0, zIndex: 38, background: alpha(C.ink, "55")}}/>}
        {overlay && (
          <div style={{
            ...panelBox, position: "fixed", left: 0, right: 0, bottom: BAR_HEIGHT, zIndex: 39, maxHeight: "70vh",
            borderTop: `1px solid ${T.railLine}`, borderRadius: "14px 14px 0 0", overflow: "hidden", boxShadow: `0 -8px 24px ${alpha(C.ink, "24")}`,
          }}>{panel}</div>
        )}
        <nav aria-label="Fleet" style={{
          position: "fixed", left: 0, right: 0, bottom: 0, height: BAR_HEIGHT, zIndex: 40, boxSizing: "border-box",
          display: "grid", gridTemplateColumns: `repeat(${groups.length}, minmax(0, 1fr))`, alignItems: "center",
          background: C.cardAlt, borderTop: `1px solid ${T.railLine}`, padding: "4px 4px 2px",
        }}>
          {groups.map(g => <StripButton key={g.section} group={g} here={g === here} shown={isShown(g)} onClick={() => pick(g)} T={T} ground={C.cardAlt}/>)}
        </nav>
      </React.Fragment>
    );
  }

  // ---- Wide and mid: the strip, with the panel beside it or floating over the page ----
  return (
    <nav aria-label="Fleet" onMouseLeave={() => setOverlay(false)}
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOverlay(false); }}
      style={{
        position: "sticky", top: STICK_TOP, alignSelf: "start", height: `calc(100vh - ${STICK_TOP}px)`, zIndex: 20,
        display: "grid", gridTemplateColumns: collapsed ? `${MENU_STRIP}px` : `${MENU_STRIP}px minmax(0, 1fr)`,
        borderRight: `1px solid ${T.railLine}`,
      }}>
      <div style={{background: C.cardAlt, borderRight: collapsed ? "none" : `1px solid ${T.railLine}`, padding: "8px 0", display: "flex", flexDirection: "column", gap: 3, minHeight: 0}}>
        {groups.map(g => <StripButton key={g.section} group={g} here={g === here} shown={isShown(g)} onClick={() => pick(g)} T={T} ground={C.cardAlt}/>)}
        {viewport === "wide" && (
          <button onClick={() => { setOverlay(false); menu.toggle(); }} aria-pressed={menu.collapsed}
            aria-label={menu.collapsed ? "Open the menu" : "Collapse the menu"} title={`${menu.collapsed ? "Open" : "Collapse"} the menu · Ctrl B`} style={{
              marginTop: "auto", alignSelf: "center", width: 28, height: 28, padding: 0, borderRadius: 99, flexShrink: 0, cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              background: T.railBg, border: `1px solid ${C.line}`,
            }}>
            <FI name={menu.collapsed ? "chevRight" : "chevLeft"} size={13} color={C.inkSoft} stroke={2}/>
          </button>
        )}
      </div>

      {!collapsed && <div style={panelBox}>{panel}</div>}
      {collapsed && overlay && (
        <div style={{
          ...panelBox, position: "absolute", left: MENU_STRIP, top: 0, bottom: 0, width: MENU_PANEL + 14,
          borderLeft: `1px solid ${T.railLine}`, borderRight: `1px solid ${T.railLine}`, boxShadow: `8px 0 20px ${alpha(C.ink, "1f")}`,
        }}>{panel}</div>
      )}
    </nav>
  );
}

export {Rail};
