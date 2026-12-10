// fleet-audit.jsx — Module 7: Audit & support access.
// Support access at launch is read-only, time-boxed and needs a reason. Every read made in a
// session goes to data_access_logs in that org's schema; every Fleet write lands in the audit log here.
import React from "react";
import {alpha} from "../../../shared/ui/index.js";
import {KpiStrip as KpiCards} from "../../../shared/ui/index.js";
import {C, FONT_SANS, FONT_MONO, FONT_SERIF, TONE, useT, FI, Pill, Code, Card, CardHead, ColHead, FleetGroup, Bar, Spark, Dot, OrgMark, Mono, Kbd, InspectorRow, btnLine, btnTerra, btnInk, FleetShell, navigate} from "../../../shared/ui/index.js";
import {useAudit} from "../application/useAudit.js";
import {AUD_CATS} from "../domain/audit.rules.js";

const SEGRID = "minmax(150px,1.3fr) minmax(150px,1.6fr) minmax(96px,0.9fr) 52px 92px";

const AUGRID = "74px 92px minmax(120px,1fr) minmax(150px,1.5fr) 62px";

function AuditPage() {
  const {AUDIT} = useAudit();
  const [cat, setCat] = React.useState("all");
  const rows = cat === "all" ? AUDIT : AUDIT.filter(a => a.cat === cat);
  return (
    <FleetShell
      active="audit"
      title="Audit & support access"
      caption="Who looked at tenant data, who changed the fleet, and why"
      updated="Updated just now"
      actions={<React.Fragment>
        <button style={btnLine}><FI name="download" size={13} color={C.inkSoft}/>Export log</button>
        <button style={btnTerra}><FI name="key" size={13} color={C.onAccent}/>Start support session</button>
      </React.Fragment>}
    >
      <AudKpis/>
      <div className="fl-cols">
        <div className="fl-main">
          <AudSessions/>
          <AudLog rows={rows} cat={cat} setCat={setCat}/>
        </div>
        <div className="fl-rail">
          <AudStart/>
          <AudRules/>
          <AudTeam/>
        </div>
      </div>
    </FleetShell>
  );
}

function AudKpis() {
  const {AUD_KPIS} = useAudit();
  return <KpiCards items={AUD_KPIS}/>;
}

function AudSessions() {
  const {SESSIONS} = useAudit();
  const T = useT();
  return (
    <Card>
      <CardHead icon="key" title="Support sessions" caption="Read-only access to one org's schema · ends by itself"
        right={<Mono size={10.5} color={C.muted}>last 7 days</Mono>}/>
      <ColHead grid={SEGRID} gap={10} cols={[
        {label: "Organization"}, {label: "Reason"}, {label: "Started · ends"}, {label: "Reads", right: true}, {label: "State", right: true},
      ]}/>
      {SESSIONS.map((s, i) => {
        const live = s.state === "active";
        return (
          <div key={i} style={{
            display: "grid", gridTemplateColumns: SEGRID, gap: 10, alignItems: "center",
            padding: `${T.rowPadY}px 14px ${T.rowPadY}px 11px`,
            borderBottom: i === SESSIONS.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
            borderLeft: `3px solid ${live ? C.terra : "transparent"}`,
            background: live ? alpha(C.terraSoft, "14") : "transparent",
          }}>
            <div style={{display: "flex", alignItems: "center", gap: 10, minWidth: 0}}>
              <OrgMark code={s.code} color={s.color} size={26} radius={7}/>
              <div style={{minWidth: 0}}>
                <div className="fl-nw" style={{fontSize: 12, fontWeight: 600}}>{s.org}</div>
                <span className="fl-nw" style={{display: "block", minWidth: 0}}><Mono size={10} color={C.mutedSoft}>{s.who} · {s.mode}</Mono></span>
              </div>
            </div>
            <div style={{fontSize: 11.5, color: C.inkSoft, lineHeight: 1.4, minWidth: 0}}>{s.reason}</div>
            <div style={{minWidth: 0}}>
              <div className="fl-nw"><Mono size={11} color={C.muted}>{s.started}</Mono></div>
              <div className="fl-nw"><Mono size={10.5} color={live ? C.rust : C.mutedSoft} weight={live ? 600 : 500}>{s.expires}</Mono></div>
            </div>
            <div style={{textAlign: "right"}}><Mono size={12} color={C.inkSoft} weight={600}>{s.reads}</Mono></div>
            <div style={{display: "flex", justifyContent: "flex-end"}}>
              {live
                ? <button style={{...btnLine, padding: "4px 11px", fontSize: 11, color: C.rust, border: `1px solid ${alpha(C.red, "55")}`}}>End now</button>
                : <Pill tone="idle" dot={false}>Ended</Pill>}
            </div>
          </div>
        );
      })}
      <div style={{padding: "6px 14px", background: C.cardAlt, borderTop: `1px solid ${C.line}`, fontSize: 11, color: C.muted, lineHeight: 1.5}}>
        Reads is the number of rows in <Mono size={10.5}>data_access_logs</Mono> written by the session. The org owner sees the same list in the clinic app.
      </div>
    </Card>
  );
}

