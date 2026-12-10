// AdoptionPage.jsx — Adoption (sample page): which orgs use the product, and which are going quiet.
import React from "react";
import {C, FONT_SANS, FONT_MONO, TONE, useT, FI, Pill, Code, Card, CardHead, ColHead, Bar, Spark, Dot, OrgMark, Mono, btnLine, btnTerra, btnInk, FleetShell, navigate, KpiStrip, FilterChips, SearchBox, RuleList, KvRows, NoteBox, CardFoot, Avatar, Toggle, Meter, CellMeter, Banner, Field, Eyebrow, Rows, OrgCell, Two, Txt, StepList, CodeBlock, SampleNote, Choice, btnSm, btnXs, btnSmDanger, RED} from "../../../shared/ui/index.js";
import {useAdoption} from "../application/useAdoption.js";

const AD_GRID = "minmax(150px,1.4fr) minmax(92px,0.9fr) minmax(120px,1fr) 60px 70px 96px";

export default function AdoptionPage() {
  const {rows, quiet, kpis, features} = useAdoption();
  return (
    <FleetShell
      active="adoption"
      title="Adoption"
      caption="Who uses the product, how much, and which orgs are going quiet"
      updated="Updated today 06:00"
    >
      <SampleNote>A sketch of the idea. The counts would come from events the clinic app already records, or from an analytics product.</SampleNote>
      <KpiStrip items={kpis} min={210}/>
      <div className="fl-cols">
        <div className="fl-main">
          <Card>
            <CardHead icon="pulse" title="Use by organization" caption="Falling fastest first · 11 of 40 shown"/>
            <Rows grid={AD_GRID} items={rows} keyOf={r => r.code}
              cols={[{label: "Organization"}, {label: "Active staff"}, {label: "Visits per day · 8 weeks"}, {label: "Trend", right: true}, {label: "Features", right: true}, {label: "State", right: true}]}
              tone={r => (r.state.tone === "crit" ? "crit" : null)}
              cells={r => [
                <OrgCell code={r.code} color={r.color} name={r.name} sub={r.plan}/>,
                <div style={{flex: 1, minWidth: 0}}>
                  <div style={{marginBottom: 3}}><Mono size={10.5} color={C.muted}>{r.wau} of {r.seats} · {r.share}%</Mono></div>
                  <Bar pct={r.share} tone={r.share < 35 ? "crit" : r.share < 60 ? "warn" : "ok"}/>
                </div>,
                <div style={{display: "flex", alignItems: "center", gap: 8}}>
                  <Spark data={r.visits} tone={r.state.tone} w={76}/>
                  <Mono size={11} color={C.inkSoft}>{r.visits[r.visits.length - 1]}</Mono>
                </div>,
                <Mono size={11.5} color={r.trend < -9 ? RED : r.trend < 0 ? C.rust : C.sageDark} weight={700}>{r.trend > 0 ? "+" : ""}{r.trend}%</Mono>,
                <Mono size={11} color={C.muted}>{r.features} of 8</Mono>,
                <Pill tone={r.state.tone} dot={false}>{r.state.label}</Pill>,
              ]}/>
          </Card>
        </div>
        <div className="fl-rail">
          <Card>
            <CardHead icon="alert" title="Worth a call" caption="Before they ask to cancel"/>
            {quiet.map((q, i) => (
              <div key={q.code} style={{padding: "6px 12px", borderBottom: i === quiet.length - 1 ? "none" : `1px solid ${C.lineSoft}`}}>
                <div style={{display: "flex", alignItems: "baseline", gap: 8}}>
                  <span className="fl-nw" style={{flex: 1, fontSize: 12, fontWeight: 600, minWidth: 0}}>{q.name}</span>
                  <Mono size={11} color={RED} weight={700}>{q.trend}%</Mono>
                </div>
                <div style={{fontSize: 10.5, color: C.muted, lineHeight: 1.4}}>{q.wau} of {q.seats} staff active · {q.features} of 8 features</div>
              </div>
            ))}
            <NoteBox style={{marginTop: 8}}>Harborview's drop is the sync incident, not lost interest. Check Incidents before calling.</NoteBox>
          </Card>
          <Card>
            <CardHead icon="grid" title="Feature use" caption="Share of orgs that used it this week"/>
            <div style={{padding: "6px 12px 8px", display: "flex", flexDirection: "column", gap: 6}}>
              {features.map(f => (
                <div key={f.name}>
                  <div style={{display: "flex", alignItems: "baseline", gap: 8, marginBottom: 3}}>
                    <span style={{flex: 1, fontSize: 11.5, color: C.inkSoft}}>{f.name}</span>
                    <Mono size={10.5} color={C.muted}>{f.pct}%</Mono>
                  </div>
                  <Bar pct={f.pct} tone={f.pct < 40 ? "warn" : "ok"}/>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </FleetShell>
  );
}
