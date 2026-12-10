// DataImportPage.jsx — Data import: bring an org's existing records in, with a dry run before anything is written.
import React from "react";
import {C, FONT_SANS, FONT_MONO, TONE, useT, FI, Pill, Code, Card, CardHead, ColHead, Bar, Spark, Dot, OrgMark, Mono, btnLine, btnTerra, btnInk, FleetShell, navigate, KpiStrip, FilterChips, SearchBox, RuleList, KvRows, NoteBox, CardFoot, Avatar, Toggle, Meter, CellMeter, Banner, Field, Eyebrow, Rows, OrgCell, Two, Txt, StepList, CodeBlock, SampleNote, Choice, btnSm, btnXs, btnSmDanger, RED} from "../../../shared/ui/index.js";
import {useDataImport} from "../application/useDataImport.js";
import {IMPORT_STATE, DATASETS} from "../domain/data-import.rules.js";

const DI_GRID = "minmax(150px,1.4fr) 88px minmax(130px,1.2fr) 64px 58px 92px";
const MP_GRID = "minmax(96px,0.8fr) minmax(200px,1.8fr) minmax(70px,0.6fr)";

export default function DataImportPage() {
  const {imports, detail, kpis} = useDataImport();
  const [dataset, setDataset] = React.useState("Clients");
  return (
    <FleetShell
      active="dataimport"
      title="Data import"
      caption="Load an org's existing clients, patients and price lists · always a dry run first"
      updated="Updated 1 min ago"
      actions={<React.Fragment>
        <button style={btnLine}><FI name="download" size={13} color={C.inkSoft}/>CSV templates</button>
        <button style={btnTerra}><FI name="upload" size={13} color={C.onAccent}/>New import</button>
      </React.Fragment>}
    >
      <KpiStrip items={kpis} min={200}/>
      <div className="fl-cols">
        <div className="fl-main">
          <Card>
            <CardHead icon="upload" title="Imports" caption="Newest first"/>
            <Rows grid={DI_GRID} items={imports} keyOf={r => r.id}
              cols={[{label: "Organization"}, {label: "Dataset"}, {label: "File"}, {label: "Rows", right: true}, {label: "Bad", right: true}, {label: "State", right: true}]}
              tone={r => (r.id === detail.id ? "on" : r.state === "failed" ? "crit" : null)}
              cells={r => [
                <OrgCell {...r.org} sub={`${r.id} · ${r.by} · ${r.when}`}/>,
                <Code>{r.dataset}</Code>,
                <Mono size={10.5} color={C.inkSoft}>{r.file}</Mono>,
                <Mono size={11.5} color={C.inkSoft}>{r.rows.toLocaleString()}</Mono>,
                <Mono size={11.5} color={r.bad ? C.rust : C.muted} weight={r.bad ? 700 : 500}>{r.bad}</Mono>,
                <Pill tone={IMPORT_STATE[r.state].tone} dot={false}>{IMPORT_STATE[r.state].label}</Pill>,
              ]}/>
          </Card>

          <Card>
            <CardHead icon="clipboard" title={`${detail.run.org.name} · ${detail.run.dataset}`} caption={`${detail.id} · ${detail.run.file}`}
              right={<div style={{display: "flex", gap: 7}}>
                <button style={btnXs}>Download {detail.rejected} rejected rows</button>
                <button style={{...btnXs, background: C.terra, color: C.onAccent, border: 0}}>Import 2,084 valid rows</button>
              </div>}/>
            <div style={{display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))"}}>
              <div style={{borderRight: `1px solid ${C.lineSoft}`}}>
                <StepList steps={detail.steps}/>
                <div style={{padding: "2px 12px 10px"}}>
                  <Eyebrow style={{marginBottom: 5}}>Why rows were rejected</Eyebrow>
                  {detail.errors.map(e => (
                    <div key={e.reason} style={{display: "flex", alignItems: "center", gap: 10, padding: "3px 0"}}>
                      <span style={{flex: 1, fontSize: 11.5, color: C.inkSoft}}>{e.reason}</span>
                      <Mono size={11.5} color={C.rust} weight={700}>{e.n}</Mono>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <Rows grid={MP_GRID} items={detail.mapping} keyOf={m => m.col}
                  cols={[{label: "Column in file"}, {label: "Goes to"}, {label: "Sample"}]}
                  cells={m => [
                    <Txt>{m.col}</Txt>,
                    <Mono size={10.5} color={m.field === "ignored" ? C.muted : C.ink} weight={m.field === "ignored" ? 500 : 600}>{m.field}</Mono>,
                    <Mono size={10.5} color={C.muted}>{m.sample}</Mono>,
                  ]}/>
              </div>
            </div>
          </Card>
        </div>

        <div className="fl-rail">
          <Card>
            <CardHead icon="upload" title="New import" caption="Into one org's schema"/>
            <div style={{padding: "10px 12px 12px", display: "flex", flexDirection: "column", gap: 9}}>
              <Field id="di-org" label="Organization" value="Fernhill Pet Hospital" readOnly tail={<FI name="chevDown" size={13} color={C.muted}/>}/>
              <div>
                <Eyebrow style={{marginBottom: 5}}>Dataset</Eyebrow>
                <Choice options={DATASETS} value={dataset} onChange={setDataset}/>
              </div>
              <div style={{padding: "14px 10px", borderRadius: 9, border: `1.5px dashed ${C.mutedSoft}`, background: C.bg, textAlign: "center", fontSize: 11.5, color: C.muted, lineHeight: 1.5}}>
                Drop a CSV or Excel file here<br/>up to 50 MB
              </div>
              <button style={{...btnTerra, justifyContent: "center"}}>Upload and map columns</button>
            </div>
          </Card>
          <Card>
            <CardHead icon="list" title="Rules" caption="What keeps an import safe"/>
            <RuleList rules={[
              "Nothing is written before a dry run has been reviewed.",
              "Rows go in through the app's own services: validated, audited and synced to devices.",
              "Clients are matched on phone number, so a second import does not duplicate them.",
              "An import can be rolled back for 7 days. Files are deleted after 30.",
            ]}/>
          </Card>
        </div>
      </div>
    </FleetShell>
  );
}
