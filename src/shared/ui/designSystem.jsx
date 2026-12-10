// designSystem.jsx — tokens, icons and inspector rows copied from the Clinics project.
// Fleet runs compact: InspectorRow is shorter here than in the Clinics project.
import React from "react";

// Shared bits for the Vaccinations, Prescriptions, and System screens
// Import once: <script type="text/babel" src="ds-bits.jsx"></script>

// terra is for fills, icons and lines; terraInk is the same hue dark enough to read as text.
// Every colour is a CSS variable. index.html defines the values for the cream, light and dark themes,
// so switching theme is one attribute on <html> and nothing re-renders.
const PALETTE = {
  bg: "var(--c-bg)", bgDeep: "var(--c-bg-deep)", card: "var(--c-card)", cardAlt: "var(--c-card-alt)",
  ink: "var(--c-ink)", inkSoft: "var(--c-ink-soft)", muted: "var(--c-muted)", mutedSoft: "var(--c-muted-soft)",
  line: "var(--c-line)", lineSoft: "var(--c-line-soft)",
  sage: "var(--c-sage)", sageDark: "var(--c-sage-dark)",
  terra: "var(--c-terra)", terraInk: "var(--c-terra-ink)", terraSoft: "var(--c-terra-soft)", rust: "var(--c-rust)",
  red: "var(--c-red)", redInk: "var(--c-red-ink)",
  onAccent: "var(--c-on-accent)",
  codeBg: "var(--c-code-bg)", codeFg: "var(--c-code-fg)", codeDim: "var(--c-code-dim)", codeOk: "var(--c-code-ok)", codeWarn: "var(--c-code-warn)",
  shadow: "var(--c-shadow)",
};

// A colour at reduced strength. `hex` is the two-digit alpha the old palette appended, e.g. "33".
const alpha = (color, hex) => `color-mix(in srgb, ${color} ${Math.round((parseInt(hex, 16) / 255) * 100)}%, transparent)`;

const FONT_SANS = "'Poppins', system-ui, sans-serif";
const FONT_SERIF = "'Newsreader', 'Instrument Serif', Georgia, serif";
const FONT_MONO = "'Geist Mono', 'JetBrains Mono', ui-monospace, monospace";

const Asterisk = () => <span style={{color: PALETTE.terraInk, marginLeft: 3, fontWeight: 500}}>*</span>;

const btnGhost = {
  background: "transparent", border: `1px solid ${PALETTE.line}`,
  padding: "9px 18px", borderRadius: 999, fontSize: 13,
  color: PALETTE.inkSoft, cursor: "pointer", fontFamily: FONT_SANS,
};
const btnPrimary = {
  background: PALETTE.ink, color: PALETTE.card, border: 0,
  padding: "10px 22px", borderRadius: 999, fontSize: 13, fontWeight: 600,
  cursor: "pointer", fontFamily: FONT_SANS,
};

