// ReleasesSample.jsx — sample mode only: the design's Releases and migrations page.
// Schema per org means every migration runs once per schema. This page is the runner's console:
// which schemas are at head, which are pending, held or failed, and which app versions are in the field.
import React from "react";
import {alpha} from "../../../shared/ui/index.js";
import {KpiStrip as KpiCards} from "../../../shared/ui/index.js";
import {C, FONT_SANS, FONT_MONO, FONT_SERIF, TONE, useT, FI, Pill, Code, Card, CardHead, ColHead, FleetGroup, Bar, Spark, Dot, OrgMark, Mono, Kbd, InspectorRow, btnLine, btnTerra, btnInk, navigate} from "../../../shared/ui/index.js";

// The page hands the sample payload down; every part reads it from here.
const SampleData = React.createContext(null);
const useReleases = () => React.useContext(SampleData);
import {REL_STATE} from "../domain/releases.rules.js";

const RLGRID = "minmax(150px,1.5fr) 60px 84px 74px 92px";

const HIGRID = "minmax(150px,1.5fr) 74px minmax(90px,1fr) 62px 96px";

function ReleasesBody() {
  const {ORGS, SCHEMA_STATE} = useReleases();
  const [filter, setFilter] = React.useState("all");
  const all = ORGS.map(o => ({...o, ...SCHEMA_STATE[o.code]}));
  const rows = filter === "all" ? all : all.filter(o => o.state === filter);
  return (
    <React.Fragment>
      <RelBlocked/>
      <RelKpis/>
      <div className="fl-cols">
        <div className="fl-main">
          <RelRun/>
          <RelSchemas rows={rows} all={all} filter={filter} setFilter={setFilter}/>
          <RelHistory/>
        </div>
        <div className="fl-rail">
          <RelApp/>
          <RelDrift/>
          <RelPolicy/>
        </div>
      </div>
    </React.Fragment>
  );
}

function RelBlocked() {
  return (
    <div style={{
      display: "flex", alignItems: "flex-start", gap: 14, background: alpha(C.red, "0a"),
      border: `1px solid ${C.line}`, borderLeft: `3px solid ${C.red}`, borderRadius: 12, padding: "9px 14px", flexWrap: "wrap",
    }}>
      <div style={{
        width: 32, height: 32, borderRadius: 9, flexShrink: 0, background: alpha(C.red, "1f"),
        display: "flex", alignItems: "center", justifyContent: "center",
      }}><FI name="alert" size={16} color={C.redInk}/></div>
      <div style={{flex: "1 1 320px", minWidth: 0}}>
        <div style={{display: "flex", alignItems: "center", gap: 9, flexWrap: "wrap"}}>
          <span style={{fontSize: 13, fontWeight: 600, color: C.redInk}}>0146_visit_owner_fk failed on org_harborview</span>
          <Code tone="crit">rolled back</Code>
          <Mono size={10.5} color={C.muted}>16 days ago · re-run 6 min ago</Mono>
        </div>
        <div style={{fontSize: 12, color: C.inkSoft, marginTop: 4, lineHeight: 1.5}}>
          3 visits point at a deleted owner, so the foreign key cannot be added. The schema stays at 0145 and every later migration is blocked for this org. Fix the 3 rows, then re-run.
        </div>
        <div style={{marginTop: 8, background: C.codeBg, borderRadius: 8, padding: "5px 11px"}}>
          <Mono size={10.5} color={C.codeWarn}>ERROR 23503: insert or update on table "visits" violates foreign key constraint "visits_owner_fk"</Mono>
        </div>
      </div>
      <div style={{display: "flex", gap: 8, flexShrink: 0, flexWrap: "wrap"}}>
        <a href="#org-harborview" style={{...btnLine, textDecoration: "none"}}>Open org</a>
        <button style={{...btnInk, background: C.red}}>Re-run 0146</button>
      </div>
    </div>
  );
}

function RelKpis() {
  const {REL_KPIS} = useReleases();
  return <KpiCards items={REL_KPIS}/>;
}

