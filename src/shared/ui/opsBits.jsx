import React from "react";
import {PALETTE, alpha, FONT_SANS, FONT_SERIF, FONT_MONO, Icon, Kbd} from "./designSystem.jsx";

// opsBits.jsx — panel and table primitives, copied from the Dev Inspector.
// Fleet runs compact: the three button styles here are smaller than in the Clinics project.
// Relies on PALETTE, FONT_SANS, FONT_MONO, Icon from ds-bits.jsx (already on window).

const C = PALETTE;
const PANEL_SHADOW = C.shadow;

// ---- Extra icons (fall back to ds-bits Icon for everything else) ------------
function XI({name, size = 15, color = C.terra, stroke = 1.7}) {
  const p = {width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: stroke, strokeLinecap: "round", strokeLinejoin: "round"};
  switch (name) {
    case "database": return (<svg {...p}><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/></svg>);
    case "layers": return (<svg {...p}><path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/></svg>);
    case "upload": return (<svg {...p}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 9l5-5 5 5M12 4v12"/></svg>);
    case "terminal": return (<svg {...p}><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M13 15h4"/></svg>);
    case "monitor": return (<svg {...p}><rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></svg>);
    case "server": return (<svg {...p}><rect x="3" y="4" width="18" height="7" rx="1.5"/><rect x="3" y="13" width="18" height="7" rx="1.5"/><path d="M7 7.5h.01M7 16.5h.01"/></svg>);
    case "sliders": return (<svg {...p}><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/></svg>);
    case "pulse": return (<svg {...p}><path d="M3 12h4l3 8 4-16 3 8h4"/></svg>);
    case "copy": return (<svg {...p}><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>);
    case "refresh": return (<svg {...p}><path d="M21 12a9 9 0 1 1-2.6-6.3M21 4v5h-5"/></svg>);
    case "reset": return (<svg {...p}><path d="M3 12a9 9 0 1 0 9-9 9 9 0 0 0-6.3 2.6L3 8M3 4v4h4"/></svg>);
    case "trash": return (<svg {...p}><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>);
    case "external": return (<svg {...p}><path d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/></svg>);
    default: return <Icon name={name} size={size} color={color} stroke={stroke}/>;
  }
}

// ---- Buttons ----------------------------------------------------------------
const btnTerra = {
  background: C.terra, color: C.onAccent, border: 0,
  padding: "6px 13px", borderRadius: 999, fontSize: 12, fontWeight: 600,
  cursor: "pointer", fontFamily: FONT_SANS,
  display: "inline-flex", alignItems: "center", gap: 7,
};
const btnLine = {
  background: C.card, color: C.inkSoft, border: `1px solid ${C.line}`,
  padding: "5px 12px", borderRadius: 999, fontSize: 12, fontWeight: 500,
  cursor: "pointer", fontFamily: FONT_SANS,
  display: "inline-flex", alignItems: "center", gap: 7,
};
const btnDanger = {
  background: "transparent", color: C.red, border: `1px solid ${alpha(C.red, "66")}`,
  padding: "5px 12px", borderRadius: 999, fontSize: 12, fontWeight: 600,
  cursor: "pointer", fontFamily: FONT_SANS,
  display: "inline-flex", alignItems: "center", gap: 7,
};

// ---- Panel + header ---------------------------------------------------------
function Panel({children, style, accent}) {
  return (
    <div style={{
      background: C.card,
      border: `1px solid ${C.line}`,
      borderLeft: accent ? `3px solid ${accent}` : `1px solid ${C.line}`,
      borderRadius: 16, overflow: "hidden", boxShadow: PANEL_SHADOW,
      ...style,
    }}>{children}</div>
  );
}

function PanelHead({icon, title, caption, right, tone = "terra"}) {
  return (
    <div style={{
      padding: "13px 20px", background: C.cardAlt,
      borderBottom: `1px solid ${C.line}`,
      display: "flex", alignItems: "center", gap: 12,
    }}>
      {icon && (
        <div style={{
          width: 28, height: 28, borderRadius: 8, flexShrink: 0,
          background: C.card, border: `1px solid ${C.line}`,
          display: "flex", alignItems: "center", justifyContent: "center",
        }}><XI name={icon} size={15} color={tone === "terra" ? C.terra : tone}/></div>
      )}
      <div style={{flex: 1, minWidth: 0}}>
        <div style={{fontSize: 14, fontWeight: 600, color: C.ink, letterSpacing: -0.1}}>{title}</div>
        {caption && <div style={{fontSize: 11, color: C.muted, marginTop: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"}}>{caption}</div>}
      </div>
      {right}
    </div>
  );
}

// ---- Chips / tags / status --------------------------------------------------
function Chip({children}) {
  return (
    <span style={{
      fontSize: 11.5, fontFamily: FONT_MONO, fontWeight: 500,
      padding: "3px 9px", borderRadius: 6,
      background: C.bgDeep, color: C.inkSoft,
      border: `1px solid ${C.line}`, letterSpacing: 0.2, whiteSpace: "nowrap",
    }}>{children}</span>
  );
}

const TAG_TONES = {
  good: {bg: alpha(C.sage, "44"), fg: C.sageDark, dot: C.sageDark},
  warn: {bg: alpha(C.terraSoft, "66"), fg: C.rust, dot: C.terra},
  bad:  {bg: alpha(C.red, "1f"), fg: C.red, dot: C.red},
  muted:{bg: C.bgDeep, fg: C.muted, dot: C.mutedSoft},
  ink:  {bg: C.ink, fg: C.card, dot: C.red},
};
function Tag({children, tone = "muted", dot, pulse}) {
  const t = TAG_TONES[tone] || TAG_TONES.muted;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 6,
      padding: "3px 10px", borderRadius: 999,
      background: t.bg, color: t.fg, fontSize: 11, fontWeight: 600, letterSpacing: 0.2,
      whiteSpace: "nowrap",
    }}>
      {(dot || pulse) && <span style={{width: 6, height: 6, borderRadius: 99, background: t.dot, animation: pulse ? "pulse 1.6s ease-in-out infinite" : "none"}}/>}
      {children}
    </span>
  );
}

function OpTag({op}) {
  const map = {CREATE: "good", INSERT: "good", UPDATE: "warn", DELETE: "bad"};
  const t = TAG_TONES[map[op] || "muted"];
  return (
    <span style={{
      fontSize: 11, fontFamily: FONT_MONO, fontWeight: 700, letterSpacing: 0.5,
      padding: "2px 8px", borderRadius: 5, background: t.bg, color: t.fg,
    }}>{op}</span>
  );
}

function StatusDot({tone = "muted", label, pulse}) {
  const tones = {good: C.sageDark, bad: C.redInk, warn: C.terraInk, muted: C.muted, ink: C.inkSoft};
  const c = tones[tone] || tones.muted;
  return (
    <span style={{display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 500, color: c}}>
      <span style={{width: 7, height: 7, borderRadius: 99, background: c, animation: pulse ? "pulse 1.6s ease-in-out infinite" : "none"}}/>
      {label}
    </span>
  );
}

function Mono({children, color, size = 13, weight = 500, breakAll}) {
  return <span style={{fontFamily: FONT_MONO, fontSize: size, color: color || C.inkSoft, fontWeight: weight, wordBreak: breakAll ? "break-all" : "normal"}}>{children}</span>;
}

// ---- Key/value row ----------------------------------------------------------
function KV({label, children, value, tone, mono, last, labelWidth = 170, breakAll}) {
  const tones = {good: C.sageDark, bad: C.rust, warn: C.terra, link: C.terra};
  const col = tones[tone] || C.ink;
  return (
    <div style={{
      display: "grid", gridTemplateColumns: `${labelWidth}px 1fr`,
      alignItems: "start", gap: 18,
      padding: "11px 20px",
      borderBottom: last ? "none" : `1px solid ${C.lineSoft}`,
    }}>
      <span style={{fontSize: 13, color: C.muted, fontWeight: 500}}>{label}</span>
      <span style={{
        fontSize: 13.5, color: col, minWidth: 0,
        fontFamily: mono ? FONT_MONO : FONT_SANS,
        wordBreak: breakAll ? "break-all" : "break-word", lineHeight: 1.5,
      }}>{children != null ? children : value}</span>
    </div>
  );
}

// ---- Stat card --------------------------------------------------------------
function StatCard({icon, label, value, sub, tone = "muted", emphasize}) {
  const tones = {
    good: {fg: C.sageDark, ic: C.sageDark, rail: C.sageDark},
    warn: {fg: C.rust, ic: C.terra, rail: C.terra},
    bad:  {fg: C.red, ic: C.red, rail: C.red},
    muted:{fg: C.ink, ic: C.muted, rail: C.line},
  };
  const t = tones[tone] || tones.muted;
  return (
    <div style={{
      background: C.card, border: `1px solid ${C.line}`,
      borderLeft: emphasize ? `3px solid ${t.rail}` : `1px solid ${C.line}`,
      borderRadius: 14, padding: "16px 18px", boxShadow: PANEL_SHADOW,
    }}>
      <div style={{display: "flex", alignItems: "center", justifyContent: "space-between"}}>
        <span style={{fontSize: 11, fontWeight: 700, letterSpacing: 0.7, textTransform: "uppercase", color: C.muted}}>{label}</span>
        {icon && (
          <span style={{
            width: 26, height: 26, borderRadius: 7, background: alpha(t.ic, "1f"), color: t.ic,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}><XI name={icon} size={14} color={t.ic}/></span>
        )}
      </div>
      <div style={{display: "flex", alignItems: "baseline", gap: 7, marginTop: 10}}>
        <span style={{fontSize: 38, fontWeight: 700, color: emphasize ? t.fg : C.ink, letterSpacing: -1, lineHeight: 1}}>{value}</span>
      </div>
      <div style={{fontSize: 12, color: C.muted, marginTop: 8}}>{sub}</div>
    </div>
  );
}

// ---- Grid table -------------------------------------------------------------
// cols: [{label, w, align}], rows: [{cells:[node...], tone}]
function GridTable({cols, rows, empty}) {
  const tmpl = cols.map(c => c.w || "1fr").join(" ");
  const rowTones = {bad: C.red, warn: C.terra, good: C.sageDark};
  return (
    <div>
      <div style={{
        display: "grid", gridTemplateColumns: tmpl, gap: 16,
        padding: "10px 22px", background: C.cardAlt, borderBottom: `1px solid ${C.lineSoft}`,
      }}>
        {cols.map((c, i) => (
          <span key={i} style={{
            fontSize: 10, fontWeight: 700, letterSpacing: 0.8, textTransform: "uppercase",
            color: C.muted, justifySelf: c.align === "end" ? "end" : "start",
          }}>{c.label}</span>
        ))}
      </div>
      {rows.length === 0 && (
        <div style={{padding: "22px", textAlign: "center", fontSize: 13, color: C.muted}}>{empty || "No rows"}</div>
      )}
      {rows.map((r, ri) => {
        const rail = r.tone ? rowTones[r.tone] : null;
        return (
          <div key={ri} style={{
            display: "grid", gridTemplateColumns: tmpl, gap: 16,
            padding: "13px 22px", alignItems: "center",
            borderBottom: ri < rows.length - 1 ? `1px solid ${C.lineSoft}` : "none",
            background: rail ? alpha(rail, "0d") : "transparent", position: "relative",
          }}>
            {rail && <span style={{position: "absolute", left: 0, top: 8, bottom: 8, width: 3, background: rail, borderRadius: 2}}/>}
            {r.cells.map((cell, ci) => (
              <span key={ci} style={{justifySelf: cols[ci].align === "end" ? "end" : "start", minWidth: 0, maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"}}>{cell}</span>
            ))}
          </div>
        );
      })}
    </div>
  );
}

export {
  C, PANEL_SHADOW, XI, btnTerra, btnLine, btnDanger, Panel, PanelHead, Chip, Tag, OpTag, StatusDot, Mono, KV, StatCard, GridTable,
};
