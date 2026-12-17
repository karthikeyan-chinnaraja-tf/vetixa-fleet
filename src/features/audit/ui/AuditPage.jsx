// AuditPage.jsx — Audit and access: an organization's audit and data-access logs, Fleet's own activity, and the team.
// Support access is read-only, time-boxed and needs a reason; against the admin API it is SupportLive.jsx.
import React from "react";
import {alpha, C, FONT_SANS, FONT_MONO, useT, FI, Pill, Code, Card, CardHead, ColHead, OrgMark, Mono, btnLine, btnTerra, FleetShell, KpiStrip, FilterChips, Rows, Two, Avatar, Remote, SampleTag, SelectField, InputField, AuditEventRows, DataAccessRows, PagedBody, btnSm, btnOff} from "../../../shared/ui/index.js";
import {formatDateTime, timeAgo} from "../../../shared/domain/time.js";
import {useAudit, useOrgClinics, useAuditEvents, useDataAccess, useActivity, useSampleSessions, useSupportSessions, useAuditPermissions} from "../application/useAudit.js";
import {SessionsCard, OpenSessionCard, SupportRules} from "./SupportLive.jsx";
import {LOGS, EMPTY_FILTER, teamKpis} from "../domain/audit.rules.js";

const SEGRID = "minmax(150px,1.3fr) minmax(150px,1.6fr) minmax(96px,0.9fr) 52px 92px";
const ACT_GRID = "118px minmax(130px,1fr) minmax(120px,1fr) minmax(150px,1.5fr) 64px";

export default function AuditPage() {
  const remote = useAudit();
  const live = !!remote.data && remote.data.source === "api";
  return (
    <FleetShell
      active="audit"
      wired
      title="Audit and access"
      caption="Who did what in an organization, who changed the fleet, and who can sign in"
      actions={live ? <button style={btnLine} onClick={remote.reload}><FI name="refresh" size={13} color={C.inkSoft}/>Refresh</button> : (
        <React.Fragment>
          <button style={btnLine}><FI name="download" size={13} color={C.inkSoft}/>Export log</button>
          <button style={btnTerra}><FI name="key" size={13} color={C.onAccent}/>Start support session</button>
        </React.Fragment>
      )}
    >
      <Remote remote={remote} what="the audit page">{directory => <AuditBody directory={directory}/>}</Remote>
    </FleetShell>
  );
}

function AuditBody({directory}) {
  return directory.source === "api" ? <AuditBodyLive directory={directory}/> : (
    <React.Fragment>
      <KpiStrip items={teamKpis(directory.team)} min={170}/>
      <div className="fl-cols">
        <div className="fl-main">
          <AudLogs directory={directory}/>
          <AudSessions/>
        </div>
        <div className="fl-rail">
          <AudTeam team={directory.team}/>
          <AudRules/>
          <AudStart/>
        </div>
      </div>
    </React.Fragment>
  );
}

function AuditBodyLive({directory}) {
  const perms = useAuditPermissions();
  const [orgFilter, setOrgFilter] = React.useState("");
  const sessions = useSupportSessions(orgFilter);
  return (
    <React.Fragment>
      <KpiStrip items={teamKpis(directory.team)} min={170}/>
      <div className="fl-cols">
        <div className="fl-main">
          <AudLogs directory={directory}/>
          <SessionsCard directory={directory} orgFilter={orgFilter} setOrgFilter={setOrgFilter} sessions={sessions} me={perms.email}/>
        </div>
        <div className="fl-rail">
          <AudTeam team={directory.team}/>
          <OpenSessionCard sessions={sessions} can={perms.can("openSupport")}/>
          <SupportRules/>
        </div>
      </div>
    </React.Fragment>
  );
}

