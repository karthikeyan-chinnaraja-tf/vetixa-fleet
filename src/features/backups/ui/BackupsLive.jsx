// BackupsLive.jsx — api mode: each organization's backups and restore tests, and asking a second Engineer to restore one.
import React from "react";
import {C, FI, Pill, Code, Card, CardHead, Mono, btnXs, KpiStrip, Rows, Two, RuleList, NoteBox, Banner, Remote, ReasonForm, DoneLine, RoleLine} from "../../../shared/ui/index.js";
import {formatDateTime, timeAgo} from "../../../shared/domain/time.js";
import {num} from "../../../shared/domain/numbers.js";
import {orgStatus, RESTORE_NOTE} from "../../../shared/domain/tenancy.js";
import {useOrganizationBackups, useBackupPermissions, useRequestRestore} from "../application/useBackups.js";
import {CLI_NOTE, backupStatus, backupKind, restoreTestState, bytesLabel, overviewRowTone, backupKpis, canAskRestore} from "../domain/backups.rules.js";

const OV_GRID = "minmax(150px,1.3fr) 92px minmax(130px,1fr) 100px 110px 62px";
const BK_GRID = "minmax(120px,1fr) 70px 96px 84px minmax(110px,0.9fr) minmax(130px,1fr) 104px";
const When = ({iso, empty = "Never"}) => <span className="fl-nw" title={formatDateTime(iso)}><Mono size={10.5} color={iso ? C.inkSoft : C.muted}>{timeAgo(iso) || empty}</Mono></span>;

function Overview({orgs, selected, onSelect}) {
  return (
    <Card>
      <CardHead icon="database" title="Organizations" caption="One row per organization that holds data"/>
      {orgs.length === 0
        ? <div style={{padding: "12px 14px", fontSize: 12, color: C.muted}}>No organization holds data yet.</div>
        : <Rows grid={OV_GRID} gap={10} items={orgs} keyOf={o => o.organizationId}
          cols={[{label: "Organization"}, {label: "Status"}, {label: "Newest backup"}, {label: "Last good"}, {label: "Restore test passed"}, {label: "", right: true}]}
          tone={o => (o.organizationId === selected ? "on" : overviewRowTone(o))}
          cells={o => {
            const st = orgStatus(o.status);
            const b = o.lastBackup;
            return [
              <Two a={o.organization}/>,
              <Pill tone={st.tone} dot={false}>{st.label}</Pill>,
              b ? <div style={{display: "flex", alignItems: "center", gap: 6, minWidth: 0}}><Pill tone={backupStatus(b.status).tone} dot={false}>{backupStatus(b.status).label}</Pill><When iso={b.startedAt}/></div> : <span style={{fontSize: 11, color: C.muted}}>None yet</span>,
              <When iso={o.lastSuccessAt}/>,
              <When iso={o.lastPassedTestAt}/>,
              <button style={btnXs} aria-pressed={o.organizationId === selected} onClick={() => onSelect(o.organizationId)}>{o.organizationId === selected ? "Shown" : "Show"}</button>,
            ];
          }}
        />}
    </Card>
  );
}

