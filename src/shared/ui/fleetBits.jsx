import React from "react";
import {PALETTE, alpha, FONT_SANS, FONT_SERIF, FONT_MONO} from "./designSystem.jsx";
import {XI} from "./opsBits.jsx";

// fleet-bits.jsx — Fleet (internal control plane) shared bits.
// Loaded AFTER ../ds-bits.jsx AND ../dev-inspector-bits.jsx.
// Reuses PALETTE / FONT_* / Icon / Kbd / XI / Mono / btnLine / btnTerra from those files;
// only adds what the control plane genuinely needs on top.

const C = PALETTE;

// ---- Themes: three colour themes, one chrome. The colours live in index.html as CSS variables. ----
const THEMES = {
  cream: {id: "cream", label: "Cream", note: "Warm, the same palette as the Clinics app"},
  light: {id: "light", label: "Light", note: "Neutral white and grey"},
  dark: {id: "dark", label: "Dark", note: "Deep bluish black, for low light"},
};

// Layout tokens are the same in every theme. Pages read them through useT().
const CHROME = {
  topBg: "var(--c-top-bg)", topFg: "var(--c-top-fg)", topSub: "var(--c-top-sub)", topLine: "var(--c-top-line)", topWell: "var(--c-top-well)",
  railBg: C.card, railLine: C.line, railFg: C.inkSoft, railSection: C.mutedSoft,
  railActiveBg: C.cardAlt, railActiveFg: C.terraInk, railRail: C.terra,
  envBg: C.terra, envFg: C.onAccent, envLine: "transparent",
  rowPadY: 8, cardRadius: 12, headRadius: 12, gap: 12, showEnvStrip: true,
};
const ThemeCtx = React.createContext(CHROME);
const useT = () => React.useContext(ThemeCtx);

// ---- Fleet-only glyphs. Falls back to the ops catalog (XI) → ds-bits Icon. ----
function FI({name, size = 14, color = "currentColor", stroke = 1.6}) {
  const p = {width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: stroke, strokeLinecap: "round", strokeLinejoin: "round"};
  switch (name) {
    case "grid": return (<svg {...p}><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>);
    case "org": return (<svg {...p}><rect x="9" y="2" width="6" height="6" rx="1.5"/><rect x="2" y="16" width="6" height="6" rx="1.5"/><rect x="16" y="16" width="6" height="6" rx="1.5"/><path d="M12 8v4M5 16v-2h14v2"/></svg>);
    case "wand": return (<svg {...p}><path d="M4 20L16 8M14 4l1.2 2.8L18 8l-2.8 1.2L14 12l-1.2-2.8L10 8l2.8-1.2L14 4zM19.5 13l.7 1.6 1.8.7-1.8.7-.7 1.6-.7-1.6-1.8-.7 1.8-.7.7-1.6z"/></svg>);
    case "siren": return (<svg {...p}><path d="M6 17a6 6 0 0 1 12 0v2H6v-2zM12 5V2M4.2 8.2L2.5 6.5M19.8 8.2l1.7-1.7M3 22h18"/></svg>);
    case "rocket": return (<svg {...p}><path d="M12 2c3.5 2.2 5.5 6 5.5 10.5L15 18H9l-2.5-5.5C6.5 8 8.5 4.2 12 2z"/><circle cx="12" cy="10" r="2"/><path d="M9 18l-2.5 4M15 18l2.5 4"/></svg>);
    case "flag": return (<svg {...p}><path d="M5 22V3M5 4h11l-2 4 2 4H5"/></svg>);
    case "gauge": return (<svg {...p}><path d="M4 18a9 9 0 1 1 16 0"/><path d="M12 14l4-4"/><circle cx="12" cy="15" r="1.4"/></svg>);
    case "shieldCheck": return (<svg {...p}><path d="M12 3l8 3v6c0 5-3.5 8.5-8 9-4.5-.5-8-4-8-9V6l8-3z"/><path d="M8.8 12l2.2 2.2 4.2-4.4"/></svg>);
    case "wifiOff": return (<svg {...p}><path d="M2 4l20 20M8.8 15.5a5 5 0 0 1 6 0M5.5 12a10 10 0 0 1 4-2.3M18.5 12a10 10 0 0 0-3-1.9M2.5 8.5A15 15 0 0 1 7 6M21.5 8.5A15 15 0 0 0 12 4.5M12 19h.01"/></svg>);
    case "arrowUR": return (<svg {...p}><path d="M7 17L17 7M8 7h9v9"/></svg>);
    case "up": return (<svg {...p}><path d="M12 19V5M6 11l6-6 6 6"/></svg>);
    case "down": return (<svg {...p}><path d="M12 5v14M6 13l6 6 6-6"/></svg>);
    case "coin": return (<svg {...p}><ellipse cx="12" cy="6.5" rx="8" ry="3.5"/><path d="M4 6.5v11c0 1.9 3.6 3.5 8 3.5s8-1.6 8-3.5v-11M4 12c0 1.9 3.6 3.5 8 3.5s8-1.6 8-3.5"/></svg>);
    case "chevDown": return (<svg {...p}><path d="M6 9l6 6 6-6"/></svg>);
    case "chevLeft": return (<svg {...p}><path d="M15 6l-6 6 6 6"/></svg>);
    case "chevRight": return (<svg {...p}><path d="M9 6l6 6-6 6"/></svg>);
    case "pause": return (<svg {...p}><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>);
    default: return <XI name={name} size={size} color={color} stroke={stroke}/>;
  }
}

