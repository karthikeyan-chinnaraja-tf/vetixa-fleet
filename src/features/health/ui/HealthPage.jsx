// HealthPage.jsx — Health & SLOs. Infra numbers are mirrored from CloudWatch; Fleet adds the per-org view.
import React from "react";
import {alpha} from "../../../shared/ui/index.js";
import {C, FONT_SANS, FONT_MONO, TONE, useT, FI, Pill, Code, Card, CardHead, ColHead, Bar, Spark, Dot, OrgMark, Mono, btnLine, btnTerra, btnInk, FleetShell, navigate, KpiStrip, FilterChips, SearchBox, RuleList, KvRows, NoteBox, CardFoot, Avatar, Toggle, Meter, CellMeter, Banner, Field, Eyebrow, btnSm, btnXs, btnSmDanger, RED} from "../../../shared/ui/index.js";
import {useHealth} from "../application/useHealth.js";

const SLO_GRID = "minmax(170px,1.7fr) 60px 66px minmax(90px,1fr) 52px 92px";
const ORG_GRID = "minmax(150px,1.5fr) 66px minmax(110px,1fr) 62px 86px";

export default function HealthPage() {
  const {kpis, slos, orgs, services, database} = useHealth();
  return (
    <FleetShell
      active="health"
      title="Health & SLOs"
      caption="Infrastructure mirrored from CloudWatch · objectives measured over 30 days"
      updated="Updated 1 min ago"
      actions={<React.Fragment>
        <button style={btnLine}><FI name="external" size={13} color={C.inkSoft}/>CloudWatch dashboard</button>
        <button style={btnInk}><FI name="refresh" size={13} color={C.card}/>Refresh</button>
      </React.Fragment>}
    >
      <KpiStrip items={kpis}/>
      <div className="fl-cols">
        <div className="fl-main">
          <Card>
            <CardHead icon="gauge" title="Service level objectives" caption="Budget left is the share of allowed failure not yet spent"/>
            <ColHead grid={SLO_GRID} gap={10} cols={[
              {label: "Objective"}, {label: "Target", right: true}, {label: "Actual", right: true}, {label: "Budget left"}, {label: "Burn", right: true}, {label: "State", right: true},
            ]}/>
            {slos.map((s, i) => (
              <div key={s.id} style={{
                display: "grid", gridTemplateColumns: SLO_GRID, gap: 10, alignItems: "center", padding: "8px 14px 8px 11px",
                borderBottom: i === slos.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
                borderLeft: `3px solid ${s.tone === "crit" ? C.red : "transparent"}`,
                background: s.tone === "crit" ? alpha(C.red, "06") : "transparent",
              }}>
                <div style={{minWidth: 0}}>
                  <div style={{fontSize: 12.5, fontWeight: 600}}>{s.name}</div>
                  <div style={{fontSize: 10.5, color: C.muted, marginTop: 2, lineHeight: 1.4}}>{s.detail}</div>
                </div>
                <div style={{textAlign: "right"}}><Mono size={11.5} color={C.muted}>{s.target}%</Mono></div>
                <div style={{textAlign: "right"}}><Mono size={12} color={s.tone === "crit" ? RED : C.ink} weight={700}>{s.actual}%</Mono></div>
                <div style={{minWidth: 0}}>
                  <div style={{marginBottom: 4}}><Mono size={10.5} color={C.muted}>{s.budget}%</Mono></div>
                  <Bar pct={s.budget} tone={s.tone}/>
                </div>
                <div style={{textAlign: "right"}}><Mono size={11.5} color={s.tone === "ok" ? C.muted : TONE[s.tone].fg} weight={600}>{s.burn}</Mono></div>
                <div style={{display: "flex", justifyContent: "flex-end"}}><Pill tone={s.tone} pulse={s.tone === "crit"}>{s.label}</Pill></div>
              </div>
            ))}
          </Card>

          <Card>
            <CardHead icon="org" title="Health by organization" caption="Worst uptime first · 8 of 40"
              right={<a href="#organizations" style={btnSm}>All organizations</a>}/>
            <ColHead grid={ORG_GRID} gap={10} cols={[
              {label: "Organization"}, {label: "Uptime", right: true}, {label: "p95 · last 8h"}, {label: "Unsynced", right: true}, {label: "State", right: true},
            ]}/>
            {orgs.map((o, i) => (
              <div key={o.code} style={{
                display: "grid", gridTemplateColumns: ORG_GRID, gap: 10, alignItems: "center", padding: "6px 14px",
                borderBottom: i === orgs.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
              }}>
                <div style={{display: "flex", alignItems: "center", gap: 10, minWidth: 0}}>
                  <OrgMark code={o.code} color={o.color} size={26} radius={7}/>
                  <div style={{minWidth: 0}}>
                    <div className="fl-nw" style={{fontSize: 12, fontWeight: 600}}>{o.name}</div>
                    <span className="fl-nw" style={{display: "block", minWidth: 0}}><Mono size={10} color={C.muted}>{o.schema}</Mono></span>
                  </div>
                </div>
                <div style={{textAlign: "right"}}><Mono size={12} color={o.uptime < 99.9 ? TONE[o.tone === "ok" ? "warn" : o.tone].fg : C.ink} weight={600}>{o.uptime}%</Mono></div>
                <div style={{display: "flex", alignItems: "center", gap: 10, minWidth: 0}}>
                  <Spark data={o.spark} tone={o.tone}/>
                  <Mono size={11} color={C.muted}>{o.p95.toLocaleString()} ms</Mono>
                </div>
                <div style={{textAlign: "right"}}><Mono size={11.5} color={o.backlog > 20 ? C.rust : C.muted} weight={600}>{o.backlog.toLocaleString()}</Mono></div>
                <div style={{display: "flex", justifyContent: "flex-end"}}><Pill tone={o.tone} pulse={o.tone === "crit"}>{TONE[o.tone].label}</Pill></div>
              </div>
            ))}
          </Card>
        </div>

        <div className="fl-rail">
          <Card>
            <CardHead icon="pulse" title="Service health" caption="Infra mirrored · product owned"/>
            <div style={{padding: "4px 0"}}>
              {services.map(s => (
                <div key={s.name} style={{display: "flex", alignItems: "center", gap: 9, padding: "5px 12px"}}>
                  <Dot tone={s.tone} size={7} pulse={s.pulse}/>
                  <span className="fl-nw" style={{flex: 1, fontSize: 12, fontWeight: 500, minWidth: 0}}>{s.name}</span>
                  <Mono size={10.5} color={s.tone === "ok" ? C.muted : TONE[s.tone].fg}>{s.meta}</Mono>
                </div>
              ))}
            </div>
          </Card>
          <Card>
            <CardHead icon="database" title="Database" caption="pg-prod-02 · every org schema lives here"/>
            <KvRows rows={database}/>
            <NoteBox>One instance means every org shares its fate. Multi-AZ is the next step once an hour of sync downtime is no longer acceptable.</NoteBox>
          </Card>
          <Card>
            <CardHead icon="bell" title="This page does not alert" caption="It shows state; alarms do the waking"/>
            <RuleList rules={[
              "CloudWatch alarms and Fleet rules publish to one SNS topic.",
              "Critical alerts call the on-call phone. Others go to the team chat and email.",
              "Rules and routing are set on Incidents & alerts.",
            ]}/>
          </Card>
        </div>
      </div>
    </FleetShell>
  );
}
