// SecurityEventsLive.jsx — one organization's security events as the admin API returns them.
// Sign-in failures, lockouts and sign-in locations are kept by the sign-in service, so they are not on this page.
import React from "react";
import {alpha, C, FONT_SANS, Pill, Code, Card, CardHead, Bar, Mono, KpiStrip, Rows, DataNote, Remote, PagedBody, SelectField, InputField, OrgPickerBar, Elsewhere, FI, btnSm} from "../../../shared/ui/index.js";
import {formatDateTime} from "../../../shared/domain/time.js";
import {num} from "../../../shared/domain/numbers.js";
import {useSecuritySummary, useSecurityEventList} from "../application/useSecurityEvents.js";
import {SEVERITY, severityOf, eventRowTone, EMPTY_EVENT_FILTER, hasEventFilter, securityKpis, typeShares} from "../domain/security-events.rules.js";

const SE_GRID = "118px minmax(160px,1.3fr) 84px minmax(120px,1fr) minmax(130px,1.1fr)";
const Quiet = ({children}) => <span className="fl-nw" style={{fontSize: 11, color: C.muted, minWidth: 0}}>{children}</span>;

function Filters({draft, setDraft, onApply, onClear}) {
  const set = key => value => setDraft(d => ({...d, [key]: value}));
  return (
    <form onSubmit={e => { e.preventDefault(); onApply(); }} style={{padding: "7px 12px", borderBottom: `1px solid ${C.line}`, display: "flex", alignItems: "center", gap: "7px 12px", flexWrap: "wrap"}}>
      <InputField id="sec-f-type" label="Type" value={draft.eventType} onChange={set("eventType")} placeholder="As the API names it" width={160}/>
      <SelectField id="sec-f-severity" label="Severity" value={draft.severity} onChange={set("severity")}
        options={[{value: "", label: "Any"}, ...Object.keys(SEVERITY).map(k => ({value: k, label: SEVERITY[k].label}))]}/>
      <InputField id="sec-f-from" label="From" type="date" value={draft.fromDay} onChange={set("fromDay")} width={128}/>
      <InputField id="sec-f-to" label="To" type="date" value={draft.toDay} onChange={set("toDay")} width={128}/>
      <div style={{display: "flex", gap: 7}}>
        <button type="submit" style={btnSm}>Apply filters</button>
        <button type="button" style={btnSm} onClick={onClear}>Clear</button>
      </div>
    </form>
  );
}

function EventsCard({organizationId, draft, setDraft, applied, setApplied}) {
  const paged = useSecurityEventList(organizationId, applied);
  return (
    <Card>
      <CardHead icon="shield" title="Events" caption="Newest first · the sentence under each row is written by the API"
        right={<button style={btnSm} onClick={paged.reload}><FI name="refresh" size={12} color={C.inkSoft}/>Refresh</button>}/>
      <Filters draft={draft} setDraft={setDraft} onApply={() => setApplied(draft)} onClear={() => { setDraft(EMPTY_EVENT_FILTER); setApplied(EMPTY_EVENT_FILTER); }}/>
      <PagedBody paged={paged} what="security events" empty={hasEventFilter(applied) ? "No security events match these filters." : "The clinic API has refused or flagged nothing in this organization."}>
        {items => (
          <Rows grid={SE_GRID} items={items} keyOf={e => e.id} tone={eventRowTone}
            cols={[{label: "When"}, {label: "Type"}, {label: "Severity"}, {label: "User"}, {label: "Clinic"}]}
            cells={e => [
              <span className="fl-nw"><Mono size={10.5} color={C.muted}>{formatDateTime(e.occurredAt)}</Mono></span>,
              <span className="fl-nw" title={e.type} style={{minWidth: 0}}><Code>{e.type}</Code></span>,
              <Pill tone={severityOf(e.severity).tone} dot={false}>{severityOf(e.severity).label}</Pill>,
              e.user ? <span className="fl-nw" title={e.user} style={{fontSize: 11.5, color: C.inkSoft, minWidth: 0}}>{e.user}</span> : <Quiet>No user recorded</Quiet>,
              e.clinic ? <span className="fl-nw" title={e.clinic} style={{fontSize: 11.5, color: C.inkSoft, minWidth: 0}}>{e.clinic}</span> : <Quiet>No clinic recorded</Quiet>,
            ]}
            sub={e => <div style={{fontSize: 11, color: C.inkSoft, lineHeight: 1.4, overflowWrap: "anywhere"}}>{e.summary}</div>}/>
        )}
      </PagedBody>
    </Card>
  );
}