function BackupList({org, can, onAsked}) {
  const remote = useOrganizationBackups(org.organizationId);
  const [open, setOpen] = React.useState(null);
  const ask = useRequestRestore(approval => { setOpen(null); onAsked(approval); });
  return (
    <Card>
      <CardHead icon="history" title={`Backups of ${org.organization}`} caption="Newest first, at most 50. Fleet shows where each file is and cannot download it."/>
      <Remote remote={remote} what="backups">{list => (list.length === 0
        ? <div style={{padding: "12px 14px", fontSize: 12, color: C.muted}}>No backup has been taken of this organization. Run npm run org:backup in petcare-backend.</div>
        : <Rows grid={BK_GRID} gap={10} items={list} keyOf={b => b.id}
          cols={[{label: "Started"}, {label: "Kind"}, {label: "Status"}, {label: "Size", right: true}, {label: "Contents"}, {label: "Restore test"}, {label: "", right: true}]}
          tone={b => (b.status === "FAILED" ? "crit" : b.restoreTest && b.restoreTest.status === "FAILED" ? "warn" : null)}
          cells={b => {
            const st = backupStatus(b.status);
            const t = restoreTestState(b.restoreTest);
            return [
              <div style={{minWidth: 0}}><When iso={b.startedAt}/><div className="fl-nw" style={{fontSize: 10.5, color: C.muted}}>{formatDateTime(b.startedAt)}</div></div>,
              <Code>{backupKind(b.kind)}</Code>,
              <Pill tone={st.tone} pulse={b.status === "RUNNING"}>{st.label}</Pill>,
              <Mono size={11} color={C.inkSoft}>{bytesLabel(b.sizeBytes)}</Mono>,
              <Two a={b.tables == null ? "" : `${num(b.tables)} tables`} b={b.rows == null ? "" : `${num(b.rows)} rows`}/>,
              <Pill tone={t.tone} dot={false}>{t.label}</Pill>,
              canAskRestore(b, can) ? <button style={btnXs} aria-expanded={open === b.id} onClick={() => { ask.reset(); setOpen(o => (o === b.id ? null : b.id)); }}>Ask to restore…</button> : null,
            ];
          }}
          sub={b => {
            const lines = [];
            if (b.error) lines.push(<Mono key="e" size={10.5} color={C.redInk}>{b.error}</Mono>);
            if (b.restoreTest && b.restoreTest.error) lines.push(<Mono key="t" size={10.5} color={C.rust}>Restore test: {b.restoreTest.error}</Mono>);
            if (b.location) lines.push(<Mono key="l" size={10} color={C.muted}>{b.location}{b.sha256 ? ` · sha256 ${b.sha256.slice(0, 12)}…` : ""}</Mono>);
            const form = open === b.id ? (
              <div key="f" style={{marginTop: 6}}>
                <ReasonForm id={`restore-${b.id}`} title={`Ask to restore ${org.organization} from this backup`} intro={RESTORE_NOTE} submitLabel="Ask a second Engineer" danger
                  action={ask} onSubmit={reason => ask.run(org.organizationId, b.id, reason)} onCancel={() => setOpen(null)}/>
              </div>
            ) : null;
            return lines.length || form ? <div style={{display: "flex", flexDirection: "column", gap: 2, overflowWrap: "anywhere"}}>{lines}{form}</div> : null;
          }}
        />)}</Remote>
      {!can("requestApproval") && <div style={{padding: "6px 14px 9px"}}><RoleLine>Asking to restore needs the Engineer role.</RoleLine></div>}
    </Card>
  );
}

function Restoring() {
  return (
    <Card>
      <CardHead icon="reset" title="Restoring one organization" caption="Two Engineers, then the command line"/>
      <RuleList rules={[
        "An Engineer asks to restore a finished backup, with a reason.",
        "A different Engineer approves or rejects it on Approvals. A request expires after 24 hours.",
        "Approving does not restore anything. It lets npm run org:restore in petcare-backend run it within 24 hours.",
      ]}/>
      <NoteBox>A restore test restores a backup into an empty database and compares it with what was backed up, table by table.</NoteBox>
    </Card>
  );
}

export function BackupsLive({page}) {
  const can = useBackupPermissions();
  const [selected, setSelected] = React.useState(() => (page.orgs[0] ? page.orgs[0].organizationId : ""));
  const [asked, setAsked] = React.useState(null);
  const org = page.orgs.find(o => o.organizationId === selected) || null;
  return (
    <React.Fragment>
      <Banner tone="warn" icon="clock" title="No scheduled backup yet">{CLI_NOTE}</Banner>
      <KpiStrip items={backupKpis(page.orgs)} min={160}/>
      {asked && (
        <Card pad="8px 12px"><DoneLine>Restore of {asked.organization} requested. Another Engineer approves or rejects it on <a href="#approvals" style={{color: C.terraInk}}>Approvals</a>; then npm run org:restore runs it.</DoneLine></Card>
      )}
      <div className="fl-cols">
        <div className="fl-main">
          <Overview orgs={page.orgs} selected={selected} onSelect={id => { setSelected(id); setAsked(null); }}/>
          {org && <BackupList key={org.organizationId} org={org} can={can} onAsked={setAsked}/>}
        </div>
        <div className="fl-rail"><Restoring/></div>
      </div>
    </React.Fragment>
  );
}
