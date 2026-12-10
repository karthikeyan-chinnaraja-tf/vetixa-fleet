// ReferenceDataPage.jsx — Reference data: the catalogs clinics read, with row counts, and what clinics have asked for.
// Drafts, versions and publishing have no API yet: against a real API they are marked as not available.
import React from "react";
import {alpha, C, FONT_SANS, FI, Pill, Code, Card, CardHead, ColHead, Mono, btnLine, btnTerra, FleetShell, KpiStrip, RuleList, CardFoot, Remote, SelectField, SampleTag, btnSm, btnXs, btnOff} from "../../../shared/ui/index.js";
import {formatDate, timeAgo} from "../../../shared/domain/time.js";
import {useReferenceData} from "../application/useReferenceData.js";
import {KIND, OP, hasDraft, referenceTotals} from "../domain/reference-data.rules.js";

const num = n => (typeof n === "number" ? n.toLocaleString("en-IN") : "");
const GRID = {
  api: "minmax(150px,1.5fr) 80px 96px minmax(100px,0.9fr)",
  sample: "minmax(150px,1.5fr) 84px 60px 56px minmax(90px,0.9fr) 110px",
};
const COLS = {
  api: [{label: "Dataset"}, {label: "Rows", right: true}, {label: "Clinic-added", right: true}, {label: "Last change"}],
  sample: [{label: "Dataset"}, {label: "Kind"}, {label: "Rows", right: true}, {label: "Version", right: true}, {label: "Last change"}, {label: "State", right: true}],
};

export default function ReferenceDataPage() {
  const [organizationId, setOrganizationId] = React.useState("");
  const remote = useReferenceData(organizationId);
  const live = !!remote.data && remote.data.source === "api";
  const waiting = "Not available yet: drafts and publishing arrive in a later phase";
  return (
    <FleetShell
      active="refdata"
      wired
      title="Reference data"
      caption="Breeds, codes, units and medicines that clinics read"
      actions={<React.Fragment>
        {live && <button style={btnLine} onClick={remote.reload}><FI name="refresh" size={13} color={C.inkSoft}/>Refresh</button>}
        <button style={live ? {...btnLine, ...btnOff} : btnLine} disabled={live} title={live ? waiting : undefined}><FI name="upload" size={13} color={C.inkSoft}/>Import CSV</button>
        <button style={live ? {...btnTerra, ...btnOff} : btnTerra} disabled={live} title={live ? waiting : undefined}><FI name="check" size={13} color={live ? C.inkSoft : C.onAccent}/>{live ? "Publish changes" : "Publish 4 changes"}</button>
      </React.Fragment>}
    >
      <Remote remote={remote} what="reference data">{page => <ReferenceBody page={page} pickOrg={setOrganizationId}/>}</Remote>
    </FleetShell>
  );
}

