// DataRequestsLive.jsx — api mode: the record of each data request and its steps. Fleet keeps the record; an engineer
// does the work. Ops and Engineers log a request and move it on with a note.
import React from "react";
import {C, Pill, Code, Card, CardHead, Mono, KpiStrip, FilterChips, RuleList, CardFoot, Rows, Two, Remote, btnXs, btnTerra, btnOff,
  TextField, ChoiceField, NoteField, ActionProblem, DoneLine, RoleLine, ChangedLine} from "../../../shared/ui/index.js";
import {formatDate, formatDateTime} from "../../../shared/domain/time.js";
import {useRequestOrganizations, useCreateRequest, useMoveRequest} from "../application/useDataRequests.js";
import {liveKind, liveStatus, LIVE_KIND, CLOSING, isClosed, requestChips, filterRequests, requestKpis, dueWords, nextStatuses, emptyRequest, requestProblems,
  toDataRequestInput} from "../domain/data-requests.rules.js";

const GRID = "74px 84px minmax(130px,1fr) minmax(170px,1.5fr) minmax(96px,0.8fr) 96px 58px";
const NO_PERSONAL = "Never type names or contact details here: say what it is about, for example \"Pet owner, client 4f2a…\".";

function Steps({r}) {
  return (
    <div style={{display: "flex", flexDirection: "column", gap: 5}}>
      <div style={{fontSize: 10, fontWeight: 700, letterSpacing: 0.6, textTransform: "uppercase", color: C.muted}}>Steps</div>
      {r.events.map((e, i) => {
        const st = liveStatus(e.status);
        return (
          <div key={i} style={{display: "flex", alignItems: "flex-start", gap: 8}}>
            <span style={{flexShrink: 0, width: 88}}><Pill tone={st.tone} dot={false}>{st.label}</Pill></span>
            <div style={{minWidth: 0}}>
              {e.note && <div style={{fontSize: 11.5, color: C.ink, lineHeight: 1.45, overflowWrap: "anywhere"}}>{e.note}</div>}
              <ChangedLine prefix="By" by={e.staff} at={e.at}/>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function MoveOn({r, move}) {
  const options = nextStatuses(r);
  const [status, setStatus] = React.useState(options[0]);
  const [note, setNote] = React.useState("");
  const running = move.status === "running";
  const closes = CLOSING.includes(status);
  return (
    <div style={{display: "flex", flexDirection: "column", gap: 8, padding: "9px 12px", background: C.cardAlt, border: `1px solid ${C.line}`, borderRadius: 10}}>
      <ChoiceField id={`dr-${r.id}-status`} label="Move it to" value={status} onChange={v => { setStatus(v); move.reset(); }} options={options.map(s => ({value: s, label: liveStatus(s).label}))}/>
      <NoteField id={`dr-${r.id}-note`} label="Note (optional)" value={note} onChange={setNote} rows={2} placeholder="What was done or checked. No names or contact details."/>
      {closes && <div style={{fontSize: 11, color: C.inkSoft, lineHeight: 1.45}}>{liveStatus(status).label} closes the request. A closed request does not reopen.</div>}
      {move.status === "error" && <ActionProblem error={move.error}/>}
      <div><button style={{...btnTerra, ...(running ? btnOff : null)}} disabled={running} onClick={() => move.run(r.id, status, note)}>{running ? "Saving…" : "Save the step"}</button></div>
    </div>
  );
}

function Detail({r, can, move}) {
  return (
    <div style={{display: "flex", flexDirection: "column", gap: 8, padding: "4px 0 6px"}}>
      <div style={{fontSize: 11.5, color: C.inkSoft, lineHeight: 1.5}}>Asked by {r.requestedBy}. Received {formatDate(r.receivedAt)}, due {formatDateTime(r.dueAt)}.</div>
      <Steps r={r}/>
      {isClosed(r) && <div style={{fontSize: 11.5, color: C.inkSoft}}>Closed {formatDateTime(r.closedAt)}. A closed request does not reopen.</div>}
      {can && !isClosed(r) && <MoveOn key={r.status} r={r} move={move}/>}
    </div>
  );
}

function RequestList({page, remote, can}) {
  const [filter, setFilter] = React.useState("open");
  const [open, setOpen] = React.useState(null);
  const move = useMoveRequest(remote);
  const rows = filterRequests(page.requests, filter);
  return (
    <Card>
      <CardHead icon="clipboard" title="Requests" caption="Newest first, at most 200"/>
      <div style={{background: C.cardAlt}}><FilterChips chips={requestChips(page.requests)} value={filter} onChange={setFilter}/></div>
      {rows.length === 0
        ? <div style={{padding: "12px 14px", fontSize: 12, color: C.muted}}>{page.requests.length ? "No request is in this list." : "Nobody has logged a data request yet."}</div>
        : <Rows grid={GRID} gap={10} items={rows} keyOf={r => r.id}
          cols={[{label: "Reference"}, {label: "Kind"}, {label: "Organization"}, {label: "About"}, {label: "Due"}, {label: "Status", right: true}, {label: "", right: true}]}
          tone={r => (r.overdue ? "crit" : open === r.id ? "on" : null)}
          cells={r => {
            const kind = liveKind(r.kind);
            const st = liveStatus(r.status);
            return [
              <Mono size={11} color={C.ink} weight={600}>{r.reference}</Mono>,
              <Code tone={kind.tone === "idle" ? undefined : kind.tone}>{kind.label}</Code>,
              <Two a={r.organization} b={`received ${formatDate(r.receivedAt)}`}/>,
              <Two a={r.subject} b={r.requestedBy}/>,
              <div style={{minWidth: 0}}>
                <div className="fl-nw"><Mono size={10.5} color={r.overdue ? C.redInk : C.muted} weight={r.overdue ? 700 : 500}>{formatDate(r.dueAt)}</Mono></div>
                <div className="fl-nw" style={{fontSize: 10.5, color: r.overdue ? C.redInk : C.muted}}>{dueWords(r)}</div>
              </div>,
              <Pill tone={st.tone} dot={false}>{st.label}</Pill>,
              <button style={btnXs} aria-expanded={open === r.id} onClick={() => { move.reset(); setOpen(o => (o === r.id ? null : r.id)); }}>{open === r.id ? "Close" : "Open"}</button>,
            ];
          }}
          sub={r => (open === r.id ? <Detail r={r} can={can} move={move}/> : null)}
        />}
      {move.status === "done" && move.result && (
        <div style={{padding: "7px 14px", borderTop: `1px solid ${C.lineSoft}`}}>
          <DoneLine>{move.result.reference} is now {liveStatus(move.result.status).label.toLowerCase()}.{isClosed(move.result) ? " It is closed, so it has left the open list." : ""}</DoneLine>
        </div>
      )}
      <CardFoot><span>Overdue: past its due date and not closed. Done and Refused close a request.</span></CardFoot>
    </Card>
  );
}

function LogRequest({remote}) {
  const orgs = useRequestOrganizations();
  const create = useCreateRequest(remote);
  const [form, setForm] = React.useState(emptyRequest);
  const [touched, setTouched] = React.useState({});
  const set = key => value => { setTouched(t => ({...t, [key]: true})); setForm(f => ({...f, [key]: value})); if (create.status === "error") create.reset(); };
  const problems = requestProblems(form);
  const shown = key => (touched[key] ? problems[key] : null);
  const off = Object.keys(problems).length > 0 || create.status === "running";
  return (
    <Card>
      <CardHead icon="plus" title="Log a request" caption="Ops and Engineer"/>
      <div style={{padding: "9px 12px 10px", display: "flex", flexDirection: "column", gap: 9}}>
        <Remote remote={orgs} what="organizations">{list => (
          <ChoiceField id="dr-new-org" label="Organization" value={form.organizationId} onChange={set("organizationId")}
            options={[{value: "", label: "Choose an organization"}, ...list.filter(o => o.status !== "DELETED").map(o => ({value: o.id, label: o.name}))]}/>
        )}</Remote>
        <ChoiceField id="dr-new-kind" label="Kind" value={form.kind} onChange={set("kind")} options={Object.entries(LIVE_KIND).map(([value, k]) => ({value, label: k.label}))}/>
        <TextField id="dr-new-subject" label="What it is about" value={form.subject} onChange={set("subject")} placeholder="Pet owner, client 4f2a…" problem={shown("subject")} hint={NO_PERSONAL}/>
        <TextField id="dr-new-by" label="Who asked" value={form.requestedBy} onChange={set("requestedBy")} placeholder="Clinic admin, for the owner" problem={shown("requestedBy")} hint="By role, not by name."/>
        <div style={{display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 8}}>
          <TextField id="dr-new-received" type="date" label="Received" value={form.receivedDay} onChange={set("receivedDay")} problem={shown("receivedDay")}/>
          <TextField id="dr-new-due" type="date" label="Due" value={form.dueDay} onChange={set("dueDay")} problem={shown("dueDay")} hint="Due at the end of that day."/>
        </div>
        <NoteField id="dr-new-note" label="Note (optional)" value={form.note} onChange={set("note")} rows={2} placeholder="How it came in. No names or contact details."/>
        {create.status === "error" && <ActionProblem error={create.error}/>}
        <div><button style={{...btnTerra, ...(off ? btnOff : null)}} disabled={off} onClick={() => create.run(toDataRequestInput(form))}>{create.status === "running" ? "Saving…" : "Log the request"}</button></div>
        {create.status === "done" && create.result && (
          <DoneLine>{create.result.reference} logged as received. <button style={{...btnXs, marginLeft: 4}} onClick={() => { create.reset(); setForm(emptyRequest()); setTouched({}); }}>Log another</button></DoneLine>
        )}
      </div>
    </Card>
  );
}

export function DataRequestsLive({page, remote, perms}) {
  const can = perms.can("dataRequest");
  return (
    <React.Fragment>
      <KpiStrip items={requestKpis(page.requests)} min={180}/>
      <div className="fl-cols">
        <div className="fl-main"><RequestList page={page} remote={remote} can={can}/></div>
        <div className="fl-rail">
          {can ? <LogRequest remote={remote}/> : <Card pad="10px 12px"><RoleLine>Logging a request and moving it on need the Ops or Engineer role. You can read every request.</RoleLine></Card>}
          <Card>
            <CardHead icon="list" title="Rules" caption="For every request"/>
            <RuleList rules={[
              "Fleet keeps the record of the request and its steps. An engineer does the work in the organization's data.",
              "The clinic confirms who is asking. Fleet never contacts a pet owner.",
              "Never type names or contact details in a request. Refer to a record by its id.",
              "Done and Refused close a request, and a closed request does not reopen. Every step is in Fleet activity.",
            ]}/>
          </Card>
        </div>
      </div>
    </React.Fragment>
  );
}