// ---- Tones ----
const TONE = {
  ok:    {fg: C.sageDark, bg: alpha(C.sage, "33"), line: alpha(C.sage, "77"), label: "Healthy"},
  warn:  {fg: C.rust,     bg: alpha(C.terraSoft, "55"), line: C.terraSoft, label: "Degraded"},
  crit:  {fg: C.redInk,  bg: alpha(C.red, "1f"), line: alpha(C.red, "55"), label: "Critical"},
  idle:  {fg: C.inkSoft,  bg: C.bgDeep, line: C.line, label: "Idle"},
  info:  {fg: C.terraInk, bg: alpha(C.terraSoft, "33"), line: C.terraSoft, label: "Info"},
};

// ---- Primitives ----
function Pill({tone = "idle", children, dot = true, pulse}) {
  const t = TONE[tone];
  return <span style={{
    display: "inline-flex", alignItems: "center", gap: 5, whiteSpace: "nowrap",
    fontSize: 10, fontWeight: 700, letterSpacing: 0.5, textTransform: "uppercase",
    padding: "3px 9px", borderRadius: 999, background: t.bg, color: t.fg,
  }}>
    {dot && <span style={{width: 5, height: 5, borderRadius: 99, background: t.fg, animation: pulse ? "pulse 1.6s ease-in-out infinite" : "none"}}/>}
    {children}
  </span>;
}

// Mono comes from dev-inspector-bits. Code = compact mono tag chip.
function Code({children, tone}) {
  const t = tone ? TONE[tone] : null;
  return <span style={{
    fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 500, letterSpacing: 0.2,
    padding: "2px 7px", borderRadius: 5, whiteSpace: "nowrap",
    background: t ? t.bg : C.bgDeep, color: t ? t.fg : C.inkSoft,
  }}>{children}</span>;
}

function Card({children, pad = 0, style}) {
  const T = useT();
  // fl-card: when a table inside is wider than the card, the card scrolls sideways instead of clipping it (index.html).
  return <div className="fl-card fl-railscroll" style={{
    background: C.card, border: `1px solid ${C.line}`, borderRadius: T.cardRadius,
    boxShadow: C.shadow,
    padding: pad, overflowX: "auto", overflowY: "hidden", ...style,
  }}>{children}</div>;
}

function CardHead({icon, title, caption, right, tone = "terra"}) {
  return <div style={{
    padding: "7px 14px", background: C.cardAlt, borderBottom: `1px solid ${C.line}`,
    display: "flex", alignItems: "center", flexWrap: "wrap", gap: "6px 10px",
  }}>
    {icon && <div style={{
      width: 25, height: 25, borderRadius: 7, flexShrink: 0,
      background: C.card, border: `1px solid ${C.line}`,
      display: "flex", alignItems: "center", justifyContent: "center",
    }}><FI name={icon} size={13} color={tone === "terra" ? C.terra : tone}/></div>}
    <div style={{flex: "1 1 140px", minWidth: 0, overflowWrap: "anywhere"}}>
      <div style={{fontSize: 12.5, fontWeight: 600, letterSpacing: -0.1}}>{title}</div>
      {caption && <div style={{fontSize: 10.5, color: C.muted, marginTop: 1}}>{caption}</div>}
    </div>
    {right}
  </div>;
}

