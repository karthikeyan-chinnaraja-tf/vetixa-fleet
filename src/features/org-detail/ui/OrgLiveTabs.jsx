// OrgLiveTabs.jsx — the parts of Organization detail that read the admin API: overview, clinics and audit log.
import React from "react";
import {alpha, C, FI, Pill, Code, Card, CardHead, ColHead, Mono, KpiStrip, KvRows, CardFoot, NotMeasured, AuditEventRows, Rows, Two, Remote, AgoAt, btnSm} from "../../../shared/ui/index.js";
import {formatDate, timeAgo} from "../../../shared/domain/time.js";
import {useOrgAudit, useOrgSupportSessions} from "../application/useOrgDetail.js";
import {sessionState, minutesLeft} from "../../../shared/domain/support.js";
import {ORG_STATE, statusTone, statusLabel} from "../domain/org-detail.rules.js";

const num = n => (typeof n === "number" ? n.toLocaleString("en-IN") : "");
const CL_GRID = "minmax(140px,1.5fr) 84px minmax(90px,1fr) minmax(100px,1fr) 58px 54px 84px";
const CL_COLS = [{label: "Clinic"}, {label: "Status"}, {label: "City"}, {label: "Time zone"}, {label: "Members", right: true}, {label: "Invites", right: true}, {label: "Created"}];

export function orgKpis(detail) {
  const o = detail.org;
  return [
    {label: "Clinic groups", value: num(o.groups), sub: "brands inside this organization", tone: "idle"},
    {label: "Clinics", value: num(o.clinics), sub: `${num(o.activeClinics)} active`, tone: "idle"},
    {label: "Staff", value: num(o.staff), sub: "with an active clinic membership", tone: "idle"},
    {label: "Clients", value: num(o.clients), sub: "in this schema", tone: "idle"},
    {label: "Patients", value: num(o.patients), sub: "in this schema", tone: "idle"},
    {label: "Pending invites", value: num(detail.pendingInvites), sub: "across all clinics", tone: detail.pendingInvites ? "info" : "idle"},
  ];
}

function ClinicRow({c, last}) {
  return (
    <div style={{display: "grid", gridTemplateColumns: CL_GRID, gap: 10, alignItems: "center", padding: "7px 14px", borderBottom: last ? "none" : `1px solid ${C.lineSoft}`}}>
      <div style={{minWidth: 0}}>
        <div className="fl-nw" style={{fontSize: 12.5, fontWeight: 600}}>{c.name}</div>
        {c.code && <Mono size={10} color={C.muted}>{c.code}</Mono>}
      </div>
      <div><Pill tone={statusTone(c.status)} dot={false}>{statusLabel(c.status)}</Pill></div>
      <div className="fl-nw" title={c.place} style={{fontSize: 11.5, color: c.place ? C.inkSoft : C.muted, minWidth: 0}}>{c.place || "Not set"}</div>
      <div className="fl-nw" style={{minWidth: 0}}><Mono size={10.5} color={C.muted}>{c.timeZone || "Not set"}</Mono></div>
      <div style={{textAlign: "right"}}><Mono size={12}>{num(c.members)}</Mono></div>
      <div style={{textAlign: "right"}}><Mono size={12} color={c.pendingInvites ? C.terraInk : C.muted}>{num(c.pendingInvites)}</Mono></div>
      <div className="fl-nw"><Mono size={10.5} color={C.muted}>{formatDate(c.createdAt)}</Mono></div>
    </div>
  );
}

function GroupHead({title, code, status, count}) {
  return (
    <div style={{display: "flex", alignItems: "center", gap: 9, flexWrap: "wrap", padding: "5px 14px", background: alpha(C.bgDeep, "55"), borderBottom: `1px solid ${C.lineSoft}`}}>
      <FI name="building" size={12} color={C.muted}/>
      <span style={{fontSize: 11.5, fontWeight: 600}}>{title}</span>
      {code && <Code>{code}</Code>}
      {status && <Pill tone={statusTone(status)} dot={false}>{statusLabel(status)}</Pill>}
      <span style={{marginLeft: "auto", fontSize: 10.5, color: C.muted}}>{count} {count === 1 ? "clinic" : "clinics"}</span>
    </div>
  );
}

