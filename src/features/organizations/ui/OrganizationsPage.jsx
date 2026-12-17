// OrganizationsPage.jsx — Organizations registry: one row per organization, which is one database schema.
import React from "react";
import {alpha, C, FONT_SANS, FI, Pill, Card, ColHead, Dot, OrgMark, Mono, btnLine, btnTerra, btnXs, btnSm, FleetShell, KpiStrip, FilterChips, Remote, CardFoot,
  ReasonForm, ChoiceField, ActionProblem, DoneLine, RoleLine, btnOff} from "../../../shared/ui/index.js";
import {formatDate, timeAgo} from "../../../shared/domain/time.js";
import {RINGS, RING_NOTE, SUSPEND_NOTE, DELETE_NOTE} from "../../../shared/domain/tenancy.js";
import {useOrganizations, useOrganizationActions, useOrganizationChange} from "../application/useOrganizations.js";
import {STATE, stateChips, filterOrganizations, organizationTotals} from "../domain/organizations.rules.js";

const num = n => (typeof n === "number" ? n.toLocaleString("en-IN") : "");
const NumCell = ({children}) => <div style={{textAlign: "right"}}><Mono size={11.5}>{children}</Mono></div>;

// One list of columns per data source. The API has no health, backlog, storage, version or plan yet, so those are not drawn.
const COLUMNS = {
  api: [
    {label: "Ring", width: "38px", right: true, cell: o => <NumCell>{o.ring == null ? "" : o.ring}</NumCell>},
    {label: "Owner", width: "minmax(110px, 0.8fr)", cell: o => <div className="fl-nw" style={{minWidth: 0, fontSize: 11.5, color: o.owner ? C.inkSoft : C.muted}} title={o.owner}>{o.owner || "None on record"}</div>},
    {label: "Groups", width: "50px", right: true, cell: o => <NumCell>{num(o.groups)}</NumCell>},
    {label: "Clinics", width: "64px", right: true, cell: o => <NumCell>{num(o.activeClinics)}/{num(o.clinics)}</NumCell>},
    {label: "Staff", width: "48px", right: true, cell: o => <NumCell>{num(o.staff)}</NumCell>},
    {label: "Clients", width: "62px", right: true, cell: o => <NumCell>{num(o.clients)}</NumCell>},
    {label: "Patients", width: "62px", right: true, cell: o => <NumCell>{num(o.patients)}</NumCell>},
    {label: "Created", width: "84px", cell: o => <div className="fl-nw" style={{minWidth: 0}}><Mono size={10.5} color={C.muted}>{formatDate(o.createdAt)}</Mono></div>},
    {label: "Last activity", width: "minmax(84px, 0.6fr)", cell: o => <div className="fl-nw" style={{minWidth: 0}}><Mono size={10.5} color={C.muted}>{timeAgo(o.lastActivityAt) || "None yet"}</Mono></div>},
  ],
  sample: [
    {label: "Cl", width: "30px", right: true, cell: o => <NumCell>{o.clinics}</NumCell>},
    {label: "Seats", width: "40px", right: true, cell: o => <NumCell>{o.staff}</NumCell>},
    {label: "Created", width: "84px", cell: o => <div className="fl-nw" style={{minWidth: 0}}><Mono size={10.5} color={C.muted}>{o.created}</Mono></div>},
    {label: "Health", width: "44px", right: true, cell: o => (
      <div style={{display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 6}}>
        {o.offline > 0 && <FI name="wifiOff" size={12} color={C.rust}/>}
        <Dot tone={o.tone} pulse={o.tone === "crit"}/>
      </div>
    )},
  ],
};

function kpisFor(page) {
  const t = organizationTotals(page.rows);
  const items = [
    {label: "Organizations", value: num(page.total), sub: `${num(t.live)} live`, tone: "idle"},
    {label: "Clinics", value: num(t.clinics), sub: t.activeClinics == null ? "across these rows" : `${num(t.activeClinics)} active`, tone: "idle"},
    {label: "Staff", value: num(t.staff), sub: "with an active clinic membership", tone: "idle"},
  ];
  if (t.clients != null) items.push({label: "Clients", value: num(t.clients), sub: "across all organizations", tone: "idle"});
  if (t.patients != null) items.push({label: "Patients", value: num(t.patients), sub: "across all organizations", tone: "idle"});
  return items;
}

