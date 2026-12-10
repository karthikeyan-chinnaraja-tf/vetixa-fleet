// Page patterns shared by the feature pages. Built only from the primitives in fleetBits/opsBits.
import React from "react";
import {FONT_SANS, FONT_MONO, alpha} from "./designSystem.jsx";
import {C, Mono, btnLine} from "./opsBits.jsx";
import {TONE, Card, Dot, FI, Bar, ColHead, OrgMark} from "./fleetBits.jsx";

export const btnSm = {...btnLine, padding: "5px 11px", fontSize: 11.5, textDecoration: "none"};
export const btnXs = {...btnLine, padding: "4px 10px", fontSize: 11, textDecoration: "none"};
export const btnSmDanger = {...btnSm, color: C.rust, border: `1px solid ${alpha(C.red, "55")}`};
export const RED = C.redInk;

const eyebrow = {fontSize: 10, fontWeight: 700, letterSpacing: 0.6, textTransform: "uppercase", color: C.muted};

export function KpiStrip({items, min = 176}) {
  return (
    <div style={{display: "grid", gridTemplateColumns: `repeat(auto-fit, minmax(${min}px, 1fr))`, gap: 8}}>
      {items.map(k => (
        <Card key={k.label} pad="6px 12px">
          <div style={{display: "flex", alignItems: "center", flexWrap: "wrap", gap: "2px 10px", minWidth: 0}}>
            <div style={{display: "flex", alignItems: "baseline", gap: 3, flexShrink: 0}}>
              <span style={{fontFamily: FONT_MONO, fontSize: 19, fontWeight: 700, letterSpacing: -0.5, color: !k.tone || k.tone === "ok" || k.tone === "idle" ? C.ink : TONE[k.tone].fg}}>{k.value}</span>
              {k.unit && <span style={{fontFamily: FONT_MONO, fontSize: 11, color: C.muted}}>{k.unit}</span>}
            </div>
            <div style={{minWidth: 0, flex: "1 1 84px"}}>
              <div style={{display: "flex", alignItems: "center", gap: 5, minWidth: 0}}>
                {k.pulse && <Dot tone={k.tone} size={5} pulse/>}
                <span style={{...eyebrow, fontSize: 9.5, minWidth: 0, lineHeight: 1.25}}>{k.label}</span>
              </div>
              <div title={k.sub} style={{fontSize: 10.5, color: C.muted, minWidth: 0, lineHeight: 1.25, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden"}}>{k.sub}</div>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

export function FilterChips({chips, value, onChange, children}) {
  return (
    <div style={{padding: "7px 12px", borderBottom: `1px solid ${C.line}`, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap"}}>
      {chips.map(c => {
        const on = value === c.id;
        return (
          <button key={c.id} onClick={() => onChange(c.id)} aria-pressed={on} style={{
            display: "inline-flex", alignItems: "center", gap: 7, padding: "5px 12px", borderRadius: 999,
            background: on ? C.ink : "transparent", color: on ? C.card : C.inkSoft,
            border: on ? "0" : `1px solid ${C.line}`, fontSize: 11.5, fontWeight: 500,
            cursor: "pointer", fontFamily: FONT_SANS, whiteSpace: "nowrap", flexShrink: 0,
          }}>{c.label}
            {c.n != null && <span style={{fontFamily: FONT_MONO, fontSize: 10, fontWeight: 700, color: on ? C.card : (c.accent && c.n ? C.rust : C.muted)}}>{c.n}</span>}
          </button>
        );
      })}
      {children && <div style={{marginLeft: "auto", minWidth: 0}}>{children}</div>}
    </div>
  );
}

export function SearchBox({placeholder}) {
  return (
    <div style={{display: "flex", alignItems: "center", gap: 8, padding: "5px 11px", background: C.card, border: `1px solid ${C.line}`, borderRadius: 999, minWidth: 0}}>
      <FI name="search" size={12} color={C.muted}/>
      <span className="fl-nw" style={{fontSize: 11.5, color: C.muted, minWidth: 0}}>{placeholder}</span>
    </div>
  );
}

export function RuleList({rules}) {
  return (
    <div style={{padding: "5px 0 6px"}}>
      {rules.map(r => (
        <div key={r} style={{display: "flex", alignItems: "flex-start", gap: 9, padding: "6px 12px"}}>
          <span style={{
            width: 15, height: 15, borderRadius: 99, flexShrink: 0, marginTop: 1, background: C.sageDark,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}><FI name="check" size={9} color={C.onAccent} stroke={3}/></span>
          <span style={{fontSize: 11.5, color: C.inkSoft, lineHeight: 1.45}}>{r}</span>
        </div>
      ))}
    </div>
  );
}

// rows: [label, value, tone?]. A string value renders in mono; anything else renders as given.
export function KvRows({rows}) {
  return (
    <div style={{padding: "5px 0"}}>
      {rows.map(([k, v, tone]) => (
        <div key={k} style={{display: "flex", alignItems: "center", gap: 10, padding: "5px 12px"}}>
          <span style={{flex: 1, fontSize: 11.5, color: C.muted}}>{k}</span>
          {typeof v === "string" ? <Mono size={11.5} color={tone ? TONE[tone].fg : C.ink} weight={600}>{v}</Mono> : v}
        </div>
      ))}
    </div>
  );
}

export function NoteBox({children, style}) {
  return (
    <div style={{margin: "0 12px 9px", padding: "6px 11px", background: C.bg, border: `1px solid ${C.line}`, borderRadius: 10, fontSize: 10.5, color: C.muted, lineHeight: 1.5, ...style}}>
      {children}
    </div>
  );
}

export function CardFoot({children}) {
  return (
    <div style={{padding: "6px 14px", background: C.cardAlt, borderTop: `1px solid ${C.line}`, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, flexWrap: "wrap", fontSize: 11, color: C.muted, lineHeight: 1.5}}>
      {children}
    </div>
  );
}

export function Avatar({name, size = 26}) {
  const initials = name.replace(/Dr\.\s*/, "").replace(/\./g, "").split(" ").map(w => w[0]).slice(0, 2).join("");
  return (
    <div style={{
      width: size, height: size, borderRadius: 99, flexShrink: 0, background: C.bgDeep, color: C.inkSoft,
      display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9.5, fontWeight: 700,
    }}>{initials}</div>
  );
}

export function Toggle({on, label, onChange}) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} onClick={onChange} style={{
      width: 30, height: 17, borderRadius: 99, flexShrink: 0, position: "relative", border: 0, padding: 0, cursor: "pointer",
      background: on ? C.sageDark : C.mutedSoft,
    }}>
      <span style={{
        position: "absolute", top: 2, left: on ? 15 : 2, width: 13, height: 13,
        borderRadius: 99, background: C.card, boxShadow: "0 1px 2px rgba(0,0,0,0.2)",
      }}/>
    </button>
  );
}

export function Meter({label, used, cap, unit = "", tone = "ok", h = 5}) {
  return (
    <div>
      <div style={{display: "flex", alignItems: "baseline", gap: 6, marginBottom: 5}}>
        <span style={{flex: 1, fontSize: 11.5, color: C.inkSoft}}>{label}</span>
        <Mono size={11.5} color={tone === "ok" ? C.ink : TONE[tone].fg} weight={600}>{used.toLocaleString()}</Mono>
        <Mono size={10.5} color={C.muted}>/ {cap.toLocaleString()}{unit}</Mono>
      </div>
      <Bar pct={(used / cap) * 100} tone={tone} h={h}/>
    </div>
  );
}

// Compact meter for table cells.
export function CellMeter({used, cap, tone = "ok"}) {
  return (
    <div style={{minWidth: 0}}>
      <div className="fl-nw" style={{marginBottom: 4}}>
        <Mono size={10.5} color={tone === "ok" ? C.inkSoft : TONE[tone].fg} weight={tone === "ok" ? 500 : 700}>{used.toLocaleString()}</Mono>
        <span style={{fontSize: 10, color: C.muted, fontFamily: FONT_MONO}}>/{cap.toLocaleString()}</span>
      </div>
      <Bar pct={(used / cap) * 100} tone={tone}/>
    </div>
  );
}

export function Banner({tone = "crit", icon = "alert", title, tags, children, actions}) {
  const fg = tone === "crit" ? RED : TONE[tone].fg;
  const edge = tone === "crit" ? C.red : TONE[tone].fg;
  return (
    <div style={{
      display: "flex", alignItems: "flex-start", gap: 14, flexWrap: "wrap",
      background: tone === "crit" ? alpha(C.red, "0a") : alpha(C.terraSoft, "18"),
      border: `1px solid ${C.line}`, borderLeft: `3px solid ${edge}`, borderRadius: 12, padding: "9px 14px",
    }}>
      <div style={{
        width: 32, height: 32, borderRadius: 9, flexShrink: 0, background: tone === "crit" ? alpha(C.red, "1f") : alpha(C.terraSoft, "55"),
        display: "flex", alignItems: "center", justifyContent: "center",
      }}><FI name={icon} size={16} color={fg}/></div>
      <div style={{flex: "1 1 300px", minWidth: 0}}>
        <div style={{display: "flex", alignItems: "center", gap: 9, flexWrap: "wrap"}}>
          <span style={{fontSize: 13, fontWeight: 600, color: fg}}>{title}</span>
          {tags}
        </div>
        <div style={{fontSize: 12, color: C.inkSoft, marginTop: 4, lineHeight: 1.5}}>{children}</div>
      </div>
      {actions && <div style={{display: "flex", gap: 8, flexShrink: 0, flexWrap: "wrap"}}>{actions}</div>}
    </div>
  );
}

// A real labelled input, styled like the inspector fields.
export function Field({id, label, value, placeholder, hint, tail, readOnly, onChange}) {
  return (
    <div>
      <label htmlFor={id} style={{...eyebrow, display: "block", marginBottom: 5}}>{label}</label>
      <div style={{display: "flex", alignItems: "center", gap: 8, padding: "5px 11px", borderRadius: 9, minHeight: 30, background: C.bg, border: `1px solid ${C.line}`}}>
        <input id={id} defaultValue={value} placeholder={placeholder} readOnly={readOnly} onChange={onChange} style={{
          flex: 1, minWidth: 0, border: 0, outline: "none", background: "transparent", padding: 0,
          fontFamily: FONT_SANS, fontSize: 12, color: C.ink,
        }}/>
        {tail}
      </div>
      {hint && <div style={{fontSize: 10.5, color: C.muted, marginTop: 4, lineHeight: 1.4}}>{hint}</div>}
    </div>
  );
}

export function Eyebrow({children, style}) {
  return <div style={{...eyebrow, ...style}}>{children}</div>;
}

// A table: column head plus one grid row per item. `cells(item)` returns one node per column.
// `sub(item)` adds a second line under the row; `tone(item)` returns "crit" or "warn" to mark it.
export function Rows({grid, gap = 10, cols, items, keyOf, cells, sub, tone}) {
  return (
    <React.Fragment>
      <ColHead grid={grid} gap={gap} cols={cols}/>
      {items.map((it, i) => {
        const t = tone ? tone(it) : null;
        const below = sub ? sub(it) : null;
        return (
          <div key={keyOf(it)} style={{
            borderBottom: i === items.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
            borderLeft: `3px solid ${t === "crit" ? C.red : t === "warn" ? C.terra : t === "on" ? C.terra : "transparent"}`,
            background: t === "crit" ? alpha(C.red, "06") : t === "on" ? alpha(C.terraSoft, "18") : "transparent",
          }}>
            <div style={{display: "grid", gridTemplateColumns: grid, gap, alignItems: "center", padding: `6px 14px ${below ? 2 : 6}px 11px`}}>
              {cells(it).map((c, j) => (
                <div key={j} style={{minWidth: 0, display: "flex", justifyContent: cols[j] && cols[j].right ? "flex-end" : "flex-start"}}>{c}</div>
              ))}
            </div>
            {below && <div style={{padding: "0 14px 6px 11px"}}>{below}</div>}
          </div>
        );
      })}
    </React.Fragment>
  );
}

export function OrgCell({code, color, name, sub, size = 24}) {
  return (
    <div style={{display: "flex", alignItems: "center", gap: 9, minWidth: 0}}>
      <OrgMark code={code} color={color} size={size} radius={6}/>
      <div style={{minWidth: 0}}>
        <div className="fl-nw" style={{fontSize: 12, fontWeight: 600}}>{name}</div>
        {sub && <div className="fl-nw" style={{fontSize: 10.5, color: C.muted}}>{sub}</div>}
      </div>
    </div>
  );
}

// Two-line text cell.
export function Two({a, b, mono}) {
  return (
    <div style={{minWidth: 0}}>
      <div className="fl-nw" style={{fontSize: 12, fontWeight: 600, fontFamily: mono ? FONT_MONO : FONT_SANS}}>{a}</div>
      {b && <div className="fl-nw" style={{fontSize: 10.5, color: C.muted}}>{b}</div>}
    </div>
  );
}

export function Txt({children, soft}) {
  return <span className="fl-nw" style={{fontSize: 11.5, color: soft ? C.muted : C.inkSoft, minWidth: 0}}>{children}</span>;
}

// steps: [{label, meta, state}] where state is "done", "now", "fail" or "todo".
export function StepList({steps}) {
  return (
    <div style={{padding: "6px 0"}}>
      {steps.map(s => (
        <div key={s.label} style={{display: "flex", alignItems: "flex-start", gap: 9, padding: "4px 12px"}}>
          <span style={{
            width: 15, height: 15, borderRadius: 99, flexShrink: 0, marginTop: 1,
            background: s.state === "done" ? C.sageDark : s.state === "fail" ? C.red : s.state === "now" ? C.terra : "transparent",
            border: s.state === "todo" ? `1.5px solid ${C.line}` : 0,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            {s.state === "done" && <FI name="check" size={9} color={C.onAccent} stroke={3}/>}
            {s.state === "fail" && <FI name="x" size={9} color={C.onAccent} stroke={3}/>}
          </span>
          <div style={{minWidth: 0, flex: 1}}>
            <div style={{fontSize: 11.5, fontWeight: s.state === "now" ? 600 : 500, color: s.state === "todo" ? C.muted : C.ink, lineHeight: 1.4}}>{s.label}</div>
            {s.meta && <div style={{fontSize: 10.5, color: s.state === "fail" ? C.rust : C.muted, lineHeight: 1.4}}>{s.meta}</div>}
          </div>
        </div>
      ))}
    </div>
  );
}

export function CodeBlock({lines}) {
  return (
    <div style={{background: C.codeBg, borderRadius: 9, padding: "8px 11px", display: "flex", flexDirection: "column", gap: 3, overflow: "hidden"}}>
      {lines.map((l, i) => <span key={i} style={{fontFamily: FONT_MONO, fontSize: 10.5, color: C.codeFg, whiteSpace: "pre-wrap", overflowWrap: "anywhere"}}>{l}</span>)}
    </div>
  );
}

// Marks a page that is a sketch of a feature, not a finished design.
export function SampleNote({children}) {
  return (
    <div style={{display: "flex", alignItems: "center", gap: 10, padding: "6px 12px", background: C.cardAlt, border: `1px dashed ${C.mutedSoft}`, borderRadius: 10}}>
      <span style={{fontFamily: FONT_MONO, fontSize: 9.5, fontWeight: 700, letterSpacing: 0.8, textTransform: "uppercase", padding: "2px 7px", borderRadius: 5, background: C.ink, color: C.card, flexShrink: 0}}>Sample page</span>
      <span style={{fontSize: 11.5, color: C.inkSoft, lineHeight: 1.4}}>{children}</span>
    </div>
  );
}

// A row of single-choice buttons.
export function Choice({options, value, onChange}) {
  return (
    <div style={{display: "flex", gap: 5, flexWrap: "wrap"}}>
      {options.map(o => (
        <button key={o} onClick={() => onChange(o)} aria-pressed={value === o} style={{
          padding: "4px 10px", borderRadius: 8, cursor: "pointer", fontFamily: FONT_SANS, fontSize: 11.5, fontWeight: 600,
          background: value === o ? C.ink : C.bg, color: value === o ? C.card : C.inkSoft,
          border: `1px solid ${value === o ? C.ink : C.line}`,
        }}>{o}</button>
      ))}
    </div>
  );
}
