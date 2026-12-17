// SupportLive.jsx — api mode: support sessions. Read only, time-boxed, with a reason, and the organization's owner sees
// every session and each record looked up. Only the person who opened a session looks up records in it or closes it.
import React from "react";
import {C, FI, Pill, Code, Card, CardHead, Mono, Rows, Two, RuleList, CardFoot, Remote, SelectField, KvRows, btnSm, btnXs, btnTerra, btnOff,
  ReasonForm, TextField, ChoiceField, ActionProblem, DoneLine, RoleLine, AgoAt} from "../../../shared/ui/index.js";
import {formatDateTime} from "../../../shared/domain/time.js";
import {useSupportOrganizations, useMaxSessionMinutes, useOpenSession, useCloseSession, useLookup} from "../application/useAudit.js";
import {SUPPORT_ENTITIES, entityLabel, sessionState, isMine, minutesLeft, minuteChoices, supportOrgChoices, recordIdProblem} from "../domain/audit.rules.js";

const GRID = "minmax(140px,1.1fr) minmax(170px,1.6fr) minmax(110px,0.9fr) 64px 112px 58px";
const sectionLabel = {fontSize: 10, fontWeight: 700, letterSpacing: 0.6, textTransform: "uppercase", color: C.muted};

function Result({record}) {
  if (!record.found) {
    return <div style={{fontSize: 11.5, color: C.inkSoft, lineHeight: 1.5}}>No {entityLabel(record.entity).toLowerCase()} with id <Mono size={11}>{record.id}</Mono> in this organization. The lookup is still recorded.</div>;
  }
  return (
    <div style={{display: "flex", flexDirection: "column", gap: 8}}>
      <div style={sectionLabel}>{entityLabel(record.entity)} <span style={{textTransform: "none", letterSpacing: 0, fontWeight: 500}}>{record.id}</span></div>
      <div style={{background: C.card, border: `1px solid ${C.line}`, borderRadius: 9}}>
        <KvRows rows={record.fields.map(f => [f.label, f.value == null ? <Mono key={f.label} size={11.5} color={C.muted}>Not set</Mono> : <span key={f.label} style={{minWidth: 0, textAlign: "right", overflowWrap: "anywhere"}}><Mono size={11.5} color={C.ink} weight={600}>{f.value}</Mono></span>])}/>
      </div>
      <div style={sectionLabel}>Changes to this record</div>
      {record.changes.length === 0 && <div style={{fontSize: 11.5, color: C.muted}}>No audited change.</div>}
      {record.changes.map((c, i) => (
        <div key={i} style={{display: "flex", alignItems: "flex-start", gap: 8, flexWrap: "wrap"}}>
          <span style={{flexShrink: 0}}><Code>{c.action}</Code></span>
          <div style={{flex: "1 1 180px", minWidth: 0}}>
            <div style={{fontSize: 11.5, color: C.ink, overflowWrap: "anywhere"}}>{c.fields.length ? c.fields.join(", ") : "No fields named"}</div>
            <div style={{fontSize: 10.5, color: C.muted}}>{c.actor || "Unknown person"} · {formatDateTime(c.at)}</div>
          </div>
        </div>
      ))}
      <div style={{fontSize: 10.5, color: C.muted, lineHeight: 1.45}}>A fixed list of fields; phone and email show only their last four characters. Changes name the fields touched, never their values: the newest 20.</div>
    </div>
  );
}