function AudLog({rows, cat, setCat}) {
  return (
    <Card>
      <CardHead icon="history" title="Fleet audit log" caption="Every write made from this console or by its jobs · append-only"/>
      <div style={{padding: "7px 12px", borderBottom: `1px solid ${C.line}`, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap"}}>
        {AUD_CATS.map(c => {
          const on = cat === c.id;
          return <button key={c.id} onClick={() => setCat(c.id)} style={{
            padding: "5px 12px", borderRadius: 999,
            background: on ? C.ink : "transparent", color: on ? C.card : (c.accent ? C.rust : C.inkSoft),
            border: on ? "0" : `1px solid ${C.line}`, fontSize: 11.5, fontWeight: 500,
            cursor: "pointer", fontFamily: FONT_SANS, whiteSpace: "nowrap", flexShrink: 0,
          }}>{c.label}</button>;
        })}
        <div style={{marginLeft: "auto", display: "flex", alignItems: "center", gap: 8, padding: "5px 11px", background: C.card, border: `1px solid ${C.line}`, borderRadius: 999, minWidth: 0, flexShrink: 1}}>
          <FI name="search" size={12} color={C.muted}/>
          <span className="fl-nw" style={{fontSize: 11.5, color: C.mutedSoft, minWidth: 0}}>Actor, schema or request id…</span>
        </div>
      </div>
      <ColHead grid={AUGRID} gap={10} cols={[
        {label: "When"}, {label: "Actor"}, {label: "Action"}, {label: "Target"}, {label: "Result", right: true},
      ]}/>
      {rows.map((a, i) => (
        <div key={i} style={{
          display: "grid", gridTemplateColumns: AUGRID, gap: 10, alignItems: "center", padding: "6px 14px",
          borderBottom: i === rows.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
          background: a.cat === "danger" ? alpha(C.red, "06") : "transparent",
        }}>
          <div className="fl-nw"><Mono size={10.5} color={C.muted}>{a.t}</Mono></div>
          <div className="fl-nw" style={{minWidth: 0}}><Mono size={11} color={a.who === "system" ? C.muted : C.ink} weight={600}>{a.who}</Mono></div>
          <div className="fl-nw" style={{minWidth: 0}}><Mono size={11} color={a.cat === "danger" ? C.rust : C.inkSoft}>{a.action}</Mono></div>
          <div style={{minWidth: 0}}>
            <div className="fl-nw" style={{fontSize: 11.5, color: C.inkSoft}}>{a.target}</div>
            <span className="fl-nw" style={{display: "block", minWidth: 0}}><Mono size={9.5} color={C.mutedSoft}>{a.req}</Mono></span>
          </div>
          <div style={{display: "flex", justifyContent: "flex-end"}}>
            <Pill tone={a.result === "ok" ? "ok" : "crit"} dot={false}>{a.result}</Pill>
          </div>
        </div>
      ))}
      <div style={{padding: "6px 14px", background: C.cardAlt, borderTop: `1px solid ${C.line}`, display: "flex", justifyContent: "space-between", gap: 14, flexWrap: "wrap"}}>
        <span style={{fontSize: 11, color: C.muted}}>Showing {rows.length} entries</span>
        <span style={{fontSize: 11, color: C.muted}}>Stored in <Mono size={10.5}>platform.audit_log</Mono> · kept 2 years</span>
      </div>
    </Card>
  );
}

function AudField({id, label, value, placeholder, hint, tail, readOnly, onChange}) {
  return (
    <div>
      <label htmlFor={id} style={{display: "block", fontSize: 10, fontWeight: 700, letterSpacing: 0.6, textTransform: "uppercase", color: C.muted, marginBottom: 5}}>{label}</label>
      <div style={{
        display: "flex", alignItems: "center", gap: 8, padding: "5px 11px", borderRadius: 9, minHeight: 36,
        background: C.bg, border: `1px solid ${C.line}`,
      }}>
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

function AudStart() {
  const [mins, setMins] = React.useState(30);
  const [reason, setReason] = React.useState("");
  const ready = reason.trim().length > 0;
  return (
    <Card>
      <CardHead icon="key" title="Start a support session" caption="Opens one org as tenant, read-only"/>
      <div style={{padding: "9px 12px 10px", display: "flex", flexDirection: "column", gap: 12}}>
        <AudField id="aud-org" label="Organization" value="Cedar & Paw" readOnly tail={<FI name="chevDown" size={13} color={C.mutedSoft}/>}/>
        <AudField id="aud-reason" label="Reason · required" placeholder="Why you need access" onChange={e => setReason(e.target.value)} hint="The org owner sees this."/>
        <div>
          <div style={{fontSize: 10, fontWeight: 700, letterSpacing: 0.6, textTransform: "uppercase", color: C.muted, marginBottom: 5}}>Duration</div>
          <div style={{display: "flex", gap: 6}}>
            {[15, 30, 60].map(m => (
              <button key={m} onClick={() => setMins(m)} aria-pressed={mins === m} style={{
                flex: 1, padding: "5px 0", borderRadius: 9, cursor: "pointer", fontFamily: FONT_MONO, fontSize: 11.5, fontWeight: 600,
                background: mins === m ? C.ink : C.bg, color: mins === m ? C.card : C.inkSoft,
                border: `1px solid ${mins === m ? C.ink : C.line}`,
              }}>{m} min</button>
            ))}
          </div>
        </div>
        <AudField id="aud-access" label="Access" value="Read-only" readOnly tail={<Code>locked</Code>} hint="Write access is not offered at launch."/>
        <button disabled={!ready} style={{...btnTerra, justifyContent: "center", opacity: ready ? 1 : 0.55, cursor: ready ? "pointer" : "default"}}>
          <FI name="key" size={13} color={C.onAccent}/>Start {mins} min session
        </button>
        <div style={{fontSize: 10.5, color: C.muted, lineHeight: 1.5}}>Enabled once a reason is entered. You confirm with MFA before the session opens.</div>
      </div>
    </Card>
  );
}

function AudRules() {
  const rules = [
    "Read-only. No session can write tenant data.",
    "Time-boxed to 60 minutes at most. It ends by itself.",
    "A reason is mandatory and is shown to the org owner.",
    "Every read is written to data_access_logs in the org's schema.",
    "One org per session. One active session per person.",
    "Suspend, delete and export need the Engineer role and MFA.",
  ];
  return (
    <Card>
      <CardHead icon="shield" title="Access rules" caption="Enforced by the admin API, not by this screen"/>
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
    </Card>
  );
}

function AudTeam() {
  const {TEAM} = useAudit();
  return (
    <Card>
      <CardHead icon="users" title="Fleet team" caption="Separate sign-in from the clinic app"
        right={<button style={{...btnLine, padding: "4px 10px", fontSize: 11}}>Manage</button>}/>
      <div style={{padding: "4px 0"}}>
        {TEAM.map(p => (
          <div key={p.mail} style={{display: "flex", alignItems: "center", gap: 10, padding: "5px 12px"}}>
            <div style={{
              width: 26, height: 26, borderRadius: 99, flexShrink: 0, background: C.bgDeep, color: C.inkSoft,
              display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9.5, fontWeight: 700,
            }}>{p.name.replace(".", "").split(" ").map(w => w[0]).join("")}</div>
            <div style={{minWidth: 0, flex: 1}}>
              <div className="fl-nw" style={{fontSize: 12, fontWeight: 600}}>{p.name}</div>
              <div className="fl-nw" style={{fontSize: 10.5, color: C.muted}}>{p.mail} · {p.last}</div>
            </div>
            <div style={{display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4, flexShrink: 0}}>
              <Code>{p.role}</Code>
              <Pill tone={p.mfa ? "ok" : "crit"} dot={false}>{p.mfa ? "MFA on" : "No MFA"}</Pill>
            </div>
          </div>
        ))}
      </div>
      <div style={{margin: "4px 12px 9px", fontSize: 10.5, color: C.muted, lineHeight: 1.5}}>
        Ops can provision, request sync and open support sessions. Engineers can also run migrations and use the danger zone.
      </div>
    </Card>
  );
}

export default AuditPage;
