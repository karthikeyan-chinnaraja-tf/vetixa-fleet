// fleet-overview.jsx — Module 1: Fleet overview board.
import React from "react";
import {alpha} from "../../../shared/ui/index.js";
import {KpiStrip as KpiCards} from "../../../shared/ui/index.js";
import {C, FONT_SANS, FONT_MONO, FONT_SERIF, TONE, useT, FI, Pill, Code, Card, CardHead, ColHead, FleetGroup, Bar, Spark, Dot, OrgMark, Mono, Kbd, InspectorRow, btnLine, btnTerra, btnInk, FleetShell, navigate} from "../../../shared/ui/index.js";
import {useOverview} from "../application/useOverview.js";
import {needsAttention} from "../domain/overview.rules.js";

const GRID = "minmax(150px, 1fr) 100px 52px 54px 48px 66px 46px";

const GGAP = 8;

function FleetOverview() {
  const {ORGS} = useOverview();
  const [filter, setFilter] = React.useState("all");
  const attention = ORGS.filter(needsAttention);
  const rows = filter === "all" ? ORGS
    : filter === "attention" ? attention
    : filter === "provisioning" ? ORGS.filter(o => o.plan === "Provisioning")
    : ORGS.filter(o => o.tone === "ok" && !o.issue);

  return (
    <FleetShell
      active="overview"
      title="Fleet overview"
      caption="42 organizations · schema-per-org · ap-south-1"
      updated="Updated 2 min ago"
      actions={<React.Fragment>
        <button style={btnLine}><FI name="download" size={13} color={C.inkSoft}/>Export</button>
        <button style={btnInk}><FI name="refresh" size={13} color={C.card}/>Refresh</button>
      </React.Fragment>}
    >
      <KpiStrip/>
      <div className="fl-cols">
        <div className="fl-main">
          <Attention rows={attention}/>
          <Board rows={rows} filter={filter} setFilter={setFilter} attention={attention.length}/>
        </div>
        <div className="fl-rail">
          <ServiceHealth/>
          <Rollout/>
          <DataQuality/>
          <Activity/>
        </div>
      </div>
    </FleetShell>
  );
}

function KpiStrip() {
  const {KPIS} = useOverview();
  return <KpiCards items={KPIS}/>;
}