function Icon({name, size = 14, color = "currentColor", stroke = 1.6}) {
  const props = {width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: stroke, strokeLinecap: "round", strokeLinejoin: "round"};
  switch (name) {
    case "back": return (<svg {...props}><path d="M15 6l-6 6 6 6"/></svg>);
    case "chev": return (<svg {...props}><path d="M9 6l6 6-6 6"/></svg>);
    case "chevDown": return (<svg {...props}><path d="M6 9l6 6 6-6"/></svg>);
    case "refresh": return (<svg {...props}><path d="M20 11a8 8 0 0 0-14.3-4.9L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.3 4.9L20 16"/><path d="M20 20v-4h-4"/></svg>);
    case "check": return (<svg {...props}><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>);
    case "checkDouble": return (<svg {...props}><path d="M1 12.5l4.5 4.5L13 9.5M9 12.5l4.5 4.5L23 7.5"/></svg>);
    case "x": return (<svg {...props}><path d="M6 6l12 12M18 6L6 18"/></svg>);
    case "plus": return (<svg {...props}><path d="M12 5v14M5 12h14"/></svg>);
    case "search": return (<svg {...props}><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>);
    case "more": return (<svg {...props}><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg>);
    case "alert": return (<svg {...props}><path d="M10.3 3.86l-8.05 14a1.5 1.5 0 0 0 1.3 2.24h16.06a1.5 1.5 0 0 0 1.3-2.24l-8.04-14a1.5 1.5 0 0 0-2.57 0z"/><path d="M12 9v4M12 17h.01"/></svg>);
    case "info": return (<svg {...props}><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5h.01"/></svg>);
    case "filter": return (<svg {...props}><path d="M3 4h18l-7 9v7l-4-2v-5L3 4z"/></svg>);
    case "calendar": return (<svg {...props}><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/></svg>);
    case "clock": return (<svg {...props}><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>);
    case "syringe": return (<svg {...props}><path d="M17 3l4 4M19 5l-9 9-3-1-1-3 9-9M10 14l-3 3-3-1-1-3 3-3"/></svg>);
    case "pill": return (<svg {...props}><rect x="2" y="9" width="20" height="6" rx="3" transform="rotate(-45 12 12)"/><path d="M8.5 8.5l7 7"/></svg>);
    case "paw": return (<svg {...props}><circle cx="6.5" cy="9.5" r="1.8"/><circle cx="12" cy="6" r="1.8"/><circle cx="17.5" cy="9.5" r="1.8"/><circle cx="20" cy="14.5" r="1.5"/><circle cx="4" cy="14.5" r="1.5"/><path d="M8 19a4 4 0 0 1 8 0c0 1.7-1.8 2.5-4 2.5S8 20.7 8 19z"/></svg>);
    case "building": return (<svg {...props}><path d="M3 21h18M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2"/></svg>);
    case "user": return (<svg {...props}><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>);
    case "users": return (<svg {...props}><circle cx="9" cy="8" r="3.5"/><path d="M2 21a7 7 0 0 1 14 0"/><circle cx="17" cy="9" r="3"/><path d="M16 21a6 6 0 0 1 7-5.9"/></svg>);
    case "stethoscope": return (<svg {...props}><path d="M6 3v6a5 5 0 0 0 10 0V3M6 3h2M14 3h2"/><circle cx="18" cy="14" r="2.5"/><path d="M11 13.9V17a4 4 0 0 0 5 3.9"/></svg>);
    case "shield": return (<svg {...props}><path d="M12 3l8 3v6c0 5-3.5 8.5-8 9-4.5-.5-8-4-8-9V6l8-3z"/></svg>);
    case "history": return (<svg {...props}><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/></svg>);
    case "gear": return (<svg {...props}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>);
    case "key": return (<svg {...props}><circle cx="7" cy="15" r="4"/><path d="M9.8 12.2L21 1l-3 3 2 2-3 3 2 2-4 4-2-2"/></svg>);
    case "download": return (<svg {...props}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>);
    case "logout": return (<svg {...props}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>);
    case "play": return (<svg {...props}><path d="M5 3l14 9-14 9V3z"/></svg>);
    case "pause": return (<svg {...props}><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>);
    case "edit": return (<svg {...props}><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2 2 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>);
    case "print": return (<svg {...props}><path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z"/></svg>);
    case "globe": return (<svg {...props}><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>);
    case "bell": return (<svg {...props}><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21a2 2 0 0 0 4 0"/></svg>);
    case "mail": return (<svg {...props}><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>);
    case "sms": return (<svg {...props}><path d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H8l-4 4V6a2 2 0 0 1 2-2z"/></svg>);
    case "list": return (<svg {...props}><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>);
    case "flask": return (<svg {...props}><path d="M9 3h6M10 3v6L4 19a2 2 0 0 0 1.7 3h12.6A2 2 0 0 0 20 19l-6-10V3"/><path d="M7 14h10"/></svg>);
    case "home": return (<svg {...props}><path d="M3 11l9-8 9 8M5 9.5V21h14V9.5"/><path d="M10 21v-7h4v7"/></svg>);
    case "chat": return (<svg {...props}><path d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H8l-4 4V6a2 2 0 0 1 2-2z"/></svg>);
    case "clipboard": return (<svg {...props}><rect x="6" y="4" width="12" height="18" rx="2"/><path d="M9 4V2h6v2M9 10h6M9 14h6M9 18h4"/></svg>);
    case "menu": return (<svg {...props}><path d="M4 7h16M4 12h16M4 17h16"/></svg>);
    case "box": return (<svg {...props}><path d="M3 7l9 5 9-5M3 7l9-4 9 4M3 7v10l9 5M21 7v10l-9 5"/></svg>);
    case "tag": return (<svg {...props}><path d="M20.6 13.4L13.4 20.6a2 2 0 0 1-2.8 0l-8-8V3h9.6l8 8a2 2 0 0 1 0 2.8z"/><circle cx="7" cy="7" r="1.5"/></svg>);
    case "chevUpDown": return (<svg {...props}><path d="M7 9l5-5 5 5M7 15l5 5 5-5"/></svg>);
    default: return null;
  }
}

function Kbd({children}) {
  return <span style={{
    display: "inline-flex", alignItems: "center", justifyContent: "center",
    minWidth: 18, height: 20, padding: "0 6px",
    background: PALETTE.card, border: `1px solid ${PALETTE.line}`,
    borderBottom: `1.5px solid ${PALETTE.line}`,
    borderRadius: 5, fontSize: 11, fontFamily: FONT_MONO,
    color: PALETTE.inkSoft, fontWeight: 500,
  }}>{children}</span>;
}

// ============================================================
// Inspector card primitives
// ============================================================

function InspectorGroup({icon, title, caption, count, status, children, last}) {
  const statusColors = {
    complete: {bg: alpha(PALETTE.sage, "44"), fg: PALETTE.sageDark, dot: PALETTE.sageDark, label: "Complete"},
    partial:  {bg: alpha(PALETTE.terraSoft, "66"), fg: PALETTE.rust, dot: PALETTE.rust, label: "1 missing"},
    defaults: {bg: PALETTE.bgDeep, fg: PALETTE.muted, dot: PALETTE.mutedSoft, label: "Defaults"},
  };
  const s = statusColors[status] || statusColors.complete;
  return (
    <div style={{borderBottom: last ? "none" : `1px solid ${PALETTE.line}`}}>
      <div style={{
        padding: "14px 28px", background: PALETTE.cardAlt,
        display: "flex", alignItems: "center", gap: 12,
        borderBottom: `1px solid ${PALETTE.line}`,
      }}>
        <div style={{
          width: 26, height: 26, borderRadius: 7, flexShrink: 0,
          background: PALETTE.card, border: `1px solid ${PALETTE.line}`,
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <Icon name={icon} size={14} color={PALETTE.terra}/>
        </div>
        <div style={{flex: 1, minWidth: 0}}>
          <div style={{fontSize: 13, fontWeight: 600, color: PALETTE.ink, letterSpacing: -0.1}}>{title}</div>
          <div style={{fontSize: 11, color: PALETTE.muted, marginTop: 1}}>{caption}</div>
        </div>
        {count && <span style={{fontSize: 11, color: PALETTE.muted, fontFamily: FONT_MONO, whiteSpace: "nowrap"}}>{count}</span>}
        {status && (
          <span style={{
            fontSize: 10, padding: "3px 8px", borderRadius: 999,
            background: s.bg, color: s.fg,
            fontWeight: 600, letterSpacing: 0.3, whiteSpace: "nowrap",
            display: "inline-flex", alignItems: "center", gap: 5,
          }}>
            <span style={{width: 5, height: 5, borderRadius: 99, background: s.dot}}/>
            {s.label}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

function InspectorRow({label, required, optional, value, placeholder, hint, mono, half, valid, focused, prefix, tail, children}) {
  const filled = !!value;
  return (
    <div style={{
      display: "grid",
      gridTemplateColumns: half ? "160px 1fr 1fr" : "160px 1fr",
      alignItems: "stretch",
      borderBottom: `1px solid ${PALETTE.lineSoft}`,
      minHeight: 38,
      background: focused ? `${alpha(PALETTE.bgDeep, "55")}` : "transparent",
    }}>
      <div style={{
        padding: "7px 16px", fontSize: 12.5, color: PALETTE.inkSoft, fontWeight: 500,
        display: "flex", flexDirection: "column", justifyContent: "center",
      }}>
        <div style={{display: "flex", alignItems: "center", gap: 6}}>
          {label}{required && <Asterisk />}
          {optional && (
            <span style={{fontSize: 10, color: PALETTE.muted, fontWeight: 500, textTransform: "uppercase", letterSpacing: 0.4}}>opt</span>
          )}
        </div>
      </div>
      <div style={{
        padding: "6px 14px 6px 0", borderLeft: `1px solid ${PALETTE.lineSoft}`,
        display: "flex", flexDirection: "column", justifyContent: "center", gap: 4,
        position: "relative", minWidth: 0,
      }}>
        {focused && <span style={{position: "absolute", left: -1, top: 8, bottom: 8, width: 2, background: PALETTE.terra, borderRadius: 2}}/>}
        <div style={{display: "flex", alignItems: "center", gap: 10, minWidth: 0}}>
          <div style={{paddingLeft: 12, display: "flex", alignItems: "center", gap: 8, flex: 1, minWidth: 0}}>
            {prefix && (
              typeof prefix === "string" ? (
                <span style={{
                  fontSize: 13, color: PALETTE.muted, fontFamily: FONT_MONO,
                  padding: "2px 7px", background: PALETTE.bgDeep, borderRadius: 5,
                  fontWeight: 500, whiteSpace: "nowrap", flexShrink: 0,
                }}>{prefix}</span>
              ) : (
                <span style={{display: "inline-flex", alignItems: "center", flexShrink: 0}}>{prefix}</span>
              )
            )}
            <div style={{
              fontSize: 13, color: filled ? PALETTE.ink : PALETTE.mutedSoft,
              fontFamily: mono ? FONT_MONO : FONT_SANS,
              flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
            }}>
              {value || placeholder || "—"}
            </div>
          </div>
          {tail}
          {valid && <Icon name="check" size={14} color={PALETTE.sageDark} stroke={2.4}/>}
        </div>
        {hint && <div style={{paddingLeft: 12, fontSize: 10.5, color: PALETTE.muted, lineHeight: 1.4}}>{hint}</div>}
      </div>
      {children}
    </div>
  );
}

function InspectorBlockRow({label, required, hint, children}) {
  return (
    <div style={{
      display: "grid", gridTemplateColumns: "180px 1fr",
      alignItems: "flex-start", borderBottom: `1px solid ${PALETTE.lineSoft}`,
    }}>
      <div style={{padding: "16px 28px", fontSize: 13, color: PALETTE.inkSoft, fontWeight: 500}}>
        <div style={{display: "flex", alignItems: "center", gap: 6}}>
          {label}{required && <Asterisk />}
        </div>
        {hint && <div style={{fontSize: 11, color: PALETTE.muted, marginTop: 6, fontWeight: 400, lineHeight: 1.5}}>{hint}</div>}
      </div>
      <div style={{padding: "16px 28px 16px 16px", borderLeft: `1px solid ${PALETTE.lineSoft}`, minWidth: 0}}>
        {children}
      </div>
    </div>
  );
}

function InspectorInline({label, value, placeholder, mono, select, badge}) {
  const filled = !!value;
  return (
    <div style={{
      display: "grid", gridTemplateColumns: "80px 1fr",
      alignItems: "center", borderLeft: `1px solid ${PALETTE.lineSoft}`,
      height: "100%", minWidth: 0,
    }}>
      <div style={{padding: "0 20px", fontSize: 12, color: PALETTE.muted, fontWeight: 500, textTransform: "uppercase", letterSpacing: 0.4}}>{label}</div>
      <div style={{
        fontSize: 14, color: filled ? PALETTE.ink : PALETTE.mutedSoft, paddingRight: 16,
        fontFamily: mono ? FONT_MONO : FONT_SANS,
        display: "flex", alignItems: "center", gap: 8, minWidth: 0,
      }}>
        <span style={{flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"}}>{value || placeholder || "—"}</span>
        {badge && <span style={{
          fontSize: 10, padding: "2px 7px", borderRadius: 4,
          background: alpha(PALETTE.sage, "44"), color: PALETTE.sageDark,
          fontWeight: 600, letterSpacing: 0.3, fontFamily: FONT_SANS,
        }}>{badge}</span>}
        {select && <Icon name="chevDown" size={13} color={PALETTE.mutedSoft}/>}
      </div>
    </div>
  );
}

// Status pill used inline
function StatusPill({tone, label, icon}) {
  const tones = {
    sage: {bg: alpha(PALETTE.sage, "55"), fg: PALETTE.sageDark, dot: PALETTE.sageDark},
    terra: {bg: PALETTE.terraSoft, fg: PALETTE.rust, dot: PALETTE.rust},
    muted: {bg: PALETTE.bgDeep, fg: PALETTE.muted, dot: PALETTE.mutedSoft},
    red: {bg: alpha(PALETTE.red, "22"), fg: PALETTE.redInk, dot: PALETTE.red},
  };
  const t = tones[tone] || tones.muted;
  return (
    <span style={{
      fontSize: 10, padding: "3px 9px", borderRadius: 999,
      background: t.bg, color: t.fg,
      fontWeight: 700, letterSpacing: 0.5, textTransform: "uppercase",
      display: "inline-flex", alignItems: "center", gap: 5, whiteSpace: "nowrap",
    }}>
      {icon && <Icon name={icon} size={10} color={t.fg} stroke={2}/>}
      <span style={{width: 5, height: 5, borderRadius: 99, background: t.dot}}/>
      {label}
    </span>
  );
}

// Share globals
export {
  PALETTE, alpha, FONT_SANS, FONT_SERIF, FONT_MONO, Asterisk, Icon, Kbd, btnGhost, btnPrimary, InspectorGroup, InspectorRow, InspectorBlockRow, InspectorInline, StatusPill,
};