// Same section-group header as ds-bits' InspectorGroup, but the icon chip routes
// through FI so fleet glyphs (org, database, coin, layers, rocket…) actually render.
function FleetGroup({icon, title, caption, count, status, children, last}) {
  const map = {
    complete: {bg: alpha(C.sage, "44"), fg: C.sageDark, label: "Complete"},
    partial:  {bg: alpha(C.terraSoft, "66"), fg: C.rust, label: "1 missing"},
    defaults: {bg: C.bgDeep, fg: C.muted, label: "Defaults"},
  };
  const s = map[status];
  return (
    <div style={{borderBottom: last ? "none" : `1px solid ${C.line}`}}>
      <div style={{
        padding: "8px 16px", background: C.cardAlt,
        display: "flex", alignItems: "center", gap: 12,
        borderBottom: `1px solid ${C.line}`,
      }}>
        <div style={{
          width: 26, height: 26, borderRadius: 7, flexShrink: 0,
          background: C.card, border: `1px solid ${C.line}`,
          display: "flex", alignItems: "center", justifyContent: "center",
        }}><FI name={icon} size={14} color={C.terra}/></div>
        <div style={{flex: 1, minWidth: 0}}>
          <div style={{fontSize: 13, fontWeight: 600, color: C.ink, letterSpacing: -0.1}}>{title}</div>
          <div style={{fontSize: 11, color: C.muted, marginTop: 1}}>{caption}</div>
        </div>
        {count && <span style={{fontSize: 11, color: C.muted, fontFamily: FONT_MONO, whiteSpace: "nowrap"}}>{count}</span>}
        {s && (
          <span style={{
            fontSize: 10, padding: "3px 8px", borderRadius: 999, background: s.bg, color: s.fg,
            fontWeight: 600, letterSpacing: 0.3, whiteSpace: "nowrap",
            display: "inline-flex", alignItems: "center", gap: 5,
          }}>
            <span style={{width: 5, height: 5, borderRadius: 99, background: s.fg}}/>{s.label}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

// Column header strip for tables
function ColHead({cols, grid, gap = 12}) {
  // fl-colhead marks its card as a table, so on a narrow screen the rows keep a readable width and the card scrolls (index.html).
  return <div className="fl-colhead" style={{
    display: "grid", gridTemplateColumns: grid, gap,
    padding: "5px 14px", background: C.cardAlt, borderBottom: `1px solid ${C.line}`,
  }}>
    {cols.map((c, i) => <div key={i} style={{
      fontSize: 9.5, fontWeight: 700, letterSpacing: 0.8, textTransform: "uppercase",
      color: C.muted, textAlign: c.right ? "right" : "left", minWidth: 0,
      whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
    }}>{c.label}</div>)}
  </div>;
}

// Thin meter bar
function Bar({pct, tone = "ok", w = "100%", h = 4}) {
  return <div style={{width: w, height: h, borderRadius: 99, background: C.line, overflow: "hidden"}}>
    <div style={{width: Math.min(100, pct) + "%", height: "100%", borderRadius: 99, background: TONE[tone].fg}}/>
  </div>;
}

// Sparkline — plain polyline, no library
function Spark({data, tone = "ok", w = 68, h = 20}) {
  const min = Math.min(...data), max = Math.max(...data), span = max - min || 1;
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - ((v - min) / span) * (h - 3) - 1.5}`).join(" ");
  return <svg width={w} height={h} style={{display: "block", overflow: "visible"}}>
    <polyline points={pts} fill="none" stroke={TONE[tone].fg} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.85"/>
  </svg>;
}

function Dot({tone = "ok", size = 7, pulse}) {
  return <span style={{
    width: size, height: size, borderRadius: 99, flexShrink: 0, background: TONE[tone].fg,
    boxShadow: `0 0 0 3px ${alpha(TONE[tone].fg, "22")}`,
    animation: pulse ? "pulse 1.6s ease-in-out infinite" : "none",
  }}/>;
}

function OrgMark({code, color, size = 28, radius = 8}) {
  return <div style={{
    width: size, height: size, borderRadius: radius, flexShrink: 0, background: color, color: "#fff", /* org colours are data and stay mid-tone in every theme */
    display: "flex", alignItems: "center", justifyContent: "center",
    fontFamily: FONT_SERIF, fontSize: size * 0.42, fontWeight: 500, letterSpacing: 0.2,
  }}>{code}</div>;
}

// btnLine / btnTerra / btnDanger come from dev-inspector-bits — same metrics as the
// Dev inspector so the two ops surfaces stay identical. Only the ink CTA is new here.
const btnInk = {
  display: "inline-flex", alignItems: "center", gap: 7,
  background: C.ink, color: C.card, border: 0, padding: "6px 13px",
  borderRadius: 999, fontSize: 12, fontWeight: 600,
  cursor: "pointer", fontFamily: FONT_SANS, whiteSpace: "nowrap",
};

export {
  THEMES, CHROME, ThemeCtx, useT, FI, TONE, Pill, Code, Card, CardHead, ColHead, FleetGroup, Bar, Spark, Dot, OrgMark, btnInk,
};
