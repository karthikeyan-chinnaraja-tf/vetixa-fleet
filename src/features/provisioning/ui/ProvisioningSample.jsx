// ProvisioningSample.jsx — sample mode only: the design's six-step provisioning wizard. Nothing here reaches the admin API.
import React from "react";
import {alpha} from "../../../shared/ui/index.js";
import {C, FONT_SANS, FONT_MONO, FONT_SERIF, TONE, useT, FI, Pill, Code, Card, CardHead, ColHead, FleetGroup, Bar, Spark, Dot, OrgMark, Mono, Kbd, InspectorRow, btnLine, btnTerra, btnInk, navigate} from "../../../shared/ui/index.js";

// The page hands the sample payload down; every part of the wizard reads it from here.
const SampleData = React.createContext(null);
const useProvisioning = () => React.useContext(SampleData);
import {blockedChecks} from "../domain/provisioning.rules.js";

const STEPS = [
  {id: 1, name: "Organization", icon: "org", caption: "Legal identity"},
  {id: 2, name: "Tenancy", icon: "database", caption: "Schema & region"},
  {id: 3, name: "Plan & quotas", icon: "coin", caption: "Limits"},
  {id: 4, name: "First clinic", icon: "building", caption: "Seed data"},
  {id: 5, name: "Owner & access", icon: "users", caption: "Invites"},
  {id: 6, name: "Review", icon: "rocket", caption: "Provision"},
];

const F = {
  1: [
    {icon: "org", title: "Legal identity", caption: "Becomes the platform.orgs catalog row", status: "complete", rows: [
      {label: "Legal name", required: true, value: "Brightwater Veterinary LLP"},
      {label: "Display name", required: true, value: "Brightwater Vets", hint: "Shown in the clinic app header and on invoices"},
      {label: "Org code", required: true, value: "BWV-021", mono: true, tail: <Code>auto</Code>},
      {label: "Primary GSTIN", optional: true, value: "29BRGHT4471K1Z9", mono: true, valid: true, hint: "Head-office registration. Each clinic carries its own GSTIN in step 4."},
      {label: "Website", optional: true, value: "brightwatervets.in", prefix: "https://"},
    ]},
    {icon: "mail", title: "Contact", caption: "Billing and escalation routes", status: "partial", rows: [
      {label: "Billing email", required: true, value: "accounts@brightwatervets.in", valid: true},
      {label: "Support phone", required: true, placeholder: "Enter a reachable number", focused: true, prefix: "🇮🇳 +91"},
      {label: "Escalation contact", optional: true, placeholder: "Who we call at 2am"},
    ]},
  ],
  2: [
    {icon: "database", title: "Isolation", caption: "One Postgres schema per organization", status: "complete", rows: [
      {label: "Schema name", required: true, value: "org_brightwater", mono: true, tail: <Code>auto</Code>, hint: "Derived from the org code. Immutable once provisioned."},
      {label: "Database", required: true, value: "pg-prod-02", mono: true, hint: "41 schemas · 62% disk. Recorded in the catalog, so one org can move to its own database later."},
      {label: "Region", required: true, value: "ap-south-1 · Mumbai", tail: <FI name="chevDown" size={13} color={C.mutedSoft}/>},
      {label: "Data residency", value: "India only", hint: "Backups may copy only to ap-south-2 · Hyderabad"},
    ]},
    {icon: "shield", title: "Backup & retention", caption: "Applied at schema creation", status: "defaults", rows: [
      {label: "Schema dump", value: "Nightly to S3 · 02:00 IST", tail: <Code>default</Code>, hint: "The fast path for restoring this org alone"},
      {label: "PITR window", value: "7 days", mono: true, tail: <Code>default</Code>, hint: "Instance-wide. Restoring one org from it goes through a temporary copy."},
      {label: "Soft-delete hold", value: "30 days", mono: true, hint: "Grace period before a dropped schema is unrecoverable"},
    ]},
  ],
  3: [
    {icon: "coin", title: "Commercials", caption: "Drives quota enforcement", status: "complete", rows: [
      {label: "Billing cycle", value: "Monthly · INR", tail: <FI name="chevDown" size={13} color={C.mutedSoft}/>},
      {label: "Trial", value: "30 days", mono: true, hint: "Quotas are not enforced during trial; alerts still fire"},
      {label: "Contract start", value: "12 Aug 2026", mono: true},
    ]},
  ],
  4: [
    {icon: "building", title: "First clinic", caption: "Every org needs at least one", status: "complete", rows: [
      {label: "Clinic name", required: true, value: "Brightwater — Indiranagar"},
      {label: "Clinic code", required: true, value: "BWV-01", mono: true, tail: <Code>auto</Code>},
      {label: "Time zone", required: true, value: "Asia/Kolkata", mono: true},
      {label: "Currency", required: true, value: "INR", mono: true, hint: "Per-clinic, not per-org — clinics can differ"},
      {label: "GSTIN", optional: true, value: "29BRGHT4471K1Z9", mono: true, valid: true, tail: <Code>from org</Code>, hint: "GST registration is per state. Printed on this clinic's invoices."},
      {label: "Address", required: true, placeholder: "Search or enter address", focused: true},
    ]},
  ],
  5: [
    {icon: "user", title: "Organization owner", caption: "First user · gets the OWNER role", status: "complete", rows: [
      {label: "Full name", required: true, value: "Dr. Sneha Kulkarni"},
      {label: "Email", required: true, value: "sneha@brightwatervets.in", valid: true, hint: "Invite expires in 7 days · resendable from Organization detail"},
      {label: "Phone", optional: true, value: "+91 98450 22118", mono: true},
    ]},
  ],
};