function Lookup({s, sessions}) {
  const lookup = useLookup(sessions, s.id);
  const [entity, setEntity] = React.useState("CLIENT");
  const [id, setId] = React.useState("");
  const problem = id.trim() ? recordIdProblem(id) : null;
  const off = !id.trim() || !!problem || lookup.status === "running";
  return (
    <div style={{display: "flex", flexDirection: "column", gap: 8, padding: "9px 12px", background: C.cardAlt, border: `1px solid ${C.line}`, borderRadius: 10}}>
      <div style={{fontSize: 12.5, fontWeight: 600}}>Look up a record in {s.organization}</div>
      <div style={{fontSize: 11.5, color: C.inkSoft, lineHeight: 1.5}}>Read only. Each lookup is recorded, and the organization's owner sees it in the clinic app.</div>
      <div style={{display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 8}}>
        <ChoiceField id={`lk-${s.id}-entity`} label="Kind of record" value={entity} onChange={v => { setEntity(v); lookup.reset(); }} options={SUPPORT_ENTITIES}/>
        <TextField id={`lk-${s.id}-id`} label="Record id" value={id} onChange={v => { setId(v); if (lookup.status === "error") lookup.reset(); }} placeholder="0c7e5a1b-2d3f-4a5b-8c6d-7e8f9a0b1c2d" mono problem={problem}/>
      </div>
      {lookup.status === "error" && <ActionProblem error={lookup.error}/>}
      <div><button style={{...btnTerra, ...(off ? btnOff : null)}} disabled={off} onClick={() => lookup.run(entity, id)}>{lookup.status === "running" ? "Looking up…" : "Look up"}</button></div>
      {lookup.status === "done" && lookup.result && <Result record={lookup.result}/>}
    </div>
  );
}

