// OrganizationsPage.jsx — Organizations registry: one row per organization, which is one database schema.
import React from "react";
import {alpha, C, FONT_SANS, FI, Pill, Card, ColHead, Dot, OrgMark, Mono, btnLine, btnTerra, FleetShell, KpiStrip, FilterChips, Remote, CardFoot} from "../../../shared/ui/index.js";
import {formatDate, timeAgo} from "../../../shared/domain/time.js";
import {useOrganizations} from "../application/useOrganizations.js";
import {STATE, stateChips, filterOrganizations, organizationTotals} from "../domain/organizations.rules.js";

const num = n => (typeof n === "number" ? n.toLocaleString("en-IN") : "");
const NumCell = ({children}) => <div style={{textAlign: "right"}}><Mono size={11.5}>{children}</Mono></div>;

// One list of columns per data source. The API has no health, backlog, storage, version or plan yet, so those are not drawn.
const COLUMNS = {
  api: [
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

function OrganizationsList({page}) {
  const live = page.source === "api";
  const [filter, setFilter] = React.useState("all");
  const [text, setText] = React.useState("");
  const [sel, setSel] = React.useState([]);
  const rows = filterOrganizations(page.rows, filter, text);
  const columns = COLUMNS[page.source];
  // Bulk actions are part of the design and have no API yet, so the selection column shows in sample mode only.
  const grid = `${live ? "" : "20px "}minmax(150px, 1fr) 112px ${columns.map(c => c.width).join(" ")}`;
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

        <ColHead grid={grid} gap={8} cols={[...(live ? [] : [{label: ""}]), {label: "Organization"}, {label: "State"}, ...columns]}/>

        {rows.length === 0 && <div style={{padding: "12px 14px", fontSize: 12, color: C.muted}}>{page.rows.length ? "No organization matches this filter." : "There are no organizations yet."}</div>}
        {rows.map((o, i) => {
          const st = STATE[o.state] || STATE.unknown;
          const checked = sel.includes(o.id);
          return (
            <div key={o.id} style={{
              display: "grid", gridTemplateColumns: grid, gap: 8, alignItems: "center",
              padding: "7px 14px", borderBottom: i === rows.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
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
            </div>
          );
        })}

        <CardFoot>
          <span>Showing {rows.length} of {page.total} organizations</span>
          <span>{live
            ? "One row per organization, which is one schema. Uptime, latency, sync backlog, storage and app version are not measured yet."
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
      <Remote remote={remote} what="organizations">{data => <OrganizationsList page={data}/>}</Remote>
    </FleetShell>
  );
}