function ProvisioningBody() {
  const {SEEDS, CHECKS} = useProvisioning();
  const [step, setStep] = React.useState(1);
  const [plan, setPlan] = React.useState("growth");
  const [seeds, setSeeds] = React.useState(() => SEEDS.filter(s => s.on).map(s => s.id));
  const blocked = blockedChecks(CHECKS);

  return (
    <React.Fragment>
      <InFlight/>
      <Stepper step={step} setStep={setStep}/>
      <div className="fl-cols">
        <div className="fl-main">
          <Card>
            {step === 3 && <PlanPicker plan={plan} setPlan={setPlan}/>}
            {(F[step] || []).map((g, i) => (
              <FleetGroup key={g.title} icon={g.icon} title={g.title} caption={g.caption} status={g.status}
                count={`${g.rows.length} fields`} last={step !== 4 && step !== 5 && i === F[step].length - 1}>
                {g.rows.map(r => <InspectorRow key={r.label} {...r}/>)}
              </FleetGroup>
            ))}
            {step === 4 && <SeedPicker seeds={seeds} setSeeds={setSeeds}/>}
            {step === 5 && <AdminPicker/>}
            {step === 6 && <Review blocked={blocked}/>}
          </Card>
          <Footer step={step} setStep={setStep} blocked={blocked}/>
          {/* What happens after the run sits under the form, so the side column is not far longer than the form. */}
          <div style={{display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 12, alignItems: "start"}}>
            <GoLiveCard/>
            <AddClinicCard/>
          </div>
        </div>
        <div className="fl-rail">
          <CreatesCard/>
          <ChecksCard/>
          <RunCard/>
        </div>
      </div>
    </React.Fragment>
  );
}

function InFlight() {
  const {INFLIGHT} = useProvisioning();
  return (
    <Card>
      <CardHead icon="wand" title="Onboarding" caption="2 orgs provisioned or in progress, not live yet"
        right={<Mono size={10.5} color={C.muted}>oldest 6 days</Mono>}/>
      {INFLIGHT.map((r, i) => (
        <div key={r.code} style={{
          display: "flex", alignItems: "center", gap: 12, padding: "7px 14px", flexWrap: "wrap",
          borderBottom: i === INFLIGHT.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
          borderLeft: `3px solid ${TONE[r.tone].fg}`, background: alpha(TONE[r.tone].fg, "12"),
        }}>
          <OrgMark code={r.code} color={r.color} size={26} radius={7}/>
          <div style={{minWidth: 0, flex: "1 1 200px"}}>
            <div className="fl-nw" style={{fontSize: 12.5, fontWeight: 600, minWidth: 0}}>{r.name}</div>
            <div style={{fontSize: 11.5, color: C.inkSoft, marginTop: 2}}>{r.stage}</div>
          </div>
          <div style={{width: 96, flexShrink: 0}}>
            <div style={{display: "flex", justifyContent: "space-between", marginBottom: 4}}>
              <Mono size={10} color={C.muted}>go-live {r.step}/{r.of}</Mono>
              <Mono size={10} color={C.mutedSoft}>{r.age}</Mono>
            </div>
            <Bar pct={(r.step / r.of) * 100} tone={r.tone}/>
          </div>
          <button style={{...btnLine, padding: "5px 11px", fontSize: 11.5}}>Resume</button>
        </div>
      ))}
    </Card>
  );
}