// One card, three logs. The two organization logs share the organization picker and the filters.
function AudLogs({directory}) {
  const [log, setLog] = React.useState("audit");
  const [orgId, setOrgId] = React.useState(directory.orgs.length ? directory.orgs[0].id : "");
  const [draft, setDraft] = React.useState(EMPTY_FILTER);
  const [applied, setApplied] = React.useState(EMPTY_FILTER);
  const pickOrg = id => { setOrgId(id); setDraft(EMPTY_FILTER); setApplied(EMPTY_FILTER); };
  const captions = {
    audit: "What people did in the chosen organization's clinics · field names only, never the values",
    access: "Who opened which kind of record in the chosen organization",
    activity: "What people did in Fleet itself · written with the change",
  };
  return (
    <Card>
      <CardHead icon="history" title={LOGS.find(l => l.id === log).label} caption={captions[log]}/>
      <FilterChips chips={LOGS} value={log} onChange={setLog}/>
      {log === "activity" ? <ActivityLog orgs={directory.orgs}/> : directory.orgs.length === 0 ? (
        <div style={{padding: "12px 14px", fontSize: 12, color: C.muted}}>There are no organizations yet, so there is no log to read.</div>
      ) : (
        <React.Fragment>
          <Filters log={log} orgs={directory.orgs} orgId={orgId} pickOrg={pickOrg} draft={draft} setDraft={setDraft}
            onApply={() => setApplied(draft)} onClear={() => { setDraft(EMPTY_FILTER); setApplied(EMPTY_FILTER); }}/>
          {log === "audit" ? <AuditLog orgId={orgId} filter={applied}/> : <AccessLog orgId={orgId} filter={applied}/>}
        </React.Fragment>
      )}
    </Card>
  );
}

function Filters({log, orgs, orgId, pickOrg, draft, setDraft, onApply, onClear}) {
  const clinics = useOrgClinics(orgId);
  const set = key => value => setDraft(d => ({...d, [key]: value}));
  const clinicOptions = [{value: "", label: clinics.status === "loading" ? "Loading…" : "All clinics"}, ...(clinics.data || []).map(c => ({value: c.id, label: c.name}))];
  return (
    <form onSubmit={e => { e.preventDefault(); onApply(); }} style={{padding: "7px 12px", borderBottom: `1px solid ${C.line}`, display: "flex", alignItems: "center", gap: "7px 12px", flexWrap: "wrap"}}>
      <SelectField id="aud-f-org" label="Organization" value={orgId} onChange={pickOrg} options={orgs.map(o => ({value: o.id, label: o.name}))}/>
      <SelectField id="aud-f-clinic" label="Clinic" value={draft.clinicId} onChange={set("clinicId")} options={clinicOptions}/>
      {log === "audit" && <InputField id="aud-f-action" label="Action" value={draft.action} onChange={set("action")} placeholder="UPDATE" width={96}/>}
      {log === "audit" && <InputField id="aud-f-table" label="Table" value={draft.entityTable} onChange={set("entityTable")} placeholder="visits" width={110}/>}
      {log === "audit" && <SelectField id="aud-f-result" label="Result" value={draft.result} onChange={set("result")} options={[{value: "", label: "Any"}, {value: "ok", label: "Succeeded"}, {value: "failed", label: "Failed"}]}/>}
      {log === "access" && <InputField id="aud-f-type" label="Record type" value={draft.entityType} onChange={set("entityType")} placeholder="patient" width={110}/>}
      <InputField id="aud-f-from" label="From" type="date" value={draft.fromDay} onChange={set("fromDay")} width={128}/>
      <InputField id="aud-f-to" label="To" type="date" value={draft.toDay} onChange={set("toDay")} width={128}/>
      <div style={{display: "flex", gap: 7}}>
        <button type="submit" style={btnSm}>Apply filters</button>
        <button type="button" style={btnSm} onClick={onClear}>Clear</button>
      </div>
    </form>
  );
}

function AuditLog({orgId, filter}) {
  return <AuditEventRows paged={useAuditEvents(orgId, filter)}/>;
}

function AccessLog({orgId, filter}) {
  return <DataAccessRows paged={useDataAccess(orgId, filter)}/>;
}