function ByType({summary, active, onPick}) {
  const rows = typeShares(summary.byType);
  return (
    <Card>
      <CardHead icon="list" title="By type" caption="From the API's summary · choose one to filter the list"/>
      {rows.length === 0 && <div style={{padding: "8px 12px", fontSize: 12, color: C.muted}}>The summary has no events.</div>}
      <div style={{padding: rows.length ? "4px 0 6px" : 0}}>
        {rows.map(t => {
          const on = active === t.type;
          return (
            <button key={t.type} onClick={() => onPick(on ? "" : t.type)} aria-pressed={on} style={{
              display: "block", width: "100%", textAlign: "left", border: 0, cursor: "pointer", fontFamily: FONT_SANS, padding: "5px 12px 6px 9px",
              borderLeft: `3px solid ${on ? C.terra : "transparent"}`, background: on ? alpha(C.terraSoft, "18") : "transparent",
            }}>
              <span style={{display: "flex", alignItems: "baseline", gap: 8, marginBottom: 4}}>
                <span className="fl-nw" title={t.type} style={{flex: 1, minWidth: 0}}><Mono size={10.5} color={C.ink} weight={600}>{t.type}</Mono></span>
                <Mono size={11.5} color={C.ink} weight={600}>{num(t.count)}</Mono>
              </span>
              <Bar pct={t.share} tone="idle"/>
            </button>
          );
        })}
      </div>
    </Card>
  );
}

function OrgEvents({organizationId}) {
  const summary = useSecuritySummary(organizationId);
  const [draft, setDraft] = React.useState(EMPTY_EVENT_FILTER);
  const [applied, setApplied] = React.useState(EMPTY_EVENT_FILTER);
  const pickType = eventType => { const next = {...draft, eventType}; setDraft(next); setApplied(next); };
  return (
    <React.Fragment>
      <Remote remote={summary} what="the security summary">{s => <KpiStrip items={securityKpis(s)} min={190}/>}</Remote>
      <div className="fl-cols">
        <div className="fl-main">
          <EventsCard organizationId={organizationId} draft={draft} setDraft={setDraft} applied={applied} setApplied={setApplied}/>
        </div>
        <div className="fl-rail">
          {summary.status === "ready" && <ByType summary={summary.data} active={applied.eventType} onPick={pickType}/>}
          <Elsewhere>
            Failed sign-ins, lockouts and sign-in locations are kept by the sign-in service. Fleet cannot sign a user out, reset a password or lock an account.
          </Elsewhere>
        </div>
      </div>
    </React.Fragment>
  );
}

export function SecurityEventsLive({orgs}) {
  const [organizationId, setOrganizationId] = React.useState(orgs.length ? orgs[0].id : "");
  const org = orgs.find(o => o.id === organizationId) || null;
  return (
    <React.Fragment>
      <DataNote label="What is here">
        This page lists what the clinic API refused or flagged, such as a refused clinic or permission, an inactive account, a role change or a new device; failed sign-ins, lockouts and sign-in locations are kept by the sign-in service and are not here.
      </DataNote>
      {!org && <Card pad="12px 14px"><div style={{fontSize: 12, color: C.muted}}>There are no organizations yet, so there are no security events to read.</div></Card>}
      {org && (
        <OrgPickerBar id="sec-org" orgs={orgs} value={organizationId} onChange={setOrganizationId}>
          <span>Events are kept per organization.</span>
          <a href={`#org-${org.slug}`} style={{marginLeft: "auto"}}>Open {org.name}</a>
        </OrgPickerBar>
      )}
      {org && <OrgEvents key={organizationId} organizationId={organizationId}/>}
    </React.Fragment>
  );
}
