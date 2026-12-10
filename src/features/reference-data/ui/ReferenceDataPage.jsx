// ReferenceDataPage.jsx — Reference data: the catalogs every org reads, edited once here.
import React from "react";
import {alpha} from "../../../shared/ui/index.js";
import {C, FONT_SANS, FONT_MONO, TONE, useT, FI, Pill, Code, Card, CardHead, ColHead, Bar, Spark, Dot, OrgMark, Mono, btnLine, btnTerra, btnInk, FleetShell, navigate, KpiStrip, FilterChips, SearchBox, RuleList, KvRows, NoteBox, CardFoot, Avatar, Toggle, Meter, CellMeter, Banner, Field, Eyebrow, btnSm, btnXs, btnSmDanger, RED} from "../../../shared/ui/index.js";
import {useReferenceData} from "../application/useReferenceData.js";
import {KIND, OP, hasDraft} from "../domain/reference-data.rules.js";

const DS_GRID = "minmax(150px,1.5fr) 84px 60px 56px minmax(90px,0.9fr) 110px";

export default function ReferenceDataPage() {
  const {DATASETS, DRAFT, SUGGESTIONS, REF_KPIS} = useReferenceData();
  const [selected, setSelected] = React.useState("breeds");
  const current = DATASETS.find(d => d.id === selected);
  return (
    <FleetShell
      active="refdata"
      title="Reference data"
      caption="Breeds, codes and schedules shared by every org · edited once, published by version"
      updated="Updated 5 min ago"
      actions={<React.Fragment>
        <button style={btnLine}><FI name="upload" size={13} color={C.inkSoft}/>Import CSV</button>
        <button style={btnTerra}><FI name="check" size={13} color={C.onAccent}/>Publish 4 changes</button>
      </React.Fragment>}
    >
      <KpiStrip items={REF_KPIS} min={170}/>
      <div className="fl-cols">
        <div className="fl-main">
          <Card>
            <CardHead icon="layers" title="Datasets" caption="Select one to see its draft changes"/>
            <ColHead grid={DS_GRID} gap={10} cols={[
              {label: "Dataset"}, {label: "Kind"}, {label: "Rows", right: true}, {label: "Version", right: true}, {label: "Last change"}, {label: "State", right: true},
            ]}/>
            {DATASETS.map((d, i) => {
              const on = d.id === selected;
              return (
                <button key={d.id} onClick={() => setSelected(d.id)} aria-pressed={on} style={{
                  display: "grid", gridTemplateColumns: DS_GRID, gap: 10, alignItems: "center", width: "100%", textAlign: "left",
                  padding: "7px 14px 7px 11px", cursor: "pointer", fontFamily: FONT_SANS, border: 0,
                  borderBottom: i === DATASETS.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
                  borderLeft: `3px solid ${on ? C.terra : "transparent"}`, background: on ? alpha(C.terraSoft, "18") : "transparent",
                }}>
                  <span style={{minWidth: 0}}>
                    <span className="fl-nw" style={{display: "block", fontSize: 12.5, fontWeight: 600, color: C.ink}}>{d.name}</span>
                    <span className="fl-nw" style={{display: "block", fontSize: 10.5, color: C.muted, marginTop: 2}}>{KIND[d.kind].note}</span>
                  </span>
                  <span><Code tone={d.kind === "template" ? "info" : undefined}>{KIND[d.kind].label}</Code></span>
                  <span style={{textAlign: "right"}}><Mono size={12} color={C.inkSoft}>{d.rows.toLocaleString()}</Mono></span>
                  <span style={{textAlign: "right"}}><Mono size={11.5} color={C.muted}>v{d.version}</Mono></span>
                  <span className="fl-nw"><Mono size={10.5} color={C.muted}>{d.changed}</Mono></span>
                  <span style={{display: "flex", justifyContent: "flex-end"}}>
                    <Pill tone={hasDraft(d) ? "warn" : "ok"} dot={false}>{hasDraft(d) ? `${d.draft} in draft` : "Published"}</Pill>
                  </span>
                </button>
              );
            })}
          </Card>

          <Card>
            <CardHead icon="edit" title={`Draft changes · ${current.name}`} caption={`Will publish as v${current.version + 1}`}
              right={<button style={btnSm}>Discard draft</button>}/>
            {current.id === "breeds" ? DRAFT.map((c, i) => (
              <div key={c.label} style={{
                display: "flex", alignItems: "center", gap: 12, padding: "7px 14px", flexWrap: "wrap",
                borderBottom: i === DRAFT.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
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
        </div>

        <div className="fl-rail">
          <Card>
            <CardHead icon="list" title="How it reaches clinics" caption="One copy, read by all"/>
            <RuleList rules={[
              "Shared datasets live in the ref schema. Org schemas read them and never copy them.",
              "Publishing bumps the version. Devices pull the change at their next sync.",
              "Templates are copied at provisioning; an org can edit its copy afterwards.",
              "A clinic can add its own breed locally. It shows here as a suggestion.",
            ]}/>
          </Card>
          <Card>
            <CardHead icon="chat" title="Suggestions from clinics" caption="Local additions that may belong in the shared list"/>
            <div style={{padding: "4px 0"}}>
              {SUGGESTIONS.map(s => (
                <div key={s.text} style={{display: "flex", alignItems: "center", gap: 10, padding: "5px 12px"}}>
                  <div style={{flex: 1, minWidth: 0}}>
                    <div style={{fontSize: 11.5, fontWeight: 600, lineHeight: 1.4}}>{s.text}</div>
                    <div className="fl-nw" style={{fontSize: 10.5, color: C.muted}}>{s.from} · {s.when}</div>
                  </div>
                  <button style={btnXs}>Add to draft</button>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </FleetShell>
  );
}