// Clinics under their group. A group is a brand inside the organization, not a tenant.
export function ClinicsCard({detail, right}) {
  const sections = [
    ...detail.groups.map(g => ({key: g.id, title: g.name, code: g.code, status: g.status, clinics: g.clinics})),
    ...(detail.ungrouped.length ? [{key: "none", title: "No group", clinics: detail.ungrouped}] : []),
  ];
  return (
    <Card>
      <CardHead icon="building" title="Clinics" right={right}
        caption={`${detail.clinics.length} ${detail.clinics.length === 1 ? "clinic" : "clinics"} in ${detail.groups.length} ${detail.groups.length === 1 ? "group" : "groups"} · rows in ${detail.org.schema}`}/>
      <ColHead grid={CL_GRID} gap={10} cols={CL_COLS}/>
      {detail.clinics.length === 0 && <div style={{padding: "12px 14px", fontSize: 12, color: C.muted}}>This organization has no clinics yet.</div>}
      {sections.map(s => (
        <React.Fragment key={s.key}>
          <GroupHead title={s.title} code={s.code} status={s.status} count={s.clinics.length}/>
          {s.clinics.length === 0 && <div style={{padding: "7px 14px", fontSize: 11.5, color: C.muted, borderBottom: `1px solid ${C.lineSoft}`}}>No clinics in this group.</div>}
          {s.clinics.map((c, i) => <ClinicRow key={c.id} c={c} last={false}/>)}
        </React.Fragment>
      ))}
      <CardFoot><span>Members are people with an active membership in the clinic. Invites are invitations not yet accepted.</span></CardFoot>
    </Card>
  );
}

export function LiveOverview({detail, clinicsHref, syncHref, flagsHref}) {
  const o = detail.org;
  const state = ORG_STATE[o.state] || ORG_STATE.unknown;
  return (
    <React.Fragment>
      <KpiStrip items={orgKpis(detail)} min={150}/>
      <div className="fl-cols">
        <div className="fl-main">
          <ClinicsCard detail={detail} right={<a href={clinicsHref} style={btnSm}>Clinics tab<FI name="arrowUR" size={12} color={C.inkSoft}/></a>}/>
        </div>
        <div className="fl-rail">
          <Card>
            <CardHead icon="database" title="Tenancy" caption="One schema per organization"/>
            <KvRows rows={[
              ["Schema", o.schema],
              ["Code", o.code],
              ["State", <Pill key="s" tone={state.tone} dot={false}>{state.label}</Pill>],
              ["Created", formatDate(o.createdAt)],
              ["Last activity", timeAgo(o.lastActivityAt) || "None yet"],
            ]}/>
            <div style={{padding: "0 12px 9px", overflowWrap: "anywhere"}}><Mono size={10} color={C.muted}>{o.id}</Mono></div>
          </Card>
          <Card>
            <CardHead icon="gauge" title="Health and usage" caption="Nothing here is estimated"/>
            <KvRows rows={[
              ["Devices and sync", <a key="sync" href={syncHref} style={{fontSize: 11.5}}>On the devices and sync tab</a>],
              ["Feature flags", <a key="flags" href={flagsHref} style={{fontSize: 11.5}}>On the flags tab</a>],
              ...["Uptime and latency", "Schema version", "Storage and message use"].map(k => [k, <NotMeasured key={k}/>]),
            ]}/>
          </Card>
        </div>
      </div>
    </React.Fragment>
  );
}

export function OrgAuditCard({detail}) {
  const paged = useOrgAudit(detail.org.id);
  return (
    <Card>
      <CardHead icon="history" title="Audit log" caption="What people did in this organization's clinics · field names only, never the values"
        right={<button style={btnSm} onClick={paged.reload}><FI name="refresh" size={12} color={C.inkSoft}/>Refresh</button>}/>
      <AuditEventRows paged={paged}/>
    </Card>
  );
}

// Support sessions into this organization: who, why, when and how many records were looked up. Opened on Audit and access.
const SS_GRID = "minmax(170px,1.6fr) minmax(110px,1fr) 60px 104px";
export function OrgSupportCard({detail}) {
  const sessions = useOrgSupportSessions(detail.org.id);
  return (
    <Card>
      <CardHead icon="key" title="Support sessions" caption="Read only, time-boxed · the owner sees each one in the clinic app"
        right={<a href="#audit" style={btnSm}>Audit and access<FI name="arrowUR" size={12} color={C.inkSoft}/></a>}/>
      <Remote remote={sessions} what="support sessions">{list => (list.length === 0
        ? <div style={{padding: "12px 14px", fontSize: 12, color: C.muted}}>Nobody has opened a support session into this organization.</div>
        : <Rows grid={SS_GRID} gap={10} items={list} keyOf={s => s.id} tone={s => (s.active ? "warn" : null)}
          cols={[{label: "Opened by and why"}, {label: "When"}, {label: "Lookups", right: true}, {label: "State", right: true}]}
          cells={s => {
            const st = sessionState(s);
            return [
              <Two a={s.staff} b={s.reason}/>,
              <div style={{minWidth: 0}}><AgoAt iso={s.openedAt}/><div className="fl-nw" style={{fontSize: 10.5, color: s.active ? C.terraInk : C.muted}}>{s.active ? minutesLeft(s.expiresAt) : st.label.toLowerCase()}</div></div>,
              <Mono size={12} color={C.inkSoft} weight={600}>{s.lookups}</Mono>,
              <Pill tone={st.tone} dot={false}>{st.label}</Pill>,
            ];
          }}/>)}</Remote>
      <CardFoot><span>Sessions are opened, used and closed on Audit and access.</span></CardFoot>
    </Card>
  );
}
