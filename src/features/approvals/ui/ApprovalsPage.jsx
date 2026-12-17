// ApprovalsPage.jsx — Approvals: deleting or restoring an organization needs a second Engineer. Lists every request
// with its decision, lets an Engineer who did not ask decide, and lets an Engineer ask to delete an organization.
import React from "react";
import {C, FI, Pill, Code, Card, CardHead, Mono, btnLine, btnSm, btnXs, FleetShell, Remote, FilterChips, Rows, Two, RuleList, NoteBox, DataNote, CardFoot,
  ReasonForm, NoteField, ChoiceField, ActionProblem, DoneLine, RoleLine, btnRed, btnOff} from "../../../shared/ui/index.js";
import {formatDateTime, timeAgo} from "../../../shared/domain/time.js";
import {approvalAction, approvalStatus, DELETE_NOTE} from "../../../shared/domain/tenancy.js";
import {useApprovals, useDeletableOrganizations, useApprovalPermissions, useDecision, useDeleteRequest} from "../application/useApprovals.js";
import {approvalChips, filterApprovals, approvalRowTone, timeLeft, nextStep, approveLabel, approveNote, deletableOrganizations} from "../domain/approvals.rules.js";

const GRID = "minmax(130px,0.9fr) minmax(140px,1.1fr) 150px minmax(130px,1fr) minmax(110px,0.8fr) 82px";
const When = ({iso}) => <span className="fl-nw" title={formatDateTime(iso)}><Mono size={10.5} color={C.muted}>{timeAgo(iso)}</Mono></span>;

