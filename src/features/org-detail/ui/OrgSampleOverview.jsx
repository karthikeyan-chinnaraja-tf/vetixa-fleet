// OrgSampleOverview.jsx — the Overview tab as the design shows it. Sample mode only: every number here is sample data.
import React from "react";
import {alpha} from "../../../shared/ui/index.js";
import {KpiStrip as KpiCards} from "../../../shared/ui/index.js";
import {C, TONE, useT, FI, Pill, Code, Card, CardHead, ColHead, Bar, Dot, Mono, btnLine, btnInk} from "../../../shared/ui/index.js";
import {useOrgSample} from "../application/useOrgDetail.js";
import {flagOverridden} from "../domain/org-detail.rules.js";

export function OrgSampleOverview() {
  return (
    <React.Fragment>
      <IncidentBanner/>
      <OrgKpis/>
      <div className="fl-cols">
        <div className="fl-main">
          <ClinicsCard/>
          <DevicesCard/>
          <TimelineCard/>
        </div>
        <div className="fl-rail">
          <TenancyCard/>
          <PeopleCard/>
          <QuotaCard/>
          <FlagsCard/>
          <DqCard/>
          <DangerCard/>
        </div>
      </div>
    </React.Fragment>
  );
}

function IncidentBanner() {
  return (
    <div style={{
      display: "flex", alignItems: "flex-start", flexWrap: "wrap", gap: "10px 14px", background: alpha(C.red, "0a"),
      border: `1px solid ${C.line}`, borderLeft: `3px solid ${C.red}`, borderRadius: 12, padding: "9px 14px",
    }}>
      <div style={{
        width: 32, height: 32, borderRadius: 9, flexShrink: 0, background: alpha(C.red, "1f"),
        display: "flex", alignItems: "center", justifyContent: "center",
      }}><FI name="siren" size={16} color={C.redInk}/></div>
      <div style={{flex: "1 1 240px", minWidth: 0}}>
        <div style={{display: "flex", alignItems: "center", gap: 9, flexWrap: "wrap"}}>
          <span style={{fontSize: 13, fontWeight: 600, color: C.redInk}}>INC-2041 · Sync pushes rejected on this schema</span>
          <Code tone="crit">SEV-2</Code>
          <Mono size={10.5} color={C.muted}>opened 18 min ago</Mono>
        </div>
        <div style={{fontSize: 12, color: C.inkSoft, marginTop: 4, lineHeight: 1.5}}>
          1,204 changes are waiting on 3 devices · 62 pushes rejected · oldest 3h 12m. The schema is stuck at migration 0145, so newer app versions send payloads it rejects. Staff keep working offline; other devices see stale visits.
        </div>
      </div>
      <div style={{display: "flex", gap: 8, flexShrink: 0, flexWrap: "wrap"}}>
        <a href="#releases" style={{...btnLine, textDecoration: "none"}}>Open migration</a>
        <button style={{...btnInk, background: C.red}}>Open incident</button>
      </div>
    </div>
  );
}

function OrgKpis() {
  const {ORG_KPIS} = useOrgSample();
  return <KpiCards items={ORG_KPIS}/>;
}

const CGRID = "minmax(130px, 2fr) minmax(72px, 0.9fr) minmax(96px, 1.1fr) 58px 56px 84px";

function ClinicsCard() {
  const {CLINICS} = useOrgSample();
  const T = useT();
  return (
    <Card>
      <CardHead icon="building" title="Clinics" caption="2 clinics · 14 staff · rows live in this org's schema"
        right={<a href="#org-harborview-clinics" style={{...btnLine, padding: "5px 12px", fontSize: 11.5, textDecoration: "none"}}><FI name="plus" size={12} color={C.inkSoft}/>Add clinic</a>}/>
      <ColHead grid={CGRID} gap={10} cols={[
        {label: "Clinic"}, {label: "Code"}, {label: "Timezone"}, {label: "Staff", right: true}, {label: "Appts", right: true}, {label: "State", right: true},
      ]}/>
      {CLINICS.map((c, i) => (
        <div key={c.code} style={{
          display: "grid", gridTemplateColumns: CGRID, gap: 10, alignItems: "center",
          padding: `${T.rowPadY}px 14px`, borderBottom: i === CLINICS.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
          borderLeft: c.tone === "warn" ? `3px solid ${C.terra}` : "3px solid transparent",
          background: c.tone === "warn" ? alpha(C.terraSoft, "12") : "transparent",
        }}>
          <div className="fl-nw" style={{fontSize: 12.5, fontWeight: 600, minWidth: 0}}>{c.name}</div>
          <div><Code>{c.code}</Code></div>
          <div className="fl-nw" style={{minWidth: 0}}><Mono size={11} color={C.muted}>{c.tz}</Mono></div>
          <div style={{textAlign: "right"}}><Mono size={12}>{c.staff}</Mono></div>
          <div style={{textAlign: "right"}}><Mono size={12}>{c.appts}</Mono></div>
          <div style={{display: "flex", justifyContent: "flex-end"}}><Pill tone={c.tone}>{c.state}</Pill></div>
        </div>
      ))}
    </Card>
  );
}