function ReferenceBody({page, pickOrg}) {
  const live = page.source === "api";
  const t = referenceTotals(page);
  const [selected, setSelected] = React.useState(page.datasets.length ? page.datasets[0].id : "");
  const current = page.datasets.find(d => d.id === selected) || page.datasets[0] || null;
  const kpis = [
    {label: "Datasets", value: num(t.datasets), sub: "in this organization's schema", tone: "idle"},
    {label: "Rows", value: num(t.rows), sub: "across all datasets", tone: "idle"},
    {label: "Clinic-added rows", value: num(t.clinicAdded), sub: "added by a clinic for itself", tone: "idle"},
    {label: "Requests from clinics", value: num(t.pending), sub: "waiting for review", tone: t.pending ? "info" : "idle"},
  ];
  return (
    <React.Fragment>
      <KpiStrip items={kpis} min={170}/>
      <div className="fl-cols">
        <div className="fl-main">
          <Card>
            <CardHead icon="layers" title="Datasets" caption={live ? "Row counts are read from the chosen organization's schema" : "Select one to see its draft changes"}
              right={page.orgs.length > 0 && <SelectField id="ref-org" label="Organization" value={page.organizationId} onChange={pickOrg} options={page.orgs.map(o => ({value: o.id, label: o.name}))}/>}/>
            <ColHead grid={GRID[page.source]} gap={10} cols={COLS[page.source]}/>
            {page.datasets.length === 0 && <div style={{padding: "12px 14px", fontSize: 12, color: C.muted}}>{page.orgs.length ? "This organization has no reference data." : "There are no organizations yet, so there is nothing to count."}</div>}
            {page.datasets.map((d, i) => {
              const on = current && d.id === current.id;
              return (
                <button key={d.id} onClick={() => setSelected(d.id)} aria-pressed={on} style={{
                  display: "grid", gridTemplateColumns: GRID[page.source], gap: 10, alignItems: "center", width: "100%", textAlign: "left",
                  padding: "7px 14px 7px 11px", cursor: "pointer", fontFamily: FONT_SANS, border: 0,
                  borderBottom: i === page.datasets.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
                  borderLeft: `3px solid ${on ? C.terra : "transparent"}`, background: on ? alpha(C.terraSoft, "18") : "transparent",
                }}>
                  <span style={{minWidth: 0}}>
                    <span className="fl-nw" style={{display: "block", fontSize: 12.5, fontWeight: 600, color: C.ink}}>{d.name}</span>
                    <span className="fl-nw" style={{display: "block", fontSize: 10.5, color: C.muted, marginTop: 2}}>{live ? d.id : KIND[d.kind].note}</span>
                  </span>
                  {!live && <span><Code tone={d.kind === "template" ? "info" : undefined}>{KIND[d.kind].label}</Code></span>}
                  <span style={{textAlign: "right"}}><Mono size={12} color={C.inkSoft}>{num(d.rows)}</Mono></span>
                  {live && <span style={{textAlign: "right"}}><Mono size={12} color={d.clinicAdded ? C.terraInk : C.muted}>{num(d.clinicAdded)}</Mono></span>}
                  {!live && <span style={{textAlign: "right"}}><Mono size={11.5} color={C.muted}>v{d.version}</Mono></span>}
                  <span className="fl-nw"><Mono size={10.5} color={C.muted}>{live ? (d.changedAt ? `${timeAgo(d.changedAt)}` : "Not recorded") : d.changed}</Mono></span>
                  {!live && (
                    <span style={{display: "flex", justifyContent: "flex-end"}}>
                      <Pill tone={hasDraft(d) ? "warn" : "ok"} dot={false}>{hasDraft(d) ? `${d.draft} in draft` : "Published"}</Pill>
                    </span>
                  )}
                </button>
              );
            })}
            {live && <CardFoot><span>Clinic-added counts rows a clinic added for itself, where the dataset allows that. Versions are not tracked yet.</span></CardFoot>}
          </Card>

          {live ? (
            <Card>
              <CardHead icon="edit" title={`Draft changes${current ? " · " + current.name : ""}`} caption="Edit once, review, then publish as a version" right={<SampleTag>Not available yet</SampleTag>}/>
              <div style={{padding: "10px 14px", fontSize: 12, color: C.inkSoft, lineHeight: 1.55}}>
                Drafts, versions and publishing arrive in a later phase. Until then this page shows what each organization holds and does not change it.
                {current && current.changedAt && <span> {current.name} last changed on {formatDate(current.changedAt)}.</span>}
              </div>
            </Card>
          ) : current && (
            <Card>
              <CardHead icon="edit" title={`Draft changes · ${current.name}`} caption={`Will publish as v${current.version + 1}`}
                right={<button style={btnSm}>Discard draft</button>}/>
              {current.id === "breeds" ? page.draft.map((c, i) => (
                <div key={c.label} style={{
                  display: "flex", alignItems: "center", gap: 12, padding: "7px 14px", flexWrap: "wrap",
                  borderBottom: i === page.draft.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
                }}>
                  <span style={{width: 62, flexShrink: 0}}><Code tone={OP[c.op].tone}>{OP[c.op].label}</Code></span>
                  <div style={{flex: "1 1 220px", minWidth: 0}}>
                    <div style={{fontSize: 12.5, fontWeight: 600}}>{c.label}</div>
                    <div style={{fontSize: 10.5, color: C.muted, marginTop: 2, lineHeight: 1.4}}>{c.detail}</div>
                  </div>
                  <Mono size={10.5} color={C.muted}>{c.by}</Mono>
                </div>
              )) : (
                <div style={{padding: "10px 14px", fontSize: 12, color: C.muted}}>
                  {hasDraft(current) ? `${current.draft} draft changes. Open the dataset to review them.` : "No draft changes. Everything is published."}
                </div>
              )}
              <CardFoot>
                <span>A removal is published only after every org's rows are repointed. Nothing is hard-deleted.</span>
              </CardFoot>
            </Card>
          )}
        </div>

        <div className="fl-rail">
          <Card>
            <CardHead icon="chat" title="Suggestions from clinics" caption={live ? "Pending catalog requests in this organization" : "Local additions that may belong in the shared list"}
              right={page.pendingCount > 0 ? <Pill tone="info" dot={false}>{num(page.pendingCount)}</Pill> : null}/>
            <div style={{padding: "4px 0"}}>
              {page.suggestions.length === 0 && <div style={{padding: "6px 12px", fontSize: 12, color: C.muted}}>No requests are waiting.</div>}
              {page.suggestions.map(s => (
                <div key={s.id} style={{display: "flex", alignItems: "center", gap: 10, padding: "5px 12px"}}>
                  <div style={{flex: 1, minWidth: 0}}>
                    <div style={{fontSize: 11.5, fontWeight: 600, lineHeight: 1.4, overflowWrap: "anywhere"}}>{live ? <React.Fragment><Code>{s.kind}</Code> {s.name}{s.code ? ` (${s.code})` : ""}</React.Fragment> : s.text}</div>
                    <div className="fl-nw" style={{fontSize: 10.5, color: C.muted}}>{live ? [s.from, timeAgo(s.createdAt)].filter(Boolean).join(" · ") : `${s.from} · ${s.when}`}</div>
                  </div>
                  {!live && <button style={btnXs}>Add to draft</button>}
                </div>
              ))}
            </div>
            {live && page.pendingCount > page.suggestions.length && <CardFoot><span>Showing the newest {page.suggestions.length} of {num(page.pendingCount)}.</span></CardFoot>}
            {live && <CardFoot><span>Shown here to read. Acting on a request from Fleet arrives with publishing.</span></CardFoot>}
          </Card>
          <Card>
            <CardHead icon="list" title="How it reaches clinics" caption={live ? "The design, once publishing exists" : "One copy, read by all"}/>
            <RuleList rules={[
              "Shared datasets are read by every clinic in the organization and are not copied per clinic.",
              "Publishing bumps the version. Devices pull the change at their next sync.",
              "A clinic can add its own entry locally where the dataset allows it. It shows here as a suggestion.",
            ]}/>
          </Card>
        </div>
      </div>
    </React.Fragment>
  );
}
