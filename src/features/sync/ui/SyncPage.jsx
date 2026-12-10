// fleet-sync.jsx — Module 5: Sync & job queues.
// Two different things live here and are kept apart on purpose:
//   1. Device sync — each clinic app's local outbox, known only through its heartbeat.
//   2. Server pipeline — outbox_events, then EventBridge, then SQS queues and workers.
import React from "react";
import {alpha} from "../../../shared/ui/index.js";
import {KpiStrip as KpiCards} from "../../../shared/ui/index.js";
import {C, FONT_SANS, FONT_MONO, FONT_SERIF, TONE, useT, FI, Pill, Code, Card, CardHead, ColHead, FleetGroup, Bar, Spark, Dot, OrgMark, Mono, Kbd, InspectorRow, btnLine, btnTerra, btnInk, FleetShell, navigate} from "../../../shared/ui/index.js";
import {useSync} from "../application/useSync.js";
import {deviceFilters} from "../domain/sync.rules.js";

const SYGRID = "minmax(128px,1.3fr) minmax(140px,1.5fr) 52px minmax(84px,0.9fr) 58px 50px 104px";

const PLGRID = "minmax(130px,1.2fr) 88px 52px 60px 46px minmax(120px,1.7fr)";

function SyncPage() {
  const {DEVICES} = useSync();
  const [filter, setFilter] = React.useState("attention");
  const sets = deviceFilters(DEVICES);
  return (
    <FleetShell
      active="sync"
      title="Sync & job queues"
      caption="Device sync from app heartbeats · server queues mirrored from AWS"
      updated="Updated 1 min ago"
      actions={<React.Fragment>
        <button style={btnLine}><FI name="download" size={13} color={C.inkSoft}/>Export</button>
        <button style={btnInk}><FI name="refresh" size={13} color={C.card}/>Refresh</button>
      </React.Fragment>}
    >
      <SyncKpis/>
      <div className="fl-cols">
        <div className="fl-main">
          <SyncDevices rows={sets[filter]} sets={sets} filter={filter} setFilter={setFilter}/>
          <SyncPipeline/>
        </div>
        <div className="fl-rail">
          <SyncErrors/>
          <SyncChannels/>
          <SyncActions/>
          <SyncHeartbeat/>
        </div>
      </div>
    </FleetShell>
  );
}

function SyncKpis() {
  const {SYNC_KPIS} = useSync();
  return <KpiCards items={SYNC_KPIS}/>;
}