function SessionDetail({s, me, sessions}) {
  const close = useCloseSession(sessions);
  const mine = isMine(s, me);
  return (
    <div style={{display: "flex", flexDirection: "column", gap: 8, padding: "4px 0 6px"}}>
      <div style={{fontSize: 11.5, color: C.ink, lineHeight: 1.45, overflowWrap: "anywhere"}}>Reason: {s.reason}</div>
      <div style={{fontSize: 11, color: C.muted}}>Opened {formatDateTime(s.openedAt)}{s.closedAt ? `, closed ${formatDateTime(s.closedAt)}` : `, ends ${formatDateTime(s.expiresAt)}`}.</div>
      {s.active && mine && <Lookup s={s} sessions={sessions}/>}
      {s.active && mine && (
        <div style={{display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap"}}>
          <button style={{...btnSm, ...(close.status === "running" ? btnOff : null)}} disabled={close.status === "running"} onClick={() => close.run(s.id)}>{close.status === "running" ? "Closing…" : "Close the session"}</button>
          <span style={{fontSize: 11, color: C.muted}}>It also ends by itself, {minutesLeft(s.expiresAt)}.</span>
        </div>
      )}
      {close.status === "error" && <ActionProblem error={close.error}/>}
      {close.status === "done" && <DoneLine>Closed. Nothing more can be looked up in it.</DoneLine>}
      {s.active && !mine && <RoleLine>Only {s.staff}, who opened it, can look up records in it or close it.</RoleLine>}
    </div>
  );
}

export function SessionsCard({directory, orgFilter, setOrgFilter, sessions, me}) {
  const [open, setOpen] = React.useState(null);
  return (
    <Card>
      <CardHead icon="key" title="Support sessions" caption="Read only, one organization, ends by itself · newest first, at most 200"/>
      <div style={{padding: "7px 12px", borderBottom: `1px solid ${C.line}`, display: "flex", alignItems: "center", gap: "6px 12px", flexWrap: "wrap"}}>
        <SelectField id="ss-org" label="Organization" value={orgFilter} onChange={v => { setOpen(null); setOrgFilter(v); }}
          options={[{value: "", label: "Every organization"}, ...directory.orgs.map(o => ({value: o.id, label: o.name}))]}/>
        <button style={btnSm} onClick={sessions.reload}><FI name="refresh" size={12} color={C.inkSoft}/>Refresh</button>
      </div>
      <Remote remote={sessions} what="support sessions">{list => (list.length === 0
        ? <div style={{padding: "12px 14px", fontSize: 12, color: C.muted}}>{orgFilter ? "Nobody has opened a support session into this organization." : "Nobody has opened a support session yet."}</div>
        : <Rows grid={GRID} gap={10} items={list} keyOf={s => s.id}
          cols={[{label: "Organization"}, {label: "Opened by and why"}, {label: "When"}, {label: "Lookups", right: true}, {label: "State", right: true}, {label: "", right: true}]}
          tone={s => (open === s.id ? "on" : s.active ? "warn" : null)}
          cells={s => {
            const st = sessionState(s);
            return [
              <Two a={s.organization}/>,
              <Two a={isMine(s, me) ? `${s.staff} (you)` : s.staff} b={s.reason}/>,
              <div style={{minWidth: 0}}><AgoAt iso={s.openedAt}/><div className="fl-nw" style={{fontSize: 10.5, color: s.active ? C.terraInk : C.muted}}>{s.active ? minutesLeft(s.expiresAt) : st.label.toLowerCase()}</div></div>,
              <Mono size={12} color={C.inkSoft} weight={600}>{s.lookups}</Mono>,
              <Pill tone={st.tone} dot={false}>{st.label}</Pill>,
              <button style={btnXs} aria-expanded={open === s.id} onClick={() => setOpen(o => (o === s.id ? null : s.id))}>{open === s.id ? "Close" : "Open"}</button>,
            ];
          }}
          sub={s => (open === s.id ? <SessionDetail s={s} me={me} sessions={sessions}/> : null)}
        />)}</Remote>
      <CardFoot><span>Lookups counts the records looked up in the session. The organization's owner sees the same list in the clinic app.</span></CardFoot>
    </Card>
  );
}

export function OpenSessionCard({sessions, can}) {
  const orgs = useSupportOrganizations(can);
  const longest = useMaxSessionMinutes(can);
  const openSession = useOpenSession(sessions);
  const [org, setOrg] = React.useState("");
  const [minutes, setMinutes] = React.useState("15");
  const [key, setKey] = React.useState(0);
  if (!can) return <Card pad="10px 12px"><RoleLine>Opening a support session needs the Ops or Engineer role. You can read every session.</RoleLine></Card>;
  return (
    <Card>
      <CardHead icon="key" title="Open a support session" caption="Ops and Engineer · read only"/>
      <div style={{padding: "9px 12px 10px", display: "flex", flexDirection: "column", gap: 9}}>
        <Remote remote={orgs} what="organizations">{list => {
          const choices = supportOrgChoices(list);
          if (!choices.length) return <div style={{fontSize: 12, color: C.muted}}>No organization has data to look at yet.</div>;
          const max = longest.status === "ready" ? longest.data : null;
          return (
            <ReasonForm key={key} id="ss-open" intro="It opens one organization, read only, for the time you choose. The reason is shown to the organization's owner. It needs a sign-in from the last 15 minutes."
              submitLabel={`Open for ${minutes} minutes`} ready={!!org} action={openSession} onSubmit={reason => openSession.run(org, reason, Number(minutes))}>
              <ChoiceField id="ss-open-org" label="Organization" value={org} onChange={v => { setOrg(v); openSession.reset(); }}
                options={[{value: "", label: "Choose an organization"}, ...choices.map(o => ({value: o.id, label: o.name}))]}/>
              <ChoiceField id="ss-open-minutes" label="For" value={minutes} onChange={v => { setMinutes(v); openSession.reset(); }}
                options={minuteChoices(max).map(m => ({value: String(m), label: `${m} minutes`}))}
                hint={max ? `At most ${max} minutes: the support.maxSessionMinutes setting on Configuration.` : "The longest allowed is the support.maxSessionMinutes setting on Configuration."}/>
            </ReasonForm>
          );
        }}</Remote>
        {openSession.status === "done" && openSession.result && (
          <DoneLine>Open into {openSession.result.organization} until {formatDateTime(openSession.result.expiresAt)}. Open its row to look up records. <button style={{...btnXs, marginLeft: 4}} onClick={() => { openSession.reset(); setOrg(""); setKey(k => k + 1); }}>Open another</button></DoneLine>
        )}
      </div>
    </Card>
  );
}

export function SupportRules() {
  return (
    <Card>
      <CardHead icon="shield" title="Access rules" caption="As the admin API applies them"/>
      <RuleList rules={[
        "Read only. A session can look up one record at a time and change nothing.",
        "Time-boxed: it ends by itself, at most the support.maxSessionMinutes setting after it opens.",
        "A reason of at least 10 characters, shown to the organization's owner, and a sign-in from the last 15 minutes.",
        "The owner sees every session and each record looked up, in the clinic app.",
        "Only the person who opened a session looks up records in it or closes it.",
        "Viewers read every session. Ops and Engineers open them.",
      ]}/>
    </Card>
  );
}
