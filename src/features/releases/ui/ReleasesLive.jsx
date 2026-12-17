// ReleasesLive.jsx — api mode: each organization's schema version, the rings, running a ring, and the migrations queued.
import React from "react";
import {C, FI, Pill, Code, Card, CardHead, Mono, btnSm, KpiStrip, Rows, Two, RuleList, NoteBox, ReasonForm, DoneLine, RoleLine, OperationRows} from "../../../shared/ui/index.js";
import {formatDateTime, timeAgo} from "../../../shared/domain/time.js";
import {orgStatus, operationStatus, RUNNER_NOTE} from "../../../shared/domain/tenancy.js";
import {useMigrationOperations, useMigrationPermissions, useRunRing, useRefreshMigrations} from "../application/useReleases.js";
import {ringState, canRunRing, schemaState, schemaRowTone, migrationKpis} from "../domain/releases.rules.js";

const RING_GRID = "104px 96px minmax(160px,1fr) 110px";
const SCHEMA_GRID = "minmax(150px,1.3fr) 44px 92px 96px 84px minmax(110px,0.9fr)";

function Rings({m, can, onQueued}) {
  const [open, setOpen] = React.useState(null);
  const run = useRunRing(ops => { setOpen(null); onQueued(open, ops); });
  return (
    <Card>
      <CardHead icon="layers" title="Rings" caption="Ring 0 first, ring 2 last. A ring waits while an earlier ring is behind."/>
      <Rows grid={RING_GRID} gap={10} items={m.rings} keyOf={r => r.ring}
        cols={[{label: "Ring"}, {label: "State"}, {label: "Organizations"}, {label: "", right: true}]}
        tone={r => (ringState(r).tone === "warn" ? "warn" : null)}
        cells={r => {
          const st = ringState(r);
          return [
            <Two a={`Ring ${r.ring}`} b={`${r.organizations} ${r.organizations === 1 ? "organization" : "organizations"}`}/>,
            <Pill tone={st.tone}>{st.label}</Pill>,
            <div style={{fontSize: 11.5, color: C.inkSoft, lineHeight: 1.4, minWidth: 0}}>{st.text}</div>,
            canRunRing(r, can) ? <button style={btnSm} aria-expanded={open === r.ring} onClick={() => { run.reset(); setOpen(o => (o === r.ring ? null : r.ring)); }}><FI name="play" size={12} color={C.inkSoft}/>Run ring {r.ring}…</button> : null,
          ];
        }}
        sub={r => (open === r.ring ? (
          <ReasonForm id={`ring-run-${r.ring}`} title={`Migrate ring ${r.ring}`} submitLabel={`Queue ${r.behind} ${r.behind === 1 ? "migration" : "migrations"}`}
            intro={`Queues one migration for each organization in ring ${r.ring} that is behind. Each schema is migrated in its own transaction. ${RUNNER_NOTE}`}
            action={run} onSubmit={reason => run.run(r.ring, reason)} onCancel={() => setOpen(null)}/>
        ) : null)}
      />
      {!can("runMigrations") && <div style={{padding: "6px 14px 9px"}}><RoleLine>Running migrations needs the Engineer role.</RoleLine></div>}
    </Card>
  );
}

function Schemas({m}) {
  return (
    <Card>
      <CardHead icon="database" title="Schema versions" caption={`One row per built schema · ${m.filesTotal} migration files in this build`}/>
      {m.schemas.length === 0
        ? <div style={{padding: "12px 14px", fontSize: 12, color: C.muted}}>No organization has a built schema yet.</div>
        : <Rows grid={SCHEMA_GRID} gap={10} items={m.schemas} keyOf={s => s.organizationId}
          cols={[{label: "Organization · schema"}, {label: "Ring", right: true}, {label: "State"}, {label: "Files", right: true}, {label: "Status"}, {label: "Last applied"}]}
          tone={schemaRowTone}
          cells={s => {
            const st = schemaState(s);
            const org = orgStatus(s.status);
            return [
              <div style={{minWidth: 0}}><div className="fl-nw" style={{fontSize: 12, fontWeight: 600}}>{s.organization}</div><span className="fl-nw" style={{display: "block"}}><Mono size={10} color={C.muted}>{s.schema}</Mono></span></div>,
              <Mono size={11.5}>{s.ring}</Mono>,
              <Pill tone={st.tone}>{st.label}</Pill>,
              <div style={{textAlign: "right"}}><Mono size={11.5}>{s.applied}/{m.filesTotal}</Mono>{s.pending > 0 && <div style={{fontSize: 10.5, color: C.rust}}>{s.pending} pending</div>}</div>,
              <Pill tone={org.tone} dot={false}>{org.label}</Pill>,
              <div style={{minWidth: 0}}>
                <span className="fl-nw" title={formatDateTime(s.lastAppliedAt)}><Mono size={10.5} color={C.muted}>{timeAgo(s.lastAppliedAt) || "Never"}</Mono></span>
                {s.baseline && <div style={{marginTop: 2}}><Code>baseline</Code></div>}
              </div>,
            ];
          }}
          sub={s => (s.lastOperation && s.lastOperation.status === "FAILED" && s.lastOperation.error
            ? <div style={{overflowWrap: "anywhere"}}><Mono size={10.5} color={C.redInk}>{operationStatus("FAILED").label}: {s.lastOperation.error}</Mono></div>
            : null)}
        />}
    </Card>
  );
}

function HowItRuns() {
  return (
    <Card>
      <CardHead icon="list" title="How migrations run" caption="Rings, one schema at a time"/>
      <RuleList rules={[
        "Ring 0 receives a migration first, ring 1 next, ring 2 last. A new organization starts in ring 2.",
        "A ring is refused while an organization in an earlier ring is behind.",
        "Each schema is migrated in its own transaction, so one failure leaves the others as they were.",
        "The background runner picks up queued migrations every 5 minutes on a deployed stage, every 3 seconds on a local API.",
      ]}/>
      <NoteBox>A baseline schema existed before Fleet listed it: its files are recorded as applied without having been run by Fleet. An organization's ring is set on Organizations.</NoteBox>
    </Card>
  );
}

export function ReleasesLive({m, remote}) {
  const can = useMigrationPermissions();
  const ops = useMigrationOperations();
  const refresh = useRefreshMigrations(remote);
  const [notice, setNotice] = React.useState(null);
  const onQueued = (ring, queued) => { setNotice(`Queued ${queued.length} ${queued.length === 1 ? "migration" : "migrations"} for ring ${ring}.`); refresh(); ops.reload(); };
  return (
    <React.Fragment>
      <KpiStrip items={migrationKpis(m)} min={170}/>
      {notice && <Card pad="8px 12px"><DoneLine>{notice} {RUNNER_NOTE}</DoneLine></Card>}
      <div className="fl-cols">
        <div className="fl-main">
          <Rings m={m} can={can} onQueued={onQueued}/>
          <Schemas m={m}/>
          <Card>
            <CardHead icon="history" title="Migrations queued" caption="Most recently requested first"/>
            <OperationRows paged={ops} empty="No migration has been queued yet."/>
          </Card>
        </div>
        <div className="fl-rail"><HowItRuns/></div>
      </div>
    </React.Fragment>
  );
}