function Stepper({step, setStep}) {
  return (
    <div style={{display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 8}}>
      {STEPS.map(s => {
        const done = s.id < step, active = s.id === step;
        return (
          <button key={s.id} onClick={() => setStep(s.id)} style={{
            textAlign: "left", cursor: "pointer", fontFamily: FONT_SANS,
            background: active ? C.cardAlt : C.card,
            border: `1px solid ${active ? C.terra : C.line}`,
            borderLeft: active ? `3px solid ${C.terra}` : `1px solid ${C.line}`,
            borderRadius: 12, padding: "6px 12px",
            display: "flex", alignItems: "center", gap: 9, minWidth: 0,
          }}>
            <span style={{
              width: 24, height: 24, borderRadius: 99, flexShrink: 0,
              display: "flex", alignItems: "center", justifyContent: "center",
              background: done ? C.sageDark : active ? C.terra : "transparent",
              border: done || active ? 0 : `1.5px solid ${C.line}`,
            }}>
              {done ? <FI name="check" size={12} color={C.onAccent} stroke={2.6}/>
                : <Mono size={10.5} color={active ? C.onAccent : C.muted} weight={700}>{s.id}</Mono>}
            </span>
            <span style={{minWidth: 0}}>
              <span className="fl-nw" style={{display: "block", fontSize: 11.5, fontWeight: active ? 600 : 500, color: active ? C.ink : C.inkSoft}}>{s.name}</span>
              <span className="fl-nw" style={{display: "block", fontSize: 9.5, color: C.muted}}>{s.caption}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

function PlanPicker({plan, setPlan}) {
  const {PLANS} = useProvisioning();
  return (
    <FleetGroup icon="coin" title="Plan" caption="Sets seat, storage and message quotas" status="complete" count="3 options">
      <div style={{padding: 16, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10}}>
        {PLANS.map(p => {
          const on = plan === p.id;
          return (
            <button key={p.id} onClick={() => setPlan(p.id)} style={{
              textAlign: "left", cursor: "pointer", fontFamily: FONT_SANS, padding: "8px 14px",
              background: on ? alpha(C.terra, "14") : C.bg, borderRadius: 12,
              border: `1px solid ${on ? C.terra : C.line}`,
              boxShadow: on ? `0 0 0 3px ${alpha(C.terraSoft, "33")}` : "none",
            }}>
              <div style={{display: "flex", alignItems: "center", gap: 7, marginBottom: 7}}>
                <span style={{
                  width: 14, height: 14, borderRadius: 4, flexShrink: 0,
                  background: on ? C.terra : "transparent", border: `1px solid ${on ? C.terra : C.mutedSoft}`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>{on && <FI name="check" size={9} color={C.onAccent} stroke={3.2}/>}</span>
                <span style={{fontSize: 12.5, fontWeight: 600}}>{p.name}</span>
              </div>
              <div style={{display: "flex", alignItems: "baseline", gap: 4, marginBottom: 8}}>
                <Mono size={16} color={C.ink} weight={700}>{p.price}</Mono>
                <span style={{fontSize: 10, color: C.muted}}>/ month</span>
              </div>
              {[p.seats, p.storage, p.sms, p.wa].map(l => (
                <div key={l} style={{fontSize: 10.5, color: C.muted, lineHeight: 1.7}}>{l}</div>
              ))}
            </button>
          );
        })}
      </div>
    </FleetGroup>
  );
}

function SeedPicker({seeds, setSeeds}) {
  const {SEEDS} = useProvisioning();
  const toggle = id => setSeeds(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);
  return (
    <FleetGroup icon="layers" title="Seed data" caption="Written into the new schema before go-live" status="complete" count={`${seeds.length} of ${SEEDS.length}`} last>
      <div style={{padding: 16, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 9}}>
        {SEEDS.map(s => {
          const on = seeds.includes(s.id);
          return (
            <button key={s.id} onClick={() => toggle(s.id)} style={{
              display: "flex", alignItems: "flex-start", gap: 10, textAlign: "left", cursor: "pointer",
              fontFamily: FONT_SANS, padding: "6px 12px", borderRadius: 10,
              background: on ? alpha(C.sage, "1a") : C.bg,
              border: `1px solid ${on ? C.sage : C.line}`,
              boxShadow: on ? `0 0 0 3px ${alpha(C.sage, "33")}` : "none",
            }}>
              <span style={{
                width: 14, height: 14, borderRadius: 4, flexShrink: 0, marginTop: 1,
                background: on ? C.sageDark : "transparent", border: `1px solid ${on ? C.sageDark : C.mutedSoft}`,
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>{on && <FI name="check" size={9} color={C.onAccent} stroke={3.2}/>}</span>
              <span style={{minWidth: 0}}>
                <span style={{display: "block", fontSize: 12, fontWeight: 600, color: C.ink}}>{s.label}</span>
                <span style={{display: "block", fontSize: 10.5, color: C.muted, marginTop: 2, lineHeight: 1.4}}>{s.desc}</span>
              </span>
            </button>
          );
        })}
      </div>
    </FleetGroup>
  );
}

function AdminPicker() {
  const {ADMINS} = useProvisioning();
  return (
    <FleetGroup icon="users" title="Additional admins" caption="Invited alongside the owner · writes clinic_members" status="complete" count={`${ADMINS.length} people`} last>
      <div style={{padding: 16, display: "flex", flexDirection: "column", gap: 9}}>
        {ADMINS.map(a => (
          <div key={a.mail} style={{
            display: "flex", alignItems: "center", gap: 10, padding: "6px 12px",
            background: C.bg, border: `1px solid ${C.line}`, borderRadius: 10,
          }}>
            <div style={{
              width: 26, height: 26, borderRadius: 99, flexShrink: 0, background: C.bgDeep, color: C.inkSoft,
              display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9.5, fontWeight: 700,
            }}>{a.name.split(" ").map(w => w[0]).join("")}</div>
            <div style={{minWidth: 0, flex: 1}}>
              <div className="fl-nw" style={{fontSize: 12, fontWeight: 600}}>{a.name}</div>
              <div className="fl-nw" style={{fontSize: 10.5, color: C.muted}}>{a.mail}</div>
            </div>
            <Code>{a.role}</Code>
            <button style={{background: "transparent", border: 0, cursor: "pointer", display: "flex", padding: 4}}>
              <FI name="x" size={13} color={C.mutedSoft}/>
            </button>
          </div>
        ))}
        <button style={{
          ...btnLine, alignSelf: "flex-start", padding: "5px 14px", fontSize: 12,
          borderStyle: "dashed", background: "transparent",
        }}><FI name="plus" size={13} color={C.inkSoft}/>Add admin</button>
        <div style={{fontSize: 11, color: C.muted, lineHeight: 1.5, marginTop: 2}}>
          Invites expire in 7 days. Until accepted, each user sits at <Mono size={10.5}>status = INVITED</Mono> with no session.
        </div>
      </div>
    </FleetGroup>
  );
}

function Review({blocked}) {
  const lines = [
    {t: "09:41:02", tone: "idle", m: "1/6 catalog   reserve platform.orgs row · BWV-021 · status PROVISIONING"},
    {t: "09:41:02", tone: "idle", m: "2/6 schema    create org_brightwater · run migrations to 0148"},
    {t: "09:41:04", tone: "ok", m: "              74 tables, 118 indexes · read grants on ref"},
    {t: "09:41:09", tone: "ok", m: "3/6 seed      109 rows · problems, templates, working hours"},
    {t: "09:41:10", tone: "ok", m: "4/6 clinic    clinics + addresses written"},
    {t: "09:41:10", tone: "ok", m: "5/6 users     3 Cognito users + directory rows + clinic_members"},
    {t: "09:41:11", tone: "warn", m: "6/6 invite    queued — send blocked until support phone is set"},
  ];
  return (
    <FleetGroup icon="rocket" title="Dry run" caption="Nothing is written until you press Provision" status={blocked ? "partial" : "complete"} count="6 resumable steps" last>
      <div style={{padding: 16}}>
        <div style={{background: C.codeBg, borderRadius: 10, padding: "8px 14px", display: "flex", flexDirection: "column", gap: 6}}>
          {lines.map((l, i) => (
            <div key={i} style={{display: "flex", gap: 10, alignItems: "baseline"}}>
              <Mono size={10.5} color={C.codeDim}>{l.t}</Mono>
              <Mono size={11} color={l.tone === "ok" ? C.codeOk : l.tone === "warn" ? C.codeWarn : C.codeFg}>{l.m}</Mono>
            </div>
          ))}
        </div>
        {blocked > 0 && (
          <div style={{
            marginTop: 12, display: "flex", alignItems: "center", gap: 11, padding: "7px 14px",
            background: alpha(C.terraSoft, "22"), border: `1px solid ${C.line}`, borderLeft: `3px solid ${C.terra}`, borderRadius: 10,
          }}>
            <FI name="alert" size={15} color={C.terra}/>
            <div style={{flex: 1, minWidth: 0, fontSize: 11.5, color: C.inkSoft, lineHeight: 1.5}}>
              <strong style={{color: C.rust}}>{blocked} check failing.</strong> The org will provision, but the owner invite stays queued until a support phone is on file.
            </div>
          </div>
        )}
      </div>
    </FleetGroup>
  );
}

function CreatesCard() {
  const {CREATES} = useProvisioning();
  return (
    <Card>
      <CardHead icon="layers" title="What gets created" caption="On Provision · six resumable steps"/>
      <div style={{padding: "6px 0"}}>
        {CREATES.map(c => (
          <div key={c.t} style={{padding: "5px 12px", display: "flex", gap: 10, alignItems: "baseline"}}>
            <span style={{width: 104, flexShrink: 0}}><Code>{c.t}</Code></span>
            <div style={{minWidth: 0, flex: 1}}>
              <div style={{fontSize: 11.5, color: C.ink, lineHeight: 1.4}}>{c.v}</div>
              <div style={{fontSize: 10, color: C.mutedSoft, marginTop: 1}}>{c.n}</div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function ChecksCard() {
  const {CHECKS} = useProvisioning();
  const bad = CHECKS.filter(c => !c.ok).length;
  return (
    <Card>
      <CardHead icon="shieldCheck" title="Pre-flight checks" caption={bad ? `${bad} failing` : "All clear"}
        right={<Pill tone={bad ? "warn" : "ok"}>{bad ? "Blocked" : "Ready"}</Pill>}/>
      <div style={{padding: "6px 0 6px"}}>
        {CHECKS.map(c => (
          <div key={c.label} style={{display: "flex", alignItems: "flex-start", gap: 9, padding: "5px 12px"}}>
            <span style={{
              width: 15, height: 15, borderRadius: 99, flexShrink: 0, marginTop: 1,
              background: c.ok ? C.sageDark : C.terraSoft,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              {c.ok ? <FI name="check" size={9} color={C.onAccent} stroke={3}/> : <FI name="x" size={9} color={C.rust} stroke={3}/>}
            </span>
            <span style={{fontSize: 11.5, color: c.ok ? C.inkSoft : C.rust, lineHeight: 1.4}}>{c.label}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

function RunCard() {
  return (
    <Card>
      <CardHead icon="clock" title="Run estimate" caption="Median of last 20 provisions"/>
      <div style={{padding: "8px 12px 9px", display: "flex", flexDirection: "column", gap: 10}}>
        {[["Schema + migrations", "38s"], ["Reference seed", "11s"], ["Invites dispatched", "2s"]].map(([k, v]) => (
          <div key={k} style={{display: "flex", alignItems: "center", gap: 10}}>
            <span style={{flex: 1, fontSize: 11.5, color: C.inkSoft}}>{k}</span>
            <Mono size={11.5} color={C.ink} weight={600}>{v}</Mono>
          </div>
        ))}
        <div style={{height: 1, background: C.lineSoft, margin: "2px 0"}}/>
        <div style={{display: "flex", alignItems: "center", gap: 10}}>
          <span style={{flex: 1, fontSize: 11.5, fontWeight: 600}}>Total</span>
          <Mono size={13} color={C.terraInk} weight={700}>~51s</Mono>
        </div>
        <div style={{fontSize: 10.5, color: C.muted, lineHeight: 1.5}}>
          Each step is recorded in the catalog. A failed run resumes from the failed step; Cancel drops the schema and the catalog row, so no partial tenant is left behind.
        </div>
      </div>
    </Card>
  );
}

function GoLiveCard() {
  const {GOLIVE} = useProvisioning();
  const done = GOLIVE.filter(g => g.ok).length;
  return (
    <Card>
      <CardHead icon="flag" title="Go-live checklist" caption="Fernhill Pet Hospital · provisioned is not live"
        right={<Mono size={10.5} color={C.muted}>{done}/{GOLIVE.length}</Mono>}/>
      <div style={{padding: "6px 0 6px"}}>
        {GOLIVE.map(g => (
          <div key={g.label} style={{display: "flex", alignItems: "flex-start", gap: 9, padding: "5px 12px"}}>
            <span style={{
              width: 15, height: 15, borderRadius: 99, flexShrink: 0, marginTop: 1,
              background: g.ok ? C.sageDark : "transparent", border: g.ok ? 0 : `1.5px solid ${C.line}`,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>{g.ok && <FI name="check" size={9} color={C.onAccent} stroke={3}/>}</span>
            <div style={{minWidth: 0, flex: 1}}>
              <div style={{fontSize: 11.5, color: g.ok ? C.inkSoft : C.ink, lineHeight: 1.4}}>{g.label}</div>
              {g.meta && <div style={{fontSize: 10, color: C.mutedSoft, marginTop: 1}}>{g.meta}</div>}
            </div>
          </div>
        ))}
        <div style={{margin: "6px 12px 4px", fontSize: 10.5, color: C.muted, lineHeight: 1.5}}>
          The registry shows an org as Live only when all seven gates are met.
        </div>
      </div>
    </Card>
  );
}

function AddClinicCard() {
  return (
    <Card>
      <CardHead icon="building" title="Adding a clinic?" caption="For an org that already exists"/>
      <div style={{padding: "8px 12px 9px"}}>
        <div style={{fontSize: 11.5, color: C.inkSoft, lineHeight: 1.5}}>
          This wizard creates a new organization and its schema. A new clinic for an existing org is a row in that org's schema, added from its detail page.
        </div>
        <a href="#org-harborview-clinics" style={{...btnLine, padding: "5px 11px", fontSize: 11.5, marginTop: 10, textDecoration: "none"}}>Open Clinics & users<FI name="arrowUR" size={12} color={C.inkSoft}/></a>
      </div>
    </Card>
  );
}

function Footer({step, setStep, blocked}) {
  const pct = (step / STEPS.length) * 100;
  return (
    <div style={{display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap"}}>
      <div style={{display: "flex", alignItems: "center", gap: 8}}>
        <button onClick={() => setStep(s => Math.max(1, s - 1))} style={{...btnLine, opacity: step === 1 ? 0.45 : 1}}>
          <FI name="back" size={13} color={C.inkSoft}/>Back
        </button>
        {step < STEPS.length
          ? <button onClick={() => setStep(s => s + 1)} style={btnInk}>Continue<Kbd>Ctrl ↵</Kbd></button>
          : <button style={{...btnTerra, opacity: blocked ? 0.55 : 1}}><FI name="rocket" size={13} color={C.onAccent}/>Provision organization</button>}
      </div>
      <div style={{display: "flex", alignItems: "center", gap: 12}}>
        <span style={{fontSize: 11, color: C.muted, whiteSpace: "nowrap"}}>Step {step} of {STEPS.length}</span>
        <div style={{width: 120}}><Bar pct={pct} tone={blocked && step === STEPS.length ? "warn" : "ok"}/></div>
      </div>
    </div>
  );
}

export function ProvisioningSample({data}) {
  return <SampleData.Provider value={data}><ProvisioningBody/></SampleData.Provider>;
}

// The design's header buttons. They do nothing: the wizard is a sketch.
export const sampleActions = blocked => (
  <React.Fragment>
    <button style={btnLine}>Save draft</button>
    <button style={btnLine}>Cancel</button>
    <button style={{...btnTerra, opacity: blocked ? 0.55 : 1}}><FI name="rocket" size={13} color={C.onAccent}/>Provision</button>
  </React.Fragment>
);