const DGRID = "minmax(120px,1.5fr) minmax(96px,1.1fr) 52px minmax(82px,0.9fr) 58px 50px 92px";

function DevicesCard() {
  const {ORG_DEVICES} = useOrgSample();
  return (
    <Card>
      <CardHead icon="monitor" title="Devices & sync" caption="Heartbeat from each clinic app · 11 devices registered · 5 shown"
        right={<div style={{display: "flex", gap: 7}}>
          <button style={{...btnLine, padding: "5px 11px", fontSize: 11.5}}>Request sync</button>
          <a href="#org-harborview-sync" style={{...btnLine, padding: "5px 11px", fontSize: 11.5, textDecoration: "none"}}>All 11 devices<FI name="arrowUR" size={12} color={C.inkSoft}/></a>
        </div>}/>
      <ColHead grid={DGRID} gap={10} cols={[
        {label: "Device"}, {label: "Clinic"}, {label: "App"}, {label: "Last sync"},
        {label: "Pending", right: true}, {label: "Failed", right: true}, {label: "State", right: true},
      ]}/>
      {ORG_DEVICES.map((d, i) => (
        <div key={d.id} style={{
          display: "grid", gridTemplateColumns: DGRID, gap: 10, alignItems: "center", padding: "7px 14px",
          borderBottom: i === ORG_DEVICES.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
          background: d.tone === "crit" ? alpha(C.red, "06") : "transparent",
        }}>
          <div style={{minWidth: 0}}>
            <div className="fl-nw" style={{fontSize: 12, fontWeight: 600}}>{d.name}</div>
            <span className="fl-nw" style={{display: "block", minWidth: 0}}><Mono size={10} color={C.mutedSoft}>{d.id} · {d.os}</Mono></span>
          </div>
          <div className="fl-nw" style={{fontSize: 11.5, color: C.inkSoft, minWidth: 0}}>{d.clinic}</div>
          <div><Code tone={d.app === "5.2.1" ? undefined : "warn"}>{d.app}</Code></div>
          <div className="fl-nw" style={{minWidth: 0}}><Mono size={11} color={d.tone === "ok" ? C.muted : TONE[d.tone].fg}>{d.lastSync}</Mono></div>
          <div style={{textAlign: "right"}}><Mono size={12} color={d.pending > 200 ? C.redInk : d.pending ? C.rust : C.muted} weight={600}>{d.pending}</Mono></div>
          <div style={{textAlign: "right"}}><Mono size={11.5} color={d.failed ? C.rust : C.mutedSoft}>{d.failed}</Mono></div>
          <div style={{display: "flex", justifyContent: "flex-end"}}><Pill tone={d.tone} pulse={d.tone === "crit"}>{d.state}</Pill></div>
        </div>
      ))}
      <div style={{padding: "6px 14px", background: C.cardAlt, borderTop: `1px solid ${C.line}`, fontSize: 11, color: C.muted, lineHeight: 1.5}}>
        Pending and failed counts come from each device's local outbox. Server-side queues for this org are on the Sync & job queues page.
      </div>
    </Card>
  );
}