function Attention({rows}) {
  return (
    <Card>
      <CardHead icon="siren" title="Needs attention" caption={`${rows.length} organizations are not in a clean state`}
        right={<a href="#sync" style={{...btnLine, padding: "5px 12px", fontSize: 11.5, textDecoration: "none"}}>Devices & sync<FI name="arrowUR" size={12} color={C.inkSoft}/></a>}/>
      <div>
        {rows.map((o, i) => (
          <div key={o.code} style={{
            display: "flex", alignItems: "center", gap: 12, padding: "7px 14px 7px 11px", flexWrap: "wrap",
            borderBottom: i === rows.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
            borderLeft: `3px solid ${TONE[o.tone].fg}`,
            background: o.tone === "crit" ? alpha(C.red, "08") : o.tone === "warn" ? alpha(C.terraSoft, "14") : "transparent",
          }}>
            <OrgMark code={o.code} color={o.color} size={26} radius={7}/>
            <div style={{minWidth: 0, flex: "1 1 190px"}}>
              <div style={{display: "flex", alignItems: "center", gap: 8, minWidth: 0}}>
                <span className="fl-nw" style={{fontSize: 12.5, fontWeight: 600, minWidth: 0}}>{o.name}</span>
                <Code>{o.schema}</Code>
              </div>
              <div style={{fontSize: 11.5, color: C.inkSoft, marginTop: 2, lineHeight: 1.4}}>{o.issue}</div>
            </div>
            <div style={{display: "flex", alignItems: "center", gap: 9, flexShrink: 0, marginLeft: "auto"}}>
              <Pill tone={o.tone} pulse={o.tone === "crit"}>{o.tone === "crit" ? "Critical" : o.tone === "warn" ? "Degraded" : "Pending"}</Pill>
              <button className="fl-nw" style={{...btnLine, padding: "5px 11px", fontSize: 11.5}}>Investigate</button>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function Board({rows, filter, setFilter, attention}) {
  const {ORGS} = useOverview();
  const T = useT();
  const chips = [
    {id: "all", label: "All", n: ORGS.length},
    {id: "attention", label: "Needs attention", n: attention, accent: true},
    {id: "healthy", label: "Healthy", n: ORGS.filter(o => o.tone === "ok" && !o.issue).length},
    {id: "provisioning", label: "Provisioning", n: ORGS.filter(o => o.plan === "Provisioning").length},
  ];
  return (
    <Card>
      <div style={{padding: "7px 12px", background: C.cardAlt, borderBottom: `1px solid ${C.line}`, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap"}}>
        {chips.map(c => {
          const on = filter === c.id;
          return <button key={c.id} onClick={() => setFilter(c.id)} style={{
            display: "inline-flex", alignItems: "center", gap: 7, padding: "5px 12px", borderRadius: 999,
            background: on ? C.ink : "transparent", color: on ? C.card : C.inkSoft,
            border: on ? "0" : `1px solid ${C.line}`, fontSize: 11.5, fontWeight: 500,
            cursor: "pointer", fontFamily: FONT_SANS, whiteSpace: "nowrap", flexShrink: 0,
          }}>{c.label}
            <span style={{fontFamily: FONT_MONO, fontSize: 10, fontWeight: 700, color: on ? C.card : (c.accent ? C.rust : C.muted)}}>{c.n}</span>
          </button>;
        })}
        <div style={{marginLeft: "auto", display: "flex", alignItems: "center", gap: 8, padding: "5px 11px", background: C.card, border: `1px solid ${C.line}`, borderRadius: 999, minWidth: 0, flexShrink: 1}}>
          <FI name="search" size={12} color={C.muted}/>
          <span className="fl-nw" style={{fontSize: 11.5, color: C.mutedSoft, minWidth: 0}}>Filter organizations…</span>
        </div>
      </div>

      <ColHead grid={GRID} gap={GGAP} cols={[
        {label: "Organization"}, {label: "Plan · clinics"}, {label: "Ver"},
        {label: "p95", right: true}, {label: "Unsynced", right: true}, {label: "Storage"}, {label: "Health", right: true},
      ]}/>

      {rows.map((o, i) => (
        <div key={o.code} style={{
          display: "grid", gridTemplateColumns: GRID, gap: GGAP, alignItems: "center",
          padding: `${T.rowPadY}px 14px`, borderBottom: i === rows.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
          background: o.tone === "crit" ? alpha(C.red, "06") : "transparent",
        }}>
          <div style={{display: "flex", alignItems: "center", gap: 10, minWidth: 0}}>
            <OrgMark code={o.code} color={o.color} size={28}/>
            <div style={{minWidth: 0}}>
              <div className="fl-nw" style={{fontSize: 12, fontWeight: 600}}>{o.name}</div>
              <Mono size={10.5} color={C.muted}>{o.schema}</Mono>
            </div>
          </div>

          <div style={{minWidth: 0}}>
            <div className="fl-nw" style={{fontSize: 12, fontWeight: 500, color: o.plan === "Provisioning" ? C.terraInk : C.inkSoft}}>{o.plan}</div>
            <div className="fl-nw" style={{fontSize: 10.5, color: C.muted}}>{o.clinics} {o.clinics === 1 ? "clinic" : "clinics"} · {o.seats} {o.seats === 1 ? "seat" : "seats"}</div>
          </div>

          <div>{o.version === "—"
            ? <Mono size={11} color={C.mutedSoft}>—</Mono>
            : <Code tone={o.version === "5.2.1" ? undefined : "warn"}>{o.version}</Code>}</div>

          <div className="fl-nw" style={{textAlign: "right", minWidth: 0}}>
            {o.p95 == null
              ? <Mono size={11} color={C.mutedSoft}>—</Mono>
              : <Mono size={12} color={o.tone === "crit" ? C.redInk : C.ink} weight={600}>{o.p95.toLocaleString()}</Mono>}
          </div>

          <div style={{textAlign: "right"}}>
            <Mono size={12} color={o.backlog > 500 ? C.redInk : o.backlog > 20 ? C.rust : C.inkSoft} weight={o.backlog > 20 ? 600 : 500}>
              {o.backlog.toLocaleString()}
            </Mono>
          </div>

          <div style={{minWidth: 0}}>
            <div className="fl-nw" style={{display: "flex", alignItems: "baseline", gap: 4, marginBottom: 4}}>
              <Mono size={11} color={C.inkSoft}>{o.storage}</Mono>
              <span style={{fontSize: 10, color: C.mutedSoft, fontFamily: FONT_MONO}}>/{o.quota}G</span>
            </div>
            <Bar pct={(o.storage / o.quota) * 100} tone={o.storage / o.quota > 0.9 ? "crit" : o.storage / o.quota > 0.75 ? "warn" : "ok"}/>
          </div>

          <div style={{display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 7}}>
            {o.offline > 0 && <span title={`${o.offline} devices not synced > 24h`} style={{display: "inline-flex"}}><FI name="wifiOff" size={12} color={C.rust}/></span>}
            <Dot tone={o.tone} pulse={o.tone === "crit"}/>
          </div>
        </div>
      ))}

      <div style={{
        padding: "6px 14px", background: C.cardAlt, borderTop: `1px solid ${C.line}`,
        display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, flexWrap: "wrap",
      }}>
        <span style={{fontSize: 11, color: C.muted}}>Showing {rows.length} of 42 organizations</span>
        <span style={{fontSize: 11, color: C.muted}}>Each org is an isolated schema · <Mono size={10.5}>org_*</Mono></span>
      </div>
    </Card>
  );
}

function ServiceHealth() {
  const {SERVICES} = useOverview();
  return (
    <Card>
      <CardHead icon="pulse" title="Service health" caption="Infra mirrored · product owned"
        right={<Mono size={10} color={C.muted}>1 min ago</Mono>}/>
      <div style={{padding: "4px 0"}}>
        {SERVICES.map(s => (
          <div key={s.name} style={{display: "flex", alignItems: "center", gap: 9, padding: "5px 12px"}}>
            <Dot tone={s.tone} size={7} pulse={s.pulse}/>
            <span style={{fontSize: 12, fontWeight: 500, color: C.ink, whiteSpace: "nowrap", flexShrink: 0}}>{s.name}</span>
            {s.src === "infra" && <FI name="external" size={10} color={C.mutedSoft}/>}
            <span className="fl-nw" title={s.meta} style={{flex: 1, minWidth: 0, textAlign: "right"}}><Mono size={10.5} color={s.tone === "ok" ? C.muted : TONE[s.tone].fg}>{s.meta}</Mono></span>
          </div>
        ))}
      </div>
    </Card>
  );
}

function Rollout() {
  const {ROLLOUT} = useOverview();
  const m = ROLLOUT.migration;
  return (
    <Card>
      <CardHead icon="rocket" title={`Rollout · v${ROLLOUT.version}`} caption={`Started ${ROLLOUT.started}`}
        right={<Pill tone="warn" dot={false}>In progress</Pill>}/>
      <div style={{padding: "8px 12px 9px", display: "flex", flexDirection: "column", gap: 10}}>
        {ROLLOUT.rings.map(r => (
          <div key={r.name} style={{display: "flex", alignItems: "center", gap: 10}}>
            <span style={{width: 66, fontSize: 11.5, color: C.inkSoft, fontWeight: 500}}>{r.name}</span>
            <div style={{flex: 1}}><Bar pct={(r.done / r.orgs) * 100} tone={r.tone} h={5}/></div>
            <Mono size={10.5} color={C.muted}>{r.done}/{r.orgs}</Mono>
          </div>
        ))}
        <div style={{marginTop: 4, padding: "6px 12px", background: C.bg, border: `1px solid ${C.line}`, borderRadius: 10}}>
          <div style={{display: "flex", alignItems: "center", gap: 7, marginBottom: 5}}>
            <FI name="database" size={12} color={C.terra}/>
            <Mono size={11} color={C.ink} weight={600}>{m.name}</Mono>
          </div>
          <div style={{fontSize: 11, color: C.muted}}>
            Applied to {m.applied} of {m.total} schemas · {m.pending} pending · <span style={{color: C.rust, fontWeight: 600}}>{m.failed} blocked</span>
          </div>
        </div>
      </div>
    </Card>
  );
}

function DataQuality() {
  const {DATAQ} = useOverview();
  return (
    <Card>
      <CardHead icon="shieldCheck" title="Data-quality checks" caption="Nightly · join-integrity sweep"/>
      <div style={{padding: "4px 0"}}>
        {DATAQ.map(d => (
          <div key={d.label} style={{display: "flex", alignItems: "center", gap: 10, padding: "5px 12px"}}>
            <span style={{flex: 1, fontSize: 11.5, color: C.inkSoft, lineHeight: 1.35}}>{d.label}</span>
            <Mono size={12} color={d.n ? C.rust : C.sageDark} weight={600}>{d.n}</Mono>
          </div>
        ))}
      </div>
    </Card>
  );
}

function Activity() {
  const {ACTIVITY} = useOverview();
  return (
    <Card>
      <CardHead icon="history" title="Recent ops activity" caption="Every write is audited"
        right={<a href="#audit" style={{...btnLine, padding: "4px 10px", fontSize: 11, textDecoration: "none"}}>All</a>}/>
      <div style={{padding: "6px 0"}}>
        {ACTIVITY.map((a, i) => (
          <div key={i} style={{display: "flex", gap: 9, padding: "5px 12px", alignItems: "flex-start"}}>
            <span style={{marginTop: 4}}><Dot tone={a.tone} size={6}/></span>
            <div style={{minWidth: 0, flex: 1}}>
              <div style={{fontSize: 11.5, lineHeight: 1.4}}>
                <span style={{fontWeight: 600, color: TONE[a.tone].fg}}>{a.action}</span>
                <span style={{color: C.inkSoft}}> {a.target}</span>
              </div>
              <div style={{display: "flex", gap: 7, marginTop: 2}}>
                <Mono size={10} color={C.mutedSoft}>{a.who}</Mono>
                <span style={{fontSize: 10, color: C.mutedSoft}}>· {a.when}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

export default FleetOverview;