// The changes one organization allows the signed-in person. Each change is one small form.
function ManagePanel({row, actions, remote, onClose}) {
  const [open, setOpen] = React.useState(null);
  const [ring, setRing] = React.useState(String(row.ring == null ? 2 : row.ring));
  const ringChange = useOrganizationChange("setRing", remote);
  const suspend = useOrganizationChange("suspend", remote);
  const resume = useOrganizationChange("resume", remote);
  const del = useOrganizationChange("requestDelete", remote);
  const toggle = id => setOpen(o => (o === id ? null : id));
  const ringOff = ringChange.status === "running" || Number(ring) === row.ring;
  return (
    <div style={{padding: "4px 14px 10px 50px", display: "flex", flexDirection: "column", gap: 9, background: alpha(C.bgDeep, "33")}}>
      {actions.setRing && (
        <div style={{display: "flex", alignItems: "flex-end", gap: 10, flexWrap: "wrap"}}>
          <div style={{width: 260, maxWidth: "100%"}}>
            <ChoiceField id={`ring-${row.id}`} label="Migration ring" value={ring} onChange={v => { setRing(v); ringChange.reset(); }}
              options={RINGS.map(r => ({value: String(r), label: `Ring ${r} (${RING_NOTE[r]})`}))}/>
          </div>
          <button style={{...btnSm, ...(ringOff ? btnOff : null)}} disabled={ringOff} onClick={() => ringChange.run(row, Number(ring))}>{ringChange.status === "running" ? "Saving…" : "Save ring"}</button>
          {ringChange.status === "done" && <DoneLine>Ring {row.ring} saved.</DoneLine>}
        </div>
      )}
      {ringChange.status === "error" && <ActionProblem error={ringChange.error}/>}
      <div style={{display: "flex", gap: 8, flexWrap: "wrap"}}>
        {actions.suspend && <button style={btnSm} aria-expanded={open === "suspend"} onClick={() => toggle("suspend")}><FI name="pause" size={12} color={C.inkSoft}/>Suspend…</button>}
        {actions.resume && <button style={btnSm} aria-expanded={open === "resume"} onClick={() => toggle("resume")}><FI name="play" size={12} color={C.inkSoft}/>Resume…</button>}
        {actions.requestDelete && <button style={btnSm} aria-expanded={open === "delete"} onClick={() => toggle("delete")}><FI name="trash" size={12} color={C.inkSoft}/>Ask to delete…</button>}
        <button style={{...btnSm, marginLeft: "auto"}} onClick={onClose}>Close</button>
      </div>
      {open === "suspend" && actions.suspend && <ReasonForm id={`suspend-${row.id}`} title={`Suspend ${row.name}`} intro={SUSPEND_NOTE} submitLabel="Suspend" danger
        action={suspend} onSubmit={reason => suspend.run(row, reason)} onCancel={() => setOpen(null)}/>}
      {open === "resume" && actions.resume && <ReasonForm id={`resume-${row.id}`} title={`Resume ${row.name}`} intro="The organization goes back to Live." submitLabel="Resume"
        action={resume} onSubmit={reason => resume.run(row, reason)} onCancel={() => setOpen(null)}/>}
      {open === "delete" && del.status !== "done" && <ReasonForm id={`delete-${row.id}`} title={`Ask to delete ${row.name}`} intro={DELETE_NOTE} submitLabel="Ask a second Engineer" danger
        action={del} onSubmit={reason => del.run(row, reason)} onCancel={() => setOpen(null)}/>}
      {del.status === "done" && <DoneLine>Request sent. Another Engineer approves or rejects it on <a href="#approvals" style={{color: C.terraInk}}>Approvals</a> within 24 hours.</DoneLine>}
      {suspend.status === "done" && row.status === "SUSPENDED" && <DoneLine>Suspended. {SUSPEND_NOTE}</DoneLine>}
      {resume.status === "done" && row.status === "LIVE" && <DoneLine>Resumed. The organization is Live again.</DoneLine>}
      {actions.engineerOnly && <RoleLine>Changing the ring and asking to delete need the Engineer role.</RoleLine>}
    </div>
  );
}

