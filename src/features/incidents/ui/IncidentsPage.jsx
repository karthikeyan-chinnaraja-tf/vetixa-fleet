// IncidentsPage.jsx — Incidents & alerts: what is open, what is firing, and where alerts are sent.
import React from "react";
import {alpha} from "../../../shared/ui/index.js";
import {C, FONT_SANS, FONT_MONO, TONE, useT, FI, Pill, Code, Card, CardHead, ColHead, Bar, Spark, Dot, OrgMark, Mono, btnLine, btnTerra, btnInk, FleetShell, navigate, KpiStrip, FilterChips, SearchBox, RuleList, KvRows, NoteBox, CardFoot, Avatar, Toggle, Meter, CellMeter, Banner, Field, Eyebrow, btnSm, btnXs, btnSmDanger, RED} from "../../../shared/ui/index.js";
import {useIncidents} from "../application/useIncidents.js";
import {SEVERITY, ALERT_STATE} from "../domain/incidents.rules.js";

const AL_GRID = "minmax(170px,1.6fr) 84px minmax(110px,1fr) 58px 78px 80px";

export default function IncidentsPage() {
  const {INCIDENTS, RULES, ROUTING, RESOLVED, INC_KPIS, alertSets} = useIncidents();
  const [filter, setFilter] = React.useState("firing");
  const rows = alertSets[filter];
  return (
    <FleetShell
      active="incidents"
      title="Incidents & alerts"
      caption="CloudWatch alarms mirrored · Fleet's own product alerts · one routing table"
      updated="Updated just now"
      actions={<React.Fragment>
        <button style={btnLine}><FI name="bell" size={13} color={C.inkSoft}/>Mute for…</button>
        <button style={btnTerra}><FI name="plus" size={13} color={C.onAccent}/>Open incident</button>
      </React.Fragment>}
    >
      <KpiStrip items={INC_KPIS} min={170}/>
      <div className="fl-cols">
        <div className="fl-main">
          <Card>
            <CardHead icon="siren" title="Open incidents" caption="Newest first · one owner each"/>
            {INCIDENTS.map((n, i) => {
              const sev = SEVERITY[n.sev];
              return (
                <div key={n.id} style={{
                  padding: "8px 14px 8px 11px", display: "flex", gap: 14, alignItems: "flex-start", flexWrap: "wrap",
                  borderBottom: i === INCIDENTS.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
                  borderLeft: `3px solid ${sev.tone === "crit" ? C.red : C.terra}`,
                  background: sev.tone === "crit" ? alpha(C.red, "06") : "transparent",
                }}>
                  <div style={{flex: "1 1 320px", minWidth: 0}}>
                    <div style={{display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap"}}>
                      <Mono size={11} color={C.muted} weight={600}>{n.id}</Mono>
                      <Code tone={sev.tone}>{sev.label}</Code>
                      <span style={{fontSize: 12.5, fontWeight: 600, color: sev.tone === "crit" ? RED : C.ink}}>{n.title}</span>
                    </div>
                    <div style={{fontSize: 11.5, color: C.inkSoft, marginTop: 5, lineHeight: 1.5}}>{n.update}</div>
                    <div style={{marginTop: 5}}><Mono size={10.5} color={C.muted}>{n.scope} · opened {n.opened} · {n.owner ? "owner " + n.owner : "no owner"}</Mono></div>
                  </div>
                  <div style={{display: "flex", gap: 7, flexShrink: 0, flexWrap: "wrap"}}>
                    <a href={n.link} style={btnSm}>{n.linkLabel}</a>
                    {!n.owner && <button style={btnSm}>Take it</button>}
                    <button style={btnSm}>Resolve</button>
                  </div>
                </div>
              );
            })}
          </Card>

          <Card>
            <CardHead icon="bell" title="Alerts" caption="Each alert has a source, a scope and a route"/>
            <FilterChips value={filter} onChange={setFilter} chips={[
              {id: "firing", label: "Firing", n: alertSets.firing.length, accent: true},
              {id: "muted", label: "Muted", n: alertSets.muted.length},
              {id: "all", label: "All", n: alertSets.all.length},
            ]}/>
            <ColHead grid={AL_GRID} gap={10} cols={[
              {label: "Alert"}, {label: "Source"}, {label: "Scope"}, {label: "Since"}, {label: "Route"}, {label: "State", right: true},
            ]}/>
            {rows.map((a, i) => {
              const st = ALERT_STATE[a.state];
              return (
                <div key={a.name} style={{
                  display: "grid", gridTemplateColumns: AL_GRID, gap: 10, alignItems: "center", padding: "6px 14px",
                  borderBottom: i === rows.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
                }}>
                  <span className="fl-nw" style={{minWidth: 0}}><Mono size={11.5} color={C.ink} weight={600}>{a.name}</Mono></span>
                  <div><Code tone={a.source === "Fleet rule" ? "info" : undefined}>{a.source}</Code></div>
                  <span className="fl-nw" style={{minWidth: 0}}><Mono size={11} color={C.inkSoft}>{a.scope}</Mono></span>
                  <div><Mono size={11} color={C.muted}>{a.since}</Mono></div>
                  <div className="fl-nw" style={{fontSize: 11.5, color: C.inkSoft}}>{a.route}</div>
                  <div style={{display: "flex", justifyContent: "flex-end"}}><Pill tone={st.tone} pulse={a.state === "firing"}>{st.label}</Pill></div>
                </div>
              );
            })}
          </Card>
        </div>

        <div className="fl-rail">
          <Card>
            <CardHead icon="sliders" title="Fleet alert rules" caption="What AWS cannot see: per org and per device"
              right={<button style={btnXs}>Edit</button>}/>
            <div style={{padding: "4px 0"}}>
              {RULES.map(r => (
                <div key={r.name} style={{display: "flex", alignItems: "center", gap: 10, padding: "5px 12px"}}>
                  <div style={{flex: 1, minWidth: 0}}>
                    <div style={{fontSize: 11.5, fontWeight: 500, color: r.on ? C.ink : C.muted}}>{r.name}</div>
                    <Mono size={10.5} color={C.muted}>{r.threshold}</Mono>
                  </div>
                  <Toggle on={r.on} label={r.name}/>
                </div>
              ))}
            </div>
          </Card>
          <Card>
            <CardHead icon="chat" title="Routing" caption="Where an alert goes, by severity"/>
            <KvRows rows={ROUTING}/>
          </Card>
          <Card>
            <CardHead icon="history" title="Recently resolved" caption="Last 14 days"/>
            <div style={{padding: "4px 0"}}>
              {RESOLVED.map(r => (
                <div key={r.id} style={{padding: "5px 12px"}}>
                  <div style={{fontSize: 11.5, fontWeight: 500, lineHeight: 1.4}}>{r.title}</div>
                  <Mono size={10.5} color={C.muted}>{r.id} · resolved in {r.took} · {r.when}</Mono>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </FleetShell>
  );
}