function SyncDevices({rows, sets, filter, setFilter}) {
  const {APP_RELEASE} = useSync();
  const T = useT();
  const chips = [
    {id: "attention", label: "Needs attention", accent: true},
    {id: "failing", label: "Rejected pushes", accent: true},
    {id: "stale", label: "Stale > 24h"},
    {id: "outdated", label: "Outdated app"},
    {id: "all", label: "All"},
  ];
  return (
    <Card>
      <CardHead icon="monitor" title="Device sync" caption="One row per clinic device · counts come from the device's own outbox"
        right={<Mono size={10.5} color={C.muted}>431 registered</Mono>}/>
      <div style={{padding: "7px 12px", borderBottom: `1px solid ${C.line}`, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap"}}>
        {chips.map(c => {
          const on = filter === c.id;
          return <button key={c.id} onClick={() => setFilter(c.id)} style={{
            display: "inline-flex", alignItems: "center", gap: 7, padding: "5px 12px", borderRadius: 999,
            background: on ? C.ink : "transparent", color: on ? C.card : C.inkSoft,
            border: on ? "0" : `1px solid ${C.line}`, fontSize: 11.5, fontWeight: 500,
            cursor: "pointer", fontFamily: FONT_SANS, whiteSpace: "nowrap", flexShrink: 0,
          }}>{c.label}
            <span style={{fontFamily: FONT_MONO, fontSize: 10, fontWeight: 700, color: on ? C.card : (c.accent ? C.rust : C.muted)}}>{sets[c.id].length}</span>
          </button>;
        })}
        <div style={{marginLeft: "auto", display: "flex", alignItems: "center", gap: 8, padding: "5px 11px", background: C.card, border: `1px solid ${C.line}`, borderRadius: 999, minWidth: 0, flexShrink: 1}}>
          <FI name="search" size={12} color={C.muted}/>
          <span className="fl-nw" style={{fontSize: 11.5, color: C.mutedSoft, minWidth: 0}}>Org, clinic or device id…</span>
        </div>
      </div>

      <ColHead grid={SYGRID} gap={10} cols={[
        {label: "Device"}, {label: "Organization · clinic"}, {label: "App"}, {label: "Last sync"},
        {label: "Pending", right: true}, {label: "Failed", right: true}, {label: "State", right: true},
      ]}/>

      {rows.map((d, i) => (
        <div key={d.id} style={{
          borderBottom: i === rows.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
          borderLeft: `3px solid ${d.tone === "ok" ? "transparent" : TONE[d.tone].fg}`,
          background: d.tone === "crit" ? alpha(C.red, "06") : "transparent",
        }}>
          <div style={{display: "grid", gridTemplateColumns: SYGRID, gap: 10, alignItems: "center", padding: `${T.rowPadY}px 14px ${d.reason ? 4 : T.rowPadY}px 11px`}}>
            <div style={{minWidth: 0}}>
              <div className="fl-nw" style={{fontSize: 12, fontWeight: 600}}>{d.name}</div>
              <span className="fl-nw" style={{display: "block", minWidth: 0}}><Mono size={10} color={C.mutedSoft}>{d.id} · {d.os}</Mono></span>
            </div>
            <div style={{display: "flex", alignItems: "center", gap: 9, minWidth: 0}}>
              <OrgMark code={d.code} color={d.color} size={24} radius={6}/>
              <div style={{minWidth: 0}}>
                <div className="fl-nw" style={{fontSize: 11.5, fontWeight: 600}}>{d.org}</div>
                <div className="fl-nw" style={{fontSize: 10.5, color: C.muted}}>{d.clinic}</div>
              </div>
            </div>
            <div><Code tone={d.app === APP_RELEASE.latest ? undefined : d.state === "Outdated app" ? "crit" : "warn"}>{d.app}</Code></div>
            <div className="fl-nw" style={{minWidth: 0}}><Mono size={11} color={d.tone === "ok" ? C.muted : TONE[d.tone].fg}>{d.lastSync}</Mono></div>
            <div style={{textAlign: "right"}}><Mono size={12} color={d.pending > 200 ? C.redInk : d.pending ? C.rust : C.muted} weight={600}>{d.pending}</Mono></div>
            <div style={{textAlign: "right"}}><Mono size={11.5} color={d.failed ? C.rust : C.mutedSoft}>{d.failed}</Mono></div>
            <div style={{display: "flex", justifyContent: "flex-end"}}><Pill tone={d.tone} pulse={d.tone === "crit"}>{d.state}</Pill></div>
          </div>
          {d.reason && (
            <div style={{display: "flex", alignItems: "center", gap: 10, padding: `0 14px ${T.rowPadY - 2}px 11px`, flexWrap: "wrap"}}>
              <Code tone={d.tone}>{d.reason}</Code>
              <div style={{marginLeft: "auto", display: "flex", gap: 7}}>
                <button style={{...btnLine, padding: "4px 10px", fontSize: 11}}>Request sync</button>
                <a href="#org-harborview" style={{...btnLine, padding: "4px 10px", fontSize: 11, textDecoration: "none"}}>Open org</a>
              </div>
            </div>
          )}
        </div>
      ))}

      <div style={{padding: "6px 14px", background: C.cardAlt, borderTop: `1px solid ${C.line}`, display: "flex", justifyContent: "space-between", gap: 14, flexWrap: "wrap"}}>
        <span style={{fontSize: 11, color: C.muted}}>Showing {rows.length} devices</span>
        <span style={{fontSize: 11, color: C.muted}}>A device is stale when no heartbeat has arrived for 24 hours</span>
      </div>
    </Card>
  );
}

function SyncPipeline() {
  const {PIPELINE} = useSync();
  return (
    <Card>
      <CardHead icon="server" title="Server pipeline" caption="Business write + outbox row, then EventBridge, then queues and workers"
        right={<button style={{...btnLine, padding: "5px 11px", fontSize: 11.5}}>Open in CloudWatch<FI name="external" size={11} color={C.inkSoft}/></button>}/>
      <ColHead grid={PLGRID} gap={10} cols={[
        {label: "Stage"}, {label: "Kind"}, {label: "Depth", right: true}, {label: "Oldest"}, {label: "Dead", right: true}, {label: "Note"},
      ]}/>
      {PIPELINE.map((q, i) => (
        <div key={q.name} style={{
          display: "grid", gridTemplateColumns: PLGRID, gap: 10, alignItems: "center", padding: "7px 14px",
          borderBottom: i === PIPELINE.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
        }}>
          <div style={{display: "flex", alignItems: "center", gap: 8, minWidth: 0}}>
            <Dot tone={q.tone} size={6}/>
            <span className="fl-nw" style={{minWidth: 0}}><Mono size={11.5} color={C.ink} weight={600}>{q.name}</Mono></span>
          </div>
          <div><Code>{q.kind}</Code></div>
          <div style={{textAlign: "right"}}><Mono size={12} color={q.depth > 20 ? C.rust : C.inkSoft} weight={600}>{q.depth}</Mono></div>
          <div><Mono size={11} color={C.muted}>{q.oldest}</Mono></div>
          <div style={{textAlign: "right"}}><Mono size={11.5} color={q.dead ? C.redInk : C.mutedSoft} weight={q.dead ? 700 : 500}>{q.dead}</Mono></div>
          <div className="fl-nw" style={{fontSize: 11, color: q.tone === "ok" ? C.muted : C.rust, minWidth: 0}}>{q.note}</div>
        </div>
      ))}
      <div style={{padding: "6px 14px", background: C.cardAlt, borderTop: `1px solid ${C.line}`, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap"}}>
        <span style={{flex: 1, fontSize: 11, color: C.muted, minWidth: 200}}>Dead-lettered jobs keep their payload for 14 days.</span>
        <button style={{...btnLine, padding: "5px 11px", fontSize: 11.5}}>Inspect dead letters</button>
        <button style={{...btnLine, padding: "5px 11px", fontSize: 11.5, background: C.terra, color: C.onAccent, border: 0}}>Redrive 2 jobs</button>
      </div>
    </Card>
  );
}

function SyncErrors() {
  const {PUSH_ERRORS} = useSync();
  const total = PUSH_ERRORS.reduce((a, e) => a + e.n, 0);
  return (
    <Card>
      <CardHead icon="alert" title="Why pushes were rejected" caption={`${total} in the last 24h · by error code`}/>
      <div style={{padding: "6px 0 5px"}}>
        {PUSH_ERRORS.map(e => (
          <div key={e.code} style={{padding: "5px 12px"}}>
            <div style={{display: "flex", alignItems: "center", gap: 8, marginBottom: 5}}>
              <span className="fl-nw" style={{flex: 1, minWidth: 0}}><Mono size={10.5} color={C.ink} weight={600}>{e.code}</Mono></span>
              <Mono size={12} color={TONE[e.tone].fg} weight={700}>{e.n}</Mono>
            </div>
            <Bar pct={(e.n / total) * 100} tone={e.tone}/>
            <div style={{fontSize: 10.5, color: C.muted, marginTop: 5, lineHeight: 1.4}}>{e.hint}</div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function SyncChannels() {
  const {CHANNELS} = useSync();
  return (
    <Card>
      <CardHead icon="chat" title="Message delivery" caption="Last 24h · by channel"/>
      <div style={{padding: "4px 0"}}>
        {CHANNELS.map(c => (
          <div key={c.name} style={{display: "flex", alignItems: "center", gap: 10, padding: "6px 12px"}}>
            <Dot tone={c.tone} size={7}/>
            <div style={{minWidth: 0, flex: 1}}>
              <div style={{fontSize: 12, fontWeight: 600}}>{c.name}</div>
              <div className="fl-nw" style={{fontSize: 10.5, color: C.muted}}>{c.provider}</div>
            </div>
            <div style={{textAlign: "right", flexShrink: 0}}>
              <Mono size={11.5} color={c.tone === "ok" ? C.inkSoft : TONE[c.tone].fg} weight={600}>{c.fail}% failed</Mono>
              <div style={{fontSize: 10, color: C.mutedSoft, marginTop: 2}}>{c.sent.toLocaleString()} sent</div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function SyncActions() {
  const rows = [
    {title: "Request sync", body: "Sends a push that asks the app to run a sync cycle now.", btn: "Request"},
    {title: "Force re-bootstrap", body: "The device pushes its outbox, drops its local cache and pulls the clinic's data again.", btn: "Re-bootstrap"},
    {title: "Revoke device", body: "Signs the device out and blocks its refresh token. Local data is wiped on next launch.", btn: "Revoke", danger: true},
  ];
  return (
    <Card>
      <CardHead icon="sliders" title="Device actions" caption="Applied to one device at a time · audited"/>
      {rows.map((r, i) => (
        <div key={r.title} style={{padding: "7px 12px", display: "flex", alignItems: "center", gap: 10, borderBottom: i === rows.length - 1 ? "none" : `1px solid ${C.lineSoft}`}}>
          <div style={{minWidth: 0, flex: 1}}>
            <div style={{fontSize: 12, fontWeight: 600, color: r.danger ? C.rust : C.ink}}>{r.title}</div>
            <div style={{fontSize: 10.5, color: C.muted, marginTop: 2, lineHeight: 1.4}}>{r.body}</div>
          </div>
          <button style={{
            ...btnLine, padding: "5px 12px", fontSize: 11.5, flexShrink: 0,
            ...(r.danger ? {color: C.rust, border: `1px solid ${alpha(C.red, "55")}`} : {}),
          }}>{r.btn}</button>
        </div>
      ))}
    </Card>
  );
}

function SyncHeartbeat() {
  const fields = [
    ["device_id", "stable per install"],
    ["org · clinic", "from the session"],
    ["app_version · os", "for minimum-version checks"],
    ["last_pull_cursor", "how far behind the server"],
    ["outbox_pending", "changes not pushed yet"],
    ["outbox_failed", "pushes the server rejected"],
    ["last_error_code", "from the shared error taxonomy"],
  ];
  return (
    <Card>
      <CardHead icon="pulse" title="Heartbeat contract" caption="What the clinic app reports on every sync cycle"/>
      <div style={{padding: "6px 0 6px"}}>
        {fields.map(([k, v]) => (
          <div key={k} style={{display: "flex", alignItems: "baseline", gap: 10, padding: "6px 12px"}}>
            <span style={{flexShrink: 0}}><Mono size={10.5} color={C.ink} weight={600}>{k}</Mono></span>
            <span style={{flex: 1, textAlign: "right", fontSize: 10.5, color: C.muted, lineHeight: 1.4}}>{v}</span>
          </div>
        ))}
        <div style={{margin: "5px 12px 2px", padding: "6px 11px", background: C.bg, border: `1px solid ${C.line}`, borderRadius: 10, fontSize: 10.5, color: C.muted, lineHeight: 1.5}}>
          Backend dependency: this mutation and its table do not exist yet. Everything in the device table depends on it.
        </div>
      </div>
    </Card>
  );
}

export default SyncPage;