function Decide({a, decision, onClose}) {
  const [note, setNote] = React.useState("");
  const running = decision.status === "running";
  return (
    <div style={{display: "flex", flexDirection: "column", gap: 9, padding: "9px 12px", marginTop: 6, background: C.cardAlt, border: `1px solid ${C.line}`, borderRadius: 10}}>
      <div style={{fontSize: 11.5, color: C.inkSoft, lineHeight: 1.5}}>{approveNote(a)}</div>
      <NoteField id={`decide-${a.id}-note`} label="Note (optional)" value={note} onChange={setNote} rows={2} placeholder="What you checked before deciding." hint="Saved with the decision in the Fleet audit log."/>
      {decision.status === "error" && <ActionProblem error={decision.error}/>}
      <div style={{display: "flex", gap: 8, flexWrap: "wrap"}}>
        <button style={{...(a.action === "DELETE_ORGANIZATION" ? btnRed : {...btnSm, fontWeight: 600}), ...(running ? btnOff : null)}} disabled={running} onClick={() => decision.run(a.id, true, note)}>
          {running ? "Sending…" : approveLabel(a)}
        </button>
        <button style={{...btnSm, ...(running ? btnOff : null)}} disabled={running} onClick={() => decision.run(a.id, false, note)}>Reject</button>
        <button style={btnSm} onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}

function ApprovalList({page, remote, me}) {
  const [status, setStatus] = React.useState("all");
  const [open, setOpen] = React.useState(null);
  const decision = useDecision(remote);
  const rows = filterApprovals(page.approvals, status);
  const toggle = id => { decision.reset(); setOpen(o => (o === id ? null : id)); };
  return (
    <Card>
      <CardHead icon="checkDouble" title="Requests" caption="Newest first, at most 100"/>
      <div style={{background: C.cardAlt}}><FilterChips chips={approvalChips(page.approvals)} value={status} onChange={setStatus}/></div>
      {rows.length === 0
        ? <div style={{padding: "12px 14px", fontSize: 12, color: C.muted}}>{page.approvals.length ? "No request has this status." : "Nobody has asked for a deletion or a restore yet."}</div>
        : <Rows grid={GRID} gap={10} items={rows} keyOf={a => a.id}
          cols={[{label: "Action"}, {label: "Organization"}, {label: "Status"}, {label: "Asked by"}, {label: "Decided"}, {label: "", right: true}]}
          tone={approvalRowTone}
          cells={a => {
            const st = approvalStatus(a.status);
            return [
              <Two a={approvalAction(a.action)} b={a.backupId ? `Backup ${a.backupId}` : ""}/>,
              <Two a={a.organization}/>,
              <div style={{minWidth: 0}}><Pill tone={st.tone} pulse={a.status === "PENDING"}>{st.label}</Pill>{a.status === "PENDING" && <div style={{fontSize: 10.5, color: C.muted, marginTop: 2}}>{timeLeft(a.expiresAt)}</div>}</div>,
              <div style={{minWidth: 0}}><div className="fl-nw" style={{fontSize: 11.5, color: C.inkSoft}}>{a.requestedBy}</div><When iso={a.requestedAt}/></div>,
              a.decidedAt ? <div style={{minWidth: 0}}><div className="fl-nw" style={{fontSize: 11.5, color: C.inkSoft}}>{a.decidedBy}</div><When iso={a.decidedAt}/></div> : <span style={{fontSize: 11, color: C.muted}}>Not yet</span>,
              a.canDecide ? <button style={btnXs} aria-expanded={open === a.id} onClick={() => toggle(a.id)}>{open === a.id ? "Close" : "Decide"}</button> : null,
            ];
          }}
          sub={a => (
            <div style={{display: "flex", flexDirection: "column", gap: 3}}>
              <div style={{fontSize: 11.5, color: C.ink, lineHeight: 1.45, overflowWrap: "anywhere"}}>Reason: {a.reason}</div>
              {a.note && <div style={{fontSize: 11.5, color: C.inkSoft, lineHeight: 1.45, overflowWrap: "anywhere"}}>Decision note: {a.note}</div>}
              <div style={{fontSize: 11, color: C.muted, lineHeight: 1.45}}>{nextStep(a, me)}</div>
              {open === a.id && a.canDecide && <Decide a={a} decision={decision} onClose={() => setOpen(null)}/>}
            </div>
          )}
        />}
      {decision.status === "done" && decision.result && (
        <div style={{padding: "7px 14px", borderTop: `1px solid ${C.lineSoft}`}}>
          <DoneLine>{approvalAction(decision.result.action)} for {decision.result.organization}: {approvalStatus(decision.result.status).label.toLowerCase()}. {nextStep(decision.result, me)}</DoneLine>
        </div>
      )}
      <CardFoot><span>An Engineer asks; a different Engineer decides. A request expires after 24 hours.</span></CardFoot>
    </Card>
  );
}

function AskToDelete({remote}) {
  const orgs = useDeletableOrganizations(true);
  const [org, setOrg] = React.useState("");
  const ask = useDeleteRequest(remote);
  const [key, setKey] = React.useState(0);
  return (
    <Card>
      <CardHead icon="trash" title="Ask to delete an organization" caption="Engineer · needs a second Engineer"/>
      <div style={{padding: "9px 12px 10px", display: "flex", flexDirection: "column", gap: 9}}>
        <Remote remote={orgs} what="organizations">{list => {
          const choices = deletableOrganizations(list);
          if (!choices.length) return <div style={{fontSize: 12, color: C.muted}}>There is no organization to delete.</div>;
          return (
            <ReasonForm key={key} id="del-ask" intro={DELETE_NOTE} submitLabel="Ask a second Engineer" danger ready={!!org}
              action={ask} onSubmit={reason => ask.run(org, reason)}>
              <ChoiceField id="del-org" label="Organization" value={org} onChange={v => { setOrg(v); ask.reset(); }}
                options={[{value: "", label: "Choose an organization"}, ...choices.map(o => ({value: o.id, label: o.name}))]}/>
            </ReasonForm>
          );
        }}</Remote>
        {ask.status === "done" && ask.result && (
          <DoneLine>Deletion of {ask.result.organization} requested. It is in the list, waiting for another Engineer. <button style={{...btnXs, marginLeft: 4}} onClick={() => { ask.reset(); setOrg(""); setKey(k => k + 1); }}>Ask about another</button></DoneLine>
        )}
      </div>
    </Card>
  );
}

function Rules() {
  return (
    <Card>
      <CardHead icon="shieldCheck" title="Rules" caption="As the admin API applies them"/>
      <RuleList rules={[
        "Only an Engineer can ask, and only a different Engineer can decide.",
        "Approving a deletion carries it out at once. The data is kept: the status becomes Deleted, sign-ins stop working and the schema stays until purged by hand.",
        "Approving a restore lets npm run org:restore in petcare-backend run it. Restores are asked for on Backups.",
        "Nobody deciding within 24 hours expires the request.",
        "Deciding needs a sign-in from the last 15 minutes.",
      ]}/>
      <NoteBox>A deletion can also be asked for from an organization's row on Organizations.</NoteBox>
    </Card>
  );
}

export default function ApprovalsPage() {
  const remote = useApprovals();
  const perms = useApprovalPermissions();
  const sample = !!remote.data && remote.data.source === "sample";
  const live = !!remote.data && remote.data.source === "api";
  return (
    <FleetShell
      active="approvals"
      wired
      title="Approvals"
      caption="Deleting or restoring an organization needs a second Engineer"
      actions={live ? <button style={btnLine} onClick={remote.reload}><FI name="refresh" size={13} color={C.inkSoft}/>Refresh</button> : null}
    >
      {sample && <DataNote>Three sample requests. In sample mode nothing can be asked for or decided.</DataNote>}
      <div className="fl-cols">
        <div className="fl-main">
          <Remote remote={remote} what="approvals">{page => <ApprovalList page={page} remote={remote} me={perms.email}/>}</Remote>
          {perms.api && (perms.can("requestApproval") ? <AskToDelete remote={remote}/> : <Card pad="10px 12px"><RoleLine>Asking for and deciding a deletion or a restore need the Engineer role. You can read every request.</RoleLine></Card>)}
        </div>
        <div className="fl-rail"><Rules/></div>
      </div>
    </FleetShell>
  );
}