function RelRun() {
  const {MIGRATIONS, ROLLOUT} = useReleases();
  const m = MIGRATIONS[0];
  return (
    <Card>
      <CardHead icon="rocket" title={`Current run · ${m.id}`} caption={`Started ${m.started} · canary first, then ring by ring`}
        right={<div style={{display: "flex", alignItems: "center", gap: 7}}>
          <Code>{m.phase}</Code>
          <Pill tone="ok">Backward compatible</Pill>
        </div>}/>
      <div style={{padding: "9px 14px 10px", display: "flex", flexDirection: "column", gap: 11}}>
        {ROLLOUT.rings.map(r => (
          <div key={r.name} style={{display: "flex", alignItems: "center", gap: 12}}>
            <span style={{width: 76, fontSize: 12, color: C.inkSoft, fontWeight: 500, flexShrink: 0}}>{r.name}</span>
            <div style={{flex: 1}}><Bar pct={(r.done / r.orgs) * 100} tone={r.tone} h={6}/></div>
            <span style={{width: 44, textAlign: "right", flexShrink: 0}}><Mono size={11} color={C.muted}>{r.done}/{r.orgs}</Mono></span>
            <span style={{width: 78, display: "flex", justifyContent: "flex-end", flexShrink: 0}}>
              <Pill tone={r.done === r.orgs ? "ok" : r.done ? "warn" : "idle"} dot={false}>{r.done === r.orgs ? "Done" : r.done ? "Running" : "Waiting"}</Pill>
            </span>
          </div>
        ))}
        <div style={{display: "flex", gap: 18, flexWrap: "wrap", marginTop: 4, paddingTop: 12, borderTop: `1px solid ${C.lineSoft}`}}>
          {[["Applied", m.applied, C.sageDark], ["Pending", m.pending, C.rust], ["Blocked", m.blocked, C.redInk], ["Median per schema", "41s", C.ink]].map(([k, v, col]) => (
            <div key={k}>
              <div style={{fontSize: 9.5, fontWeight: 700, letterSpacing: 0.7, textTransform: "uppercase", color: C.mutedSoft}}>{k}</div>
              <div style={{marginTop: 3}}><Mono size={15} color={col} weight={700}>{v}</Mono></div>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}

function RelSchemas({rows, all, filter, setFilter}) {
  const T = useT();
  const chips = [
    {id: "all", label: "All"}, {id: "head", label: "At head"}, {id: "pending", label: "Pending"},
    {id: "held", label: "Held", accent: true}, {id: "failed", label: "Failed", accent: true},
  ];
  const n = id => id === "all" ? all.length : all.filter(o => o.state === id).length;
  return (
    <Card>
      <CardHead icon="database" title="Schema versions" caption="Read from the tenant catalog · platform.orgs.schema_version"
        right={<Mono size={10.5} color={C.muted}>12 of 40 shown</Mono>}/>
      <div style={{padding: "7px 12px", borderBottom: `1px solid ${C.line}`, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap"}}>
        {chips.map(c => {
          const on = filter === c.id;
          return <button key={c.id} onClick={() => setFilter(c.id)} style={{
            display: "inline-flex", alignItems: "center", gap: 7, padding: "5px 12px", borderRadius: 999,
            background: on ? C.ink : "transparent", color: on ? C.card : C.inkSoft,
            border: on ? "0" : `1px solid ${C.line}`, fontSize: 11.5, fontWeight: 500,
            cursor: "pointer", fontFamily: FONT_SANS, whiteSpace: "nowrap", flexShrink: 0,
          }}>{c.label}
            <span style={{fontFamily: FONT_MONO, fontSize: 10, fontWeight: 700, color: on ? C.card : (c.accent && n(c.id) ? C.rust : C.muted)}}>{n(c.id)}</span>
          </button>;
        })}
      </div>
      <ColHead grid={RLGRID} gap={10} cols={[
        {label: "Organization · schema"}, {label: "Version"}, {label: "Ring"}, {label: "Took", right: true}, {label: "State", right: true},
      ]}/>
      {rows.map((o, i) => {
        const st = REL_STATE[o.state];
        return (
          <div key={o.code} style={{
            borderBottom: i === rows.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
            borderLeft: `3px solid ${o.state === "failed" ? C.red : "transparent"}`,
            background: o.state === "failed" ? alpha(C.red, "06") : "transparent",
          }}>
            <div style={{display: "grid", gridTemplateColumns: RLGRID, gap: 10, alignItems: "center", padding: `${T.rowPadY}px 14px ${o.note ? 3 : T.rowPadY}px 11px`}}>
              <div style={{display: "flex", alignItems: "center", gap: 10, minWidth: 0}}>
                <OrgMark code={o.code} color={o.color} size={26} radius={7}/>
                <div style={{minWidth: 0}}>
                  <div className="fl-nw" style={{fontSize: 12, fontWeight: 600}}>{o.name}</div>
                  <span className="fl-nw" style={{display: "block", minWidth: 0}}><Mono size={10} color={C.mutedSoft}>{o.schema}</Mono></span>
                </div>
              </div>
              <div><Code tone={o.ver === "0148" ? undefined : o.state === "failed" ? "crit" : "warn"}>{o.ver}</Code></div>
              <div className="fl-nw" style={{fontSize: 11.5, color: C.inkSoft, minWidth: 0}}>{o.ring}</div>
              <div style={{textAlign: "right"}}><Mono size={11} color={C.muted}>{o.took}</Mono></div>
              <div style={{display: "flex", justifyContent: "flex-end"}}><Pill tone={st.tone} pulse={o.state === "failed"}>{st.label}</Pill></div>
            </div>
            {o.note && (
              <div style={{display: "flex", alignItems: "center", gap: 10, padding: `0 14px ${T.rowPadY - 2}px 43px`, flexWrap: "wrap"}}>
                <span style={{flex: 1, minWidth: 160, fontSize: 11, color: o.state === "failed" ? C.rust : C.muted, lineHeight: 1.4}}>{o.note}</span>
                {o.state === "failed" && <button style={{...btnLine, padding: "4px 10px", fontSize: 11}}>Re-run</button>}
                {o.state === "held" && <button style={{...btnLine, padding: "4px 10px", fontSize: 11}}>Release hold</button>}
                {o.state === "pending" && <button style={{...btnLine, padding: "4px 10px", fontSize: 11}}>Run now</button>}
              </div>
            )}
          </div>
        );
      })}
    </Card>
  );
}

function RelHistory() {
  const {MIGRATIONS} = useReleases();
  return (
    <Card>
      <CardHead icon="history" title="Migration history" caption="Newest first · each one is expand or contract, never both"/>
      <ColHead grid={HIGRID} gap={10} cols={[
        {label: "Migration"}, {label: "Phase"}, {label: "Applied"}, {label: "Blocked", right: true}, {label: "State", right: true},
      ]}/>
      {MIGRATIONS.map((m, i) => (
        <div key={m.id} style={{
          display: "grid", gridTemplateColumns: HIGRID, gap: 10, alignItems: "center", padding: "7px 14px",
          borderBottom: i === MIGRATIONS.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
        }}>
          <div style={{minWidth: 0}}>
            <span className="fl-nw" style={{display: "block", minWidth: 0}}><Mono size={11.5} color={C.ink} weight={600}>{m.id}</Mono></span>
            <div style={{fontSize: 10, color: C.mutedSoft, marginTop: 2}}>{m.started}</div>
          </div>
          <div><Code>{m.phase}</Code></div>
          <div style={{minWidth: 0}}>
            <div style={{marginBottom: 4}}><Mono size={10.5} color={C.muted}>{m.applied}/{m.total}</Mono></div>
            <Bar pct={(m.applied / m.total) * 100} tone={m.applied === m.total ? "ok" : "warn"}/>
          </div>
          <div style={{textAlign: "right"}}><Mono size={11.5} color={m.blocked ? C.redInk : C.mutedSoft} weight={m.blocked ? 700 : 500}>{m.blocked}</Mono></div>
          <div style={{display: "flex", justifyContent: "flex-end"}}><Pill tone={m.tone} dot={false}>{m.state}</Pill></div>
        </div>
      ))}
    </Card>
  );
}

function RelApp() {
  const {APP_RELEASE} = useReleases();
  const total = APP_RELEASE.versions.reduce((a, v) => a + v.devices, 0);
  return (
    <Card>
      <CardHead icon="monitor" title="Clinic app versions" caption={`${total} devices · from heartbeats`}
        right={<button style={{...btnLine, padding: "4px 10px", fontSize: 11}}>Edit</button>}/>
      <div style={{padding: "5px 0 0"}}>
        {[["Latest", APP_RELEASE.latest], ["Minimum supported", APP_RELEASE.minSupported], ["Channel", APP_RELEASE.channel]].map(([k, v]) => (
          <div key={k} style={{display: "flex", alignItems: "center", gap: 10, padding: "5px 12px"}}>
            <span style={{flex: 1, fontSize: 11.5, color: C.muted}}>{k}</span>
            <Mono size={11.5} color={C.ink} weight={600}>{v}</Mono>
          </div>
        ))}
      </div>
      <div style={{padding: "5px 12px 8px", display: "flex", flexDirection: "column", gap: 10}}>
        {APP_RELEASE.versions.map(v => (
          <div key={v.v}>
            <div style={{display: "flex", alignItems: "baseline", gap: 6, marginBottom: 4}}>
              <span style={{flex: 1}}><Mono size={11} color={C.inkSoft} weight={600}>{v.v}</Mono></span>
              <Mono size={11} color={TONE[v.tone].fg} weight={600}>{v.devices}</Mono>
            </div>
            <Bar pct={(v.devices / total) * 100} tone={v.tone}/>
          </div>
        ))}
      </div>
      <div style={{margin: "0 12px 9px", padding: "6px 11px", background: C.bg, border: `1px solid ${C.line}`, borderRadius: 10, fontSize: 10.5, color: C.muted, lineHeight: 1.5}}>
        Devices under the minimum are asked to update before they can sync. Raising it is the last step of a contract migration.
      </div>
    </Card>
  );
}

function RelDrift() {
  return (
    <Card>
      <CardHead icon="shieldCheck" title="Schema drift check" caption="Nightly · every org schema compared with head"
        right={<Pill tone="ok">Clean</Pill>}/>
      <div style={{padding: "5px 0 8px"}}>
        {[["Schemas compared", "40"], ["Drifted", "0"], ["Last run", "03:10 IST"]].map(([k, v]) => (
          <div key={k} style={{display: "flex", alignItems: "center", gap: 10, padding: "5px 12px"}}>
            <span style={{flex: 1, fontSize: 11.5, color: C.muted}}>{k}</span>
            <Mono size={11.5} color={C.ink} weight={600}>{v}</Mono>
          </div>
        ))}
        <div style={{padding: "4px 12px 0"}}>
          <button style={{...btnLine, padding: "5px 11px", fontSize: 11.5}}>Run now</button>
        </div>
      </div>
    </Card>
  );
}

function RelPolicy() {
  const rules = [
    "Canary orgs first. A ring starts only when the one before it is fully applied.",
    "One schema per transaction. A failure rolls back that org and nothing else.",
    "The first failure pauses the ring.",
    "Expand, ship the app, then contract. The app must work on head and on head minus one.",
    "The runner connects straight to the instance, not through RDS Proxy.",
    "Shared platform and ref schemas migrate once, before any org schema.",
  ];
  return (
    <Card>
      <CardHead icon="list" title="Run policy" caption="Enforced by the runner"/>
      <div style={{padding: "5px 0 6px"}}>
        {rules.map(r => (
          <div key={r} style={{display: "flex", alignItems: "flex-start", gap: 9, padding: "6px 12px"}}>
            <span style={{
              width: 15, height: 15, borderRadius: 99, flexShrink: 0, marginTop: 1, background: C.sageDark,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}><FI name="check" size={9} color={C.onAccent} stroke={3}/></span>
            <span style={{fontSize: 11.5, color: C.inkSoft, lineHeight: 1.45}}>{r}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function ReleasesSample({data}) {
  return <SampleData.Provider value={data}><ReleasesBody/></SampleData.Provider>;
}

// The design's header buttons. They do nothing in sample mode.
export const sampleActions = (
  <React.Fragment>
    <button style={btnLine}><FI name="pause" size={13} color={C.inkSoft}/>Pause run</button>
    <button style={btnInk}><FI name="play" size={13} color={C.card}/>Run next ring</button>
  </React.Fragment>
);
