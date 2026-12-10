// FlagsPage.jsx — Feature flags: defaults, ring rollouts and per-org overrides.
import React from "react";
import {alpha} from "../../../shared/ui/index.js";
import {C, FONT_SANS, FONT_MONO, TONE, useT, FI, Pill, Code, Card, CardHead, ColHead, Bar, Spark, Dot, OrgMark, Mono, btnLine, btnTerra, btnInk, FleetShell, navigate, KpiStrip, FilterChips, SearchBox, RuleList, KvRows, NoteBox, CardFoot, Avatar, Toggle, Meter, CellMeter, Banner, Field, Eyebrow, btnSm, btnXs, btnSmDanger, RED} from "../../../shared/ui/index.js";
import {useFlags} from "../application/useFlags.js";

const FG_GRID = "minmax(170px,1.7fr) 56px minmax(96px,1fr) 62px 84px 96px";

export default function FlagsPage() {
  const {flags, sets, kpis, detail} = useFlags();
  const [filter, setFilter] = React.useState("all");
  const [selected, setSelected] = React.useState(detail.key);
  const rows = sets[filter];
  const current = flags.find(f => f.key === selected) || flags[0];
  return (
    <FleetShell
      active="flags"
      title="Feature flags"
      caption="A default, an optional ring rollout, and overrides per org"
      updated="Updated 2 min ago"
      actions={<button style={btnTerra}><FI name="plus" size={13} color={C.onAccent}/>New flag</button>}
    >
      <KpiStrip items={kpis} min={190}/>
      <div className="fl-cols">
        <div className="fl-main">
          <Card>
            <CardHead icon="flag" title="Flags" caption="Select a flag to see its rings and overrides"/>
            <FilterChips value={filter} onChange={setFilter} chips={[
              {id: "all", label: "All", n: sets.all.length},
              {id: "rolling", label: "Rolling out", n: sets.rolling.length},
              {id: "overrides", label: "Has overrides", n: sets.overrides.length},
              {id: "stale", label: "Stale", n: sets.stale.length, accent: true},
            ]}>
              <SearchBox placeholder="Flag key…"/>
            </FilterChips>
            <ColHead grid={FG_GRID} gap={10} cols={[
              {label: "Flag"}, {label: "Default"}, {label: "On for"}, {label: "Overrides", right: true}, {label: "Owner"}, {label: "State", right: true},
            ]}/>
            {rows.map((f, i) => {
              const on = f.key === current.key;
              return (
                <button key={f.key} onClick={() => setSelected(f.key)} aria-pressed={on} style={{
                  display: "grid", gridTemplateColumns: FG_GRID, gap: 10, alignItems: "center", width: "100%", textAlign: "left",
                  padding: "7px 14px 7px 11px", cursor: "pointer", fontFamily: FONT_SANS, border: 0,
                  borderBottom: i === rows.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
                  borderLeft: `3px solid ${on ? C.terra : "transparent"}`, background: on ? alpha(C.terraSoft, "18") : "transparent",
                }}>
                  <span style={{minWidth: 0}}>
                    <span className="fl-nw" style={{display: "block"}}><Mono size={11.5} color={C.ink} weight={600}>{f.key}</Mono></span>
                    <span className="fl-nw" style={{display: "block", fontSize: 10.5, color: C.muted, marginTop: 2}}>{f.desc}</span>
                  </span>
                  <span><Code>{f.def}</Code></span>
                  <span style={{minWidth: 0}}>
                    <span style={{display: "block", marginBottom: 4}}><Mono size={10.5} color={C.muted}>{f.on}/{f.of} orgs</Mono></span>
                    <Bar pct={f.pct} tone={f.status.tone === "warn" ? "warn" : "ok"}/>
                  </span>
                  <span style={{textAlign: "right"}}><Mono size={11.5} color={f.overrides ? C.rust : C.muted} weight={600}>{f.overrides}</Mono></span>
                  <span className="fl-nw"><Mono size={10.5} color={C.muted}>{f.owner}</Mono></span>
                  <span style={{display: "flex", justifyContent: "flex-end"}}><Pill tone={f.status.tone} dot={false}>{f.status.label}</Pill></span>
                </button>
              );
            })}
          </Card>
        </div>

        <div className="fl-rail">
          <Card>
            <CardHead icon="flag" title={current.key} caption={`${current.desc} · created ${current.age} ago`}
              right={<Pill tone={current.status.tone} dot={false}>{current.status.label}</Pill>}/>
            {current.key === detail.key ? (
              <React.Fragment>
                <div style={{padding: "8px 12px 4px"}}><Eyebrow>Rollout by ring</Eyebrow></div>
                {detail.rings.map(r => (
                  <div key={r.name} style={{display: "flex", alignItems: "center", gap: 10, padding: "5px 12px"}}>
                    <span style={{flex: 1, fontSize: 11.5, color: C.inkSoft}}>{r.name}</span>
                    <Mono size={10.5} color={C.muted}>{r.orgs} orgs</Mono>
                    <Toggle on={r.on} label={`${r.name} ring`}/>
                  </div>
                ))}
                <div style={{padding: "8px 12px 4px"}}><Eyebrow>Overrides</Eyebrow></div>
                {detail.overrides.map(o => (
                  <div key={o.org} style={{padding: "5px 12px"}}>
                    <div style={{display: "flex", alignItems: "center", gap: 8}}>
                      <span className="fl-nw" style={{flex: 1, fontSize: 11.5, fontWeight: 600, minWidth: 0}}>{o.org}</span>
                      <Code tone={o.value === "on" ? "ok" : "warn"}>{o.value}</Code>
                    </div>
                    <div style={{fontSize: 10.5, color: C.muted, marginTop: 2, lineHeight: 1.4}}>{o.why} · {o.by} · {o.when}</div>
                  </div>
                ))}
                <div style={{padding: "5px 12px 9px", display: "flex", gap: 7, flexWrap: "wrap"}}>
                  <button style={btnSm}>Add override</button>
                  <button style={btnSm}>Turn on next ring</button>
                </div>
              </React.Fragment>
            ) : (
              <KvRows rows={[["Default", current.def], ["On for", `${current.on} of ${current.of} orgs`], ["Overrides", String(current.overrides)], ["Owner", current.owner], ["Kind", current.kind]]}/>
            )}
          </Card>
          <Card>
            <CardHead icon="list" title="How a flag reaches a device" caption="Resolved on the server, per org"/>
            <RuleList rules={[
              "Order: org override, then ring, then default.",
              "The result travels in the session config at the next sync.",
              "An offline device keeps its last values.",
              "Changing a default needs the Engineer role. Every change is audited.",
            ]}/>
          </Card>
        </div>
      </div>
    </FleetShell>
  );
}
