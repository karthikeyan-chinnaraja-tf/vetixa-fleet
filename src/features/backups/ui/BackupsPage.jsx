// BackupsPage.jsx — Backups & restore: instance backups, per-org schema dumps, and the restore runbook.
import React from "react";
import {alpha} from "../../../shared/ui/index.js";
import {C, FONT_SANS, FONT_MONO, TONE, useT, FI, Pill, Code, Card, CardHead, ColHead, Bar, Spark, Dot, OrgMark, Mono, btnLine, btnTerra, btnInk, FleetShell, navigate, KpiStrip, FilterChips, SearchBox, RuleList, KvRows, NoteBox, CardFoot, Avatar, Toggle, Meter, CellMeter, Banner, Field, Eyebrow, btnSm, btnXs, btnSmDanger, RED} from "../../../shared/ui/index.js";
import {useBackups} from "../application/useBackups.js";
import {SOURCES} from "../domain/backups.rules.js";

const DP_GRID = "minmax(150px,1.5fr) minmax(96px,0.9fr) 70px 66px 78px 84px";
const RS_GRID = "minmax(120px,1fr) minmax(170px,1.6fr) 96px 64px 76px";

export default function BackupsPage() {
  const {dumps, restores, levels, kpis} = useBackups();
  const [source, setSource] = React.useState("dump");
  const src = SOURCES[source];
  const steps = [
    "Restore into a scratch schema, never over the live one.",
    "Run the data-quality checks on the scratch copy.",
    "Swap the schemas in one transaction. Keep the old one for 7 days.",
    "Ask the org's devices to re-bootstrap. They push again anything newer than the restore point.",
  ];
  return (
    <FleetShell
      active="backups"
      title="Backups & restore"
      caption="Instance backups for everything · a nightly dump per org for restoring one org quickly"
      updated="Updated 6 min ago"
      actions={<React.Fragment>
        <button style={btnLine}><FI name="play" size={13} color={C.inkSoft}/>Run a restore drill</button>
        <button style={btnInk}><FI name="refresh" size={13} color={C.card}/>Refresh</button>
      </React.Fragment>}
    >
      <Banner tone="warn" icon="alert" title="Last night's dump was missed for org_ironwood"
        tags={<Code tone="warn">29h old</Code>}
        actions={<button style={btnSm}>Dump now</button>}>
        The job timed out while the schema was locked by a long report. Point-in-time recovery still covers this org; only the fast restore path is stale.
      </Banner>
      <KpiStrip items={kpis} min={170}/>
      <div className="fl-cols">
        <div className="fl-main">
          <Card>
            <CardHead icon="database" title="Schema dumps" caption="One file per org in S3 · kept 30 days · 12 of 40 shown"/>
            <ColHead grid={DP_GRID} gap={10} cols={[
              {label: "Organization · schema"}, {label: "Last dump"}, {label: "Size", right: true}, {label: "Took", right: true}, {label: "State", right: true}, {label: "", right: true},
            ]}/>
            {dumps.map((d, i) => (
              <div key={d.code} style={{
                display: "grid", gridTemplateColumns: DP_GRID, gap: 10, alignItems: "center", padding: "6px 14px",
                borderBottom: i === dumps.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
                background: d.tone === "crit" ? alpha(C.red, "06") : "transparent",
              }}>
                <div style={{display: "flex", alignItems: "center", gap: 10, minWidth: 0}}>
                  <OrgMark code={d.code} color={d.color} size={26} radius={7}/>
                  <div style={{minWidth: 0}}>
                    <div className="fl-nw" style={{fontSize: 12, fontWeight: 600}}>{d.name}</div>
                    <span className="fl-nw" style={{display: "block", minWidth: 0}}><Mono size={10} color={C.muted}>{d.schema}</Mono></span>
                  </div>
                </div>
                <div className="fl-nw"><Mono size={11} color={d.tone === "crit" ? RED : C.muted}>{d.at}</Mono></div>
                <div style={{textAlign: "right"}}><Mono size={11} color={C.inkSoft}>{d.size}</Mono></div>
                <div style={{textAlign: "right"}}><Mono size={11} color={C.muted}>{d.took}</Mono></div>
                <div style={{display: "flex", justifyContent: "flex-end"}}><Pill tone={d.tone} dot={false}>{d.label}</Pill></div>
                <div style={{display: "flex", justifyContent: "flex-end"}}><button style={btnXs}>Restore…</button></div>
              </div>
            ))}
          </Card>

          <Card>
            <CardHead icon="history" title="Restores and drills" caption="A drill restores into a scratch schema and checks it"/>
            <ColHead grid={RS_GRID} gap={10} cols={[{label: "What"}, {label: "Target"}, {label: "Source"}, {label: "Took", right: true}, {label: "Result", right: true}]}/>
            {restores.map((r, i) => (
              <div key={r.target} style={{
                display: "grid", gridTemplateColumns: RS_GRID, gap: 10, alignItems: "center", padding: "6px 14px",
                borderBottom: i === restores.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
              }}>
                <div style={{minWidth: 0}}>
                  <div className="fl-nw" style={{fontSize: 12, fontWeight: 600}}>{r.what}</div>
                  <Mono size={10} color={C.muted}>{r.when} · {r.by}</Mono>
                </div>
                <div className="fl-nw" style={{fontSize: 11.5, color: C.inkSoft, minWidth: 0}}>{r.target}</div>
                <div><Code>{r.source}</Code></div>
                <div style={{textAlign: "right"}}><Mono size={11} color={C.muted}>{r.took}</Mono></div>
                <div style={{display: "flex", justifyContent: "flex-end"}}><Pill tone="ok" dot={false}>{r.result}</Pill></div>
              </div>
            ))}
          </Card>
        </div>

        <div className="fl-rail">
          <Card>
            <CardHead icon="reset" title="Restore one org" caption="Engineer role · MFA · audited"/>
            <div style={{padding: "9px 12px 6px", display: "flex", flexDirection: "column", gap: 12}}>
              <Field id="rs-org" label="Organization" value="Ironwood Animal Care" readOnly tail={<FI name="chevDown" size={13} color={C.muted}/>}/>
              <div>
                <Eyebrow style={{marginBottom: 5}}>Source</Eyebrow>
                <div style={{display: "flex", gap: 6}}>
                  {Object.entries(SOURCES).map(([id, s]) => (
                    <button key={id} onClick={() => setSource(id)} aria-pressed={source === id} style={{
                      flex: 1, padding: "5px 6px", borderRadius: 9, cursor: "pointer", fontFamily: FONT_SANS, fontSize: 11.5, fontWeight: 600,
                      background: source === id ? C.ink : C.bg, color: source === id ? C.card : C.inkSoft,
                      border: `1px solid ${source === id ? C.ink : C.line}`,
                    }}>{s.label}</button>
                  ))}
                </div>
                <div style={{fontSize: 10.5, color: C.muted, marginTop: 6, lineHeight: 1.45}}>{src.note}</div>
              </div>
            </div>
            <KvRows rows={[["Time to restore", src.speed], ["Data lost", src.loss, source === "dump" ? "warn" : undefined]]}/>
            <div style={{padding: "2px 12px 0"}}><Eyebrow>Then, every time</Eyebrow></div>
            <RuleList rules={steps}/>
            <div style={{padding: "0 12px 10px"}}>
              <button style={{...btnTerra, width: "100%", justifyContent: "center"}}>Restore into scratch schema</button>
            </div>
          </Card>
          <Card>
            <CardHead icon="shield" title="Recovery targets" caption="By what went wrong"/>
            {levels.map((l, i) => (
              <div key={l.name} style={{padding: "6px 12px", borderBottom: i === levels.length - 1 ? "none" : `1px solid ${C.lineSoft}`}}>
                <div style={{fontSize: 12, fontWeight: 600, lineHeight: 1.4}}>{l.name}</div>
                <div style={{fontSize: 10.5, color: C.muted, marginTop: 2, lineHeight: 1.4}}>{l.how}</div>
                <div style={{display: "flex", gap: 14, marginTop: 5}}>
                  <Mono size={10.5} color={C.inkSoft}>lose {l.loss}</Mono>
                  <Mono size={10.5} color={C.inkSoft}>back in {l.back}</Mono>
                </div>
              </div>
            ))}
            <NoteBox style={{marginTop: 10}}>Targets, not measurements. Each drill replaces a target with a measured time.</NoteBox>
          </Card>
        </div>
      </div>
    </FleetShell>
  );
}