function ActivityLog({orgs}) {
  const paged = useActivity();
  const orgName = id => (orgs.find(o => o.id === id) || {}).name || "";
  return (
    <PagedBody paged={paged} what="Fleet activity" empty="Nobody has changed anything in Fleet yet.">
      {items => (
        <Rows grid={ACT_GRID} items={items} keyOf={a => a.id} tone={a => (a.ok ? null : "crit")}
          cols={[{label: "When"}, {label: "Actor"}, {label: "Action"}, {label: "Target"}, {label: "Result", right: true}]}
          cells={a => [
            <span className="fl-nw"><Mono size={10.5} color={C.muted}>{formatDateTime(a.occurredAt)}</Mono></span>,
            <Two a={a.actor} b={a.role}/>,
            <span className="fl-nw" style={{minWidth: 0}}><Mono size={11} color={C.inkSoft}>{a.action}</Mono></span>,
            <div style={{minWidth: 0}}>
              <div className="fl-nw" title={a.target} style={{fontSize: 11.5, color: a.target || orgName(a.organizationId) ? C.inkSoft : C.muted}}>{[a.target, orgName(a.organizationId)].filter(Boolean).join(" · ") || "No target"}</div>
              {a.reason && <div className="fl-nw" title={a.reason} style={{fontSize: 10.5, color: C.muted}}>{a.reason}</div>}
            </div>,
            <Pill tone={a.ok ? "ok" : "crit"} dot={false}>{a.ok ? "ok" : "failed"}</Pill>,
          ]}/>
      )}
    </PagedBody>
  );
}

// Sample mode only: the design's sessions.
function AudSessions() {
  const SESSIONS = useSampleSessions();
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

// Sample mode only: the design's form. It opens nothing.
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
        <button disabled={!ready} style={{...btnTerra, justifyContent: "center", ...(ready ? null : btnOff)}}>
          <FI name="key" size={13} color={ready ? C.onAccent : C.inkSoft}/>Start {mins} min session
        </button>
        <div style={{fontSize: 10.5, color: C.muted, lineHeight: 1.5}}>Enabled once a reason is entered. You confirm with MFA before the session opens.</div>
      </div>
    </Card>
  );
}

// Sample mode only: the design's rules.
function AudRules() {
  const rules = [
    "Read-only. No session can write tenant data.",
    "Time-boxed to 60 minutes at most. It ends by itself.",
    "A reason is mandatory and is shown to the org owner.",
    "Every read is written to data_access_logs in the org's schema.",
    "One org per session. One active session per person.",
    "Viewers read everything and change nothing. Ops open sessions. Suspend, delete and restore need an Engineer, a fresh MFA prompt and a reason.",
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

function AudTeam({team}) {
  return (
    <Card>
      <CardHead icon="users" title="Fleet team" caption="Fleet's own sign-in, separate from the clinic app"/>
      <div style={{padding: "4px 0"}}>
        {team.length === 0 && <div style={{padding: "6px 12px", fontSize: 12, color: C.muted}}>Nobody is on the team yet.</div>}
        {team.map(p => (
          <div key={p.id} style={{display: "flex", alignItems: "center", gap: 10, padding: "5px 12px"}}>
            <Avatar name={p.name}/>
            <div style={{minWidth: 0, flex: 1}}>
              <div className="fl-nw" style={{fontSize: 12, fontWeight: 600}}>{p.name}</div>
              <div className="fl-nw" title={p.email} style={{fontSize: 10.5, color: C.muted}}>{p.email} · {p.lastSeenAt ? "seen " + timeAgo(p.lastSeenAt) : "never signed in"}</div>
            </div>
            <div style={{display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4, flexShrink: 0}}>
              <Code>{p.roleLabel}</Code>
              {!p.active && <Pill tone="idle" dot={false}>Disabled</Pill>}
            </div>
          </div>
        ))}
      </div>
      <div style={{margin: "4px 12px 9px", fontSize: 10.5, color: C.muted, lineHeight: 1.5}}>
        Viewers read everything. Ops also provision, announce, open support sessions and record payments. Engineers also run migrations, flags, fleet-wide switches and restores. On deployed stages the sign-in service asks for MFA.
      </div>
    </Card>
  );
}