function TimelineCard() {
  const {TIMELINE} = useOrgSample();
  return (
    <Card>
      <CardHead icon="history" title="Activity & incidents" caption="This organization only"
        right={<a href="#org-harborview-audit" style={{...btnLine, padding: "5px 11px", fontSize: 11.5, textDecoration: "none"}}>Full audit</a>}/>
      <div style={{padding: "9px 14px 10px", display: "flex", flexDirection: "column", gap: 0}}>
        {TIMELINE.map((t, i) => (
          <div key={i} style={{display: "grid", gridTemplateColumns: "18px minmax(0,1fr)", gap: 12}}>
            <div style={{display: "flex", flexDirection: "column", alignItems: "center"}}>
              <Dot tone={t.tone} size={9} pulse={t.tone === "crit"}/>
              {i < TIMELINE.length - 1 && <div style={{flex: 1, width: 1, background: C.line, marginTop: 4}}/>}
            </div>
            <div style={{paddingBottom: i < TIMELINE.length - 1 ? 16 : 0, minWidth: 0}}>
              <div style={{fontSize: 12.5, fontWeight: 600, color: t.tone === "crit" ? C.redInk : C.ink}}>{t.title}</div>
              <div style={{marginTop: 2}}><Mono size={10.5} color={C.mutedSoft}>{t.meta}</Mono></div>
              <div style={{fontSize: 11.5, color: C.inkSoft, marginTop: 4, lineHeight: 1.5}}>{t.body}</div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function KvLine({k, v, tone, mono = true}) {
  return (
    <div style={{display: "flex", alignItems: "center", gap: 10, padding: "5px 12px"}}>
      <span style={{flex: 1, fontSize: 11.5, color: C.muted}}>{k}</span>
      {typeof v === "string"
        ? <Mono size={11.5} color={tone ? TONE[tone].fg : C.ink} weight={600}>{mono ? v : v}</Mono>
        : v}
    </div>
  );
}

function TenancyCard() {
  const {ORG} = useOrgSample();
  return (
    <Card>
      <CardHead icon="database" title="Tenancy & deployment" caption="schema-per-org · ap-south-1"/>
      <div style={{padding: "5px 0"}}>
        <KvLine k="Schema" v={ORG.schema}/>
        <KvLine k="Database" v="pg-prod-02"/>
        <KvLine k="Schema version" v={<div style={{display: "flex", alignItems: "center", gap: 6}}><Code tone="crit">0145</Code><span style={{fontSize: 10.5, color: C.muted}}>head 0148</span></div>}/>
        <KvLine k="Last schema dump" v="02:14 IST · 212 MB"/>
        <KvLine k="Go-live" v="7 of 7 · 02 Apr 2025"/>
        <KvLine k="App version" v={<div style={{display: "flex", alignItems: "center", gap: 6}}><Code tone="warn">{ORG.version}</Code><span style={{fontSize: 10.5, color: C.muted}}>latest {ORG.latest}</span></div>}/>
        <KvLine k="Rollout ring" v={<Pill tone="idle" dot={false}>Held back</Pill>}/>
        <KvLine k="Last deploy" v="21 Jul 2026"/>
        <div style={{margin: "5px 12px 9px", padding: "6px 12px", background: C.bg, border: `1px solid ${C.line}`, borderRadius: 10}}>
          <div style={{display: "flex", alignItems: "center", gap: 7, marginBottom: 5}}>
            <FI name="alert" size={12} color={C.rust}/>
            <Mono size={11} color={C.ink} weight={600}>0146_visit_owner_fk</Mono>
          </div>
          <div style={{fontSize: 11, color: C.muted, lineHeight: 1.45}}>Failed on this schema: 3 visits point at a deleted owner. Rolled back, so 0147 and 0148 are blocked.</div>
          <button style={{...btnLine, padding: "5px 11px", fontSize: 11.5, marginTop: 9}}>Re-run migration</button>
        </div>
      </div>
    </Card>
  );
}

function PeopleCard() {
  const {PEOPLE} = useOrgSample();
  return (
    <Card>
      <CardHead icon="users" title="Owner & admins" caption="From the user directory · platform.users"/>
      <div style={{padding: "4px 0"}}>
        {PEOPLE.map(p => (
          <div key={p.mail} style={{display: "flex", alignItems: "center", gap: 10, padding: "5px 12px"}}>
            <div style={{
              width: 26, height: 26, borderRadius: 99, flexShrink: 0, background: C.bgDeep, color: C.inkSoft,
              display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9.5, fontWeight: 700,
            }}>{p.name.split(" ").map(w => w[0]).slice(-2).join("")}</div>
            <div style={{minWidth: 0, flex: 1}}>
              <div className="fl-nw" style={{fontSize: 12, fontWeight: 600}}>{p.name}</div>
              <div className="fl-nw" style={{fontSize: 10.5, color: C.muted}}>{p.mail}</div>
            </div>
            <div style={{textAlign: "right", flexShrink: 0}}>
              <Code>{p.role}</Code>
              <div style={{fontSize: 9.5, color: C.mutedSoft, marginTop: 3}}>{p.last}</div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function QuotaCard() {
  const {QUOTAS} = useOrgSample();
  return (
    <Card>
      <CardHead icon="coin" title="Usage & quotas" caption="Starter plan · billed monthly"
        right={<a href="#org-harborview-usage" style={{...btnLine, padding: "4px 10px", fontSize: 11, textDecoration: "none"}}>Details</a>}/>
      <div style={{padding: "8px 12px 9px", display: "flex", flexDirection: "column", gap: 12}}>
        {QUOTAS.map(q => (
          <div key={q.label}>
            <div style={{display: "flex", alignItems: "baseline", gap: 6, marginBottom: 5}}>
              <span style={{flex: 1, fontSize: 11.5, color: C.inkSoft}}>{q.label}</span>
              <Mono size={11.5} color={TONE[q.tone].fg} weight={600}>{q.used.toLocaleString()}</Mono>
              <Mono size={10.5} color={C.mutedSoft}>/ {q.cap.toLocaleString()}{q.unit}</Mono>
            </div>
            <Bar pct={(q.used / q.cap) * 100} tone={q.tone} h={5}/>
          </div>
        ))}
      </div>
    </Card>
  );
}

function FlagsCard() {
  const {FLAGS} = useOrgSample();
  const overrides = FLAGS.filter(flagOverridden).length;
  return (
    <Card>
      <CardHead icon="flag" title="Feature flags" caption={`${overrides} overrides from default`}
        right={<a href="#org-harborview-flags" style={{...btnLine, padding: "4px 10px", fontSize: 11, textDecoration: "none"}}>Edit</a>}/>
      <div style={{padding: "4px 0"}}>
        {FLAGS.map(f => {
          const over = f.state !== f.def;
          return (
            <div key={f.name} style={{
              display: "flex", alignItems: "center", gap: 10, padding: "5px 12px",
              background: over ? alpha(C.terraSoft, "18") : "transparent",
              borderLeft: over ? `3px solid ${C.terra}` : "3px solid transparent",
            }}>
              <div style={{minWidth: 0, flex: 1}}>
                <span className="fl-nw" style={{display: "block", minWidth: 0}}><Mono size={11} color={C.ink} weight={600}>{f.name}</Mono></span>
                {over && <div style={{fontSize: 9.5, color: C.muted, marginTop: 2}}>overridden by {f.by} · {f.when}</div>}
              </div>
              <span style={{
                width: 30, height: 17, borderRadius: 99, flexShrink: 0, position: "relative",
                background: f.state === "on" ? C.sageDark : C.line,
              }}>
                <span style={{
                  position: "absolute", top: 2, left: f.state === "on" ? 15 : 2, width: 13, height: 13,
                  borderRadius: 99, background: C.card, boxShadow: "0 1px 2px rgba(0,0,0,0.2)",
                }}/>
              </span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function DqCard() {
  const {ORG_DQ} = useOrgSample();
  return (
    <Card>
      <CardHead icon="shieldCheck" title="Data-quality checks" caption="Nightly join-integrity sweep"/>
      <div style={{padding: "4px 0 5px"}}>
        {ORG_DQ.map(d => (
          <div key={d.label} style={{display: "flex", alignItems: "center", gap: 10, padding: "5px 12px"}}>
            <span style={{flex: 1, fontSize: 11.5, color: C.inkSoft, lineHeight: 1.35}}>{d.label}</span>
            <Mono size={12} color={d.n ? C.rust : C.sageDark} weight={600}>{d.n}</Mono>
          </div>
        ))}
      </div>
    </Card>
  );
}

function DangerCard() {
  const rows = [
    {title: "Suspend organization", body: "Blocks all logins. Data retained.", btn: "Suspend", critical: false},
    {title: "Export tenant data", body: "pg_dump of this schema, delivered as a signed S3 link.", btn: "Export", critical: false},
    {title: "Delete organization", body: "Drops the schema after a 30-day hold. The final dump is kept for 90 days.", btn: "Delete", critical: true},
  ];
  return (
    <div style={{background: alpha(C.red, "06"), border: `1px solid ${alpha(C.red, "44")}`, borderRadius: 14, overflow: "hidden"}}>
      <div style={{padding: "7px 12px", display: "flex", alignItems: "center", gap: 8, borderBottom: `1px solid ${alpha(C.red, "33")}`}}>
        <FI name="alert" size={13} color={C.red}/>
        <span style={{fontSize: 11, fontWeight: 700, letterSpacing: 0.5, textTransform: "uppercase", color: C.redInk}}>Danger zone</span>
      </div>
      {rows.map((r, i) => (
        <div key={r.title} style={{
          padding: "7px 12px", display: "flex", alignItems: "center", gap: 10,
          borderBottom: i === rows.length - 1 ? "none" : `1px solid ${alpha(C.red, "22")}`,
        }}>
          <div style={{minWidth: 0, flex: 1}}>
            <div style={{fontSize: 12, fontWeight: 600, color: r.critical ? C.rust : C.ink}}>{r.title}</div>
            <div style={{fontSize: 10.5, color: C.muted, marginTop: 2, lineHeight: 1.4}}>{r.body}</div>
          </div>
          <button style={{
            ...btnLine, padding: "5px 12px", fontSize: 11.5, flexShrink: 0,
            background: r.critical ? C.red : "transparent",
            color: r.critical ? C.card : C.rust,
            border: r.critical ? 0 : `1px solid ${alpha(C.red, "55")}`,
          }}>{r.btn}</button>
        </div>
      ))}
    </div>
  );
}