function OrganizationsList({page, remote}) {
  const live = page.source === "api";
  const actionsOf = useOrganizationActions();
  const [managing, setManaging] = React.useState(null);
  const manage = live && page.rows.some(r => actionsOf(r).any);
  const [filter, setFilter] = React.useState("all");
  const [text, setText] = React.useState("");
  const [sel, setSel] = React.useState([]);
  const rows = filterOrganizations(page.rows, filter, text);
  const columns = COLUMNS[page.source];
  // Bulk actions are part of the design and have no API yet, so the selection column shows in sample mode only.
  const grid = `${live ? "" : "20px "}minmax(150px, 1fr) 112px ${columns.map(c => c.width).join(" ")}${manage ? " 76px" : ""}`;
  const toggle = id => setSel(s => (s.includes(id) ? s.filter(x => x !== id) : [...s, id]));

  return (
    <React.Fragment>
      <KpiStrip items={kpisFor(page)} min={150}/>
      <Card>
        <div style={{background: C.cardAlt}}>
          <FilterChips chips={stateChips(page.rows)} value={filter} onChange={setFilter}>
            <label style={{display: "flex", alignItems: "center", gap: 8, padding: "4px 11px", background: C.card, border: `1px solid ${C.line}`, borderRadius: 999, minWidth: 0}}>
              <FI name="search" size={12} color={C.muted}/>
              <input aria-label="Filter organizations" value={text} onChange={e => setText(e.target.value)} placeholder="Name, code or schema" style={{
                border: 0, outline: "none", background: "transparent", padding: 0, minWidth: 0, width: 150, fontFamily: FONT_SANS, fontSize: 11.5, color: C.ink,
              }}/>
            </label>
          </FilterChips>
        </div>

        {sel.length > 0 && (
          <div style={{padding: "6px 14px", background: C.ink, color: C.card, display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap"}}>
            <span style={{fontSize: 11.5, fontWeight: 600}}>{sel.length} selected</span>
            <div style={{display: "flex", gap: 7, marginLeft: "auto", flexWrap: "wrap"}}>
              {["Assign rollout ring", "Set flags", "Dump schemas to S3"].map(a => (
                <button key={a} style={{
                  padding: "4px 11px", borderRadius: 999, fontSize: 11, fontFamily: FONT_SANS,
                  background: alpha(C.card, "1f"), color: C.card, border: `1px solid ${alpha(C.card, "33")}`, cursor: "pointer",
                }}>{a}</button>
              ))}
              <button onClick={() => setSel([])} style={{
                padding: "4px 11px", borderRadius: 999, fontSize: 11, fontFamily: FONT_SANS,
                background: "transparent", color: C.card, opacity: 0.8, border: 0, cursor: "pointer",
              }}>Clear</button>
            </div>
          </div>
        )}

        <ColHead grid={grid} gap={8} cols={[...(live ? [] : [{label: ""}]), {label: "Organization"}, {label: "State"}, ...columns, ...(manage ? [{label: "", right: true}] : [])]}/>

        {rows.length === 0 && <div style={{padding: "12px 14px", fontSize: 12, color: C.muted}}>{page.rows.length ? "No organization matches this filter." : "There are no organizations yet."}</div>}
        {rows.map((o, i) => {
          const st = STATE[o.state] || STATE.unknown;
          const checked = sel.includes(o.id);
          const actions = live ? actionsOf(o) : {any: false};
          const last = i === rows.length - 1;
          return (
            <div key={o.id} style={{borderBottom: last ? "none" : `1px solid ${C.lineSoft}`}}>
            <div style={{
              display: "grid", gridTemplateColumns: grid, gap: 8, alignItems: "center",
              padding: "7px 14px",
              background: checked ? alpha(C.bgDeep, "55") : o.tone === "crit" ? alpha(C.red, "06") : "transparent",
            }}>
              {!live && (
                <button onClick={() => toggle(o.id)} role="checkbox" aria-checked={checked} aria-label={`Select ${o.name}`} style={{
                  width: 15, height: 15, borderRadius: 4, cursor: "pointer", padding: 0,
                  background: checked ? C.sageDark : C.bg, border: `1px solid ${checked ? C.sageDark : C.muted}`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>{checked && <FI name="check" size={10} color={C.onAccent} stroke={3}/>}</button>
              )}
              <a href={`#${o.route}`} style={{display: "flex", alignItems: "center", gap: 10, minWidth: 0, textDecoration: "none"}}>
                <OrgMark code={o.mark} color={o.color} size={26} radius={7}/>
                <div style={{minWidth: 0}}>
                  <div className="fl-nw" style={{fontSize: 12, fontWeight: 600, color: C.ink}}>{o.name}</div>
                  {o.note
                    ? <div className="fl-nw" style={{fontSize: 10, color: o.tone === "crit" ? C.rust : C.muted}}>{o.note}</div>
                    : <span className="fl-nw" style={{display: "block", minWidth: 0}}><Mono size={10} color={C.muted}>{o.schema}</Mono></span>}
                </div>
              </a>
              <div><Pill tone={st.tone} pulse={o.state === "provisioning"}>{st.label}</Pill></div>
              {columns.map(c => <React.Fragment key={c.label}>{c.cell(o)}</React.Fragment>)}
              {manage && <div style={{display: "flex", justifyContent: "flex-end"}}>
                {actions.any && <button style={btnXs} aria-expanded={managing === o.id} onClick={() => setManaging(m => (m === o.id ? null : o.id))}>{managing === o.id ? "Close" : "Manage"}</button>}
              </div>}
            </div>
            {live && o.status === "SUSPENDED" && (
              <div style={{padding: "0 14px 7px 50px", fontSize: 11, color: C.inkSoft, lineHeight: 1.45}}>
                Suspended {formatDate(o.suspendedAt)}{o.suspendedReason ? `: ${o.suspendedReason}` : ""}. The clinic app is read only once each device has sent the changes it queued.
              </div>
            )}
            {live && o.status === "DELETED" && (
              <div style={{padding: "0 14px 7px 50px", fontSize: 11, color: C.muted, lineHeight: 1.45}}>Deleted: its sign-ins no longer work. The schema and its data are kept until someone purges them by hand.</div>
            )}
            {managing === o.id && actions.any && <ManagePanel row={o} actions={actions} remote={remote} onClose={() => setManaging(null)}/>}
            </div>
          );
        })}

        <CardFoot>
          <span>Showing {rows.length} of {page.total} organizations</span>
          <span>{live
            ? "One row per organization, which is one schema. Ring 0 receives a migration first, ring 2 last. Uptime, latency, sync backlog, storage and app version are not measured yet."
            : "Sample rows. An organization is live once its go-live checklist is complete."}</span>
        </CardFoot>
      </Card>
    </React.Fragment>
  );
}

export default function OrganizationsPage() {
  const remote = useOrganizations();
  const page = remote.data;
  const live = !!page && page.source === "api";
  return (
    <FleetShell
      active="orgs"
      wired
      title="Organizations"
      caption={page ? `${page.total} ${page.total === 1 ? "organization" : "organizations"} · one Postgres schema each` : "One Postgres schema each"}
      actions={<React.Fragment>
        {live
          ? <button style={btnLine} onClick={remote.reload}><FI name="refresh" size={13} color={C.inkSoft}/>Refresh</button>
          : <button style={btnLine}><FI name="download" size={13} color={C.inkSoft}/>Export CSV</button>}
        <a href="#provisioning" style={{...btnTerra, textDecoration: "none"}}><FI name="wand" size={13} color={C.onAccent}/>New organization</a>
      </React.Fragment>}
    >
      <Remote remote={remote} what="organizations">{data => <OrganizationsList page={data} remote={remote}/>}</Remote>
    </FleetShell>
  );
}
