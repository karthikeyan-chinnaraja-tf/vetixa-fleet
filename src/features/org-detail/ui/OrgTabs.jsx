// OrgTabs.jsx — the five tabs beside Overview on Organization detail.
import React from "react";
import {alpha} from "../../../shared/ui/index.js";
import {C, FONT_SANS, FONT_MONO, TONE, useT, FI, Pill, Code, Card, CardHead, ColHead, Bar, Spark, Dot, OrgMark, Mono, btnLine, btnTerra, btnInk, FleetShell, navigate, KpiStrip, FilterChips, SearchBox, RuleList, KvRows, NoteBox, CardFoot, Avatar, Toggle, Meter, CellMeter, Banner, Field, Eyebrow, btnSm, btnXs, btnSmDanger, RED} from "../../../shared/ui/index.js";
import {useOrgDetail} from "../application/useOrgDetail.js";
import {flagOverridden, userTone} from "../domain/org-detail.rules.js";
import {quotaTone} from "../../../shared/domain/quota.js";

const CL_GRID = "minmax(140px,1.5fr) 74px minmax(130px,1.2fr) 46px 58px 92px";
const US_GRID = "minmax(160px,1.6fr) 104px 72px 84px minmax(110px,1fr)";
const DV_GRID = "minmax(120px,1.5fr) minmax(96px,1.1fr) 52px minmax(82px,0.9fr) 58px 50px 92px";
const QU_GRID = "minmax(130px,1.4fr) 84px 52px 60px 46px";
const FL_GRID = "minmax(150px,1.6fr) 54px 64px minmax(130px,1.3fr) 104px";
const AU_GRID = "74px 92px minmax(120px,1fr) minmax(150px,1.5fr) 62px";

// ---------------- Clinics & users ----------------
export function ClinicsUsersTab() {
  const {ORG, ORG_CLINICS, ORG_USERS} = useOrgDetail();
  const [adding, setAdding] = React.useState(true);
  return (
    <div className="fl-cols">
      <div className="fl-main">
        <Card>
          <CardHead icon="building" title="Clinics" caption={`${ORG_CLINICS.length} clinics · rows in ${ORG.schema}.clinics`}
            right={<button style={btnSm} onClick={() => setAdding(true)}><FI name="plus" size={12} color={C.inkSoft}/>Add clinic</button>}/>
          <ColHead grid={CL_GRID} gap={10} cols={[
            {label: "Clinic"}, {label: "Code"}, {label: "GSTIN"}, {label: "Staff", right: true}, {label: "Devices", right: true}, {label: "State", right: true},
          ]}/>
          {ORG_CLINICS.map((c, i) => (
            <div key={c.code} style={{
              display: "grid", gridTemplateColumns: CL_GRID, gap: 10, alignItems: "center", padding: "8px 14px",
              borderBottom: i === ORG_CLINICS.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
            }}>
              <div style={{minWidth: 0}}>
                <div className="fl-nw" style={{fontSize: 12.5, fontWeight: 600}}>{c.name}</div>
                <Mono size={10} color={C.muted}>{c.tz}</Mono>
              </div>
              <div><Code>{c.code}</Code></div>
              <div className="fl-nw" style={{minWidth: 0}}><Mono size={10.5} color={C.inkSoft}>{c.gstin}</Mono></div>
              <div style={{textAlign: "right"}}><Mono size={12}>{c.staff}</Mono></div>
              <div style={{textAlign: "right"}}><Mono size={12}>{c.devices}</Mono></div>
              <div style={{display: "flex", justifyContent: "flex-end"}}><Pill tone={c.tone}>{c.state}</Pill></div>
            </div>
          ))}
        </Card>

        <Card>
          <CardHead icon="users" title="Users" caption="Directory rows in platform.users · roles in this org's clinic_members"
            right={<button style={btnSm}><FI name="plus" size={12} color={C.inkSoft}/>Invite user</button>}/>
          <ColHead grid={US_GRID} gap={10} cols={[
            {label: "User"}, {label: "Role"}, {label: "Clinics"}, {label: "Status"}, {label: "Last seen"},
          ]}/>
          {ORG_USERS.map((u, i) => (
            <div key={u.mail} style={{
              display: "grid", gridTemplateColumns: US_GRID, gap: 10, alignItems: "center", padding: "6px 14px",
              borderBottom: i === ORG_USERS.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
            }}>
              <div style={{display: "flex", alignItems: "center", gap: 10, minWidth: 0}}>
                <Avatar name={u.name}/>
                <div style={{minWidth: 0}}>
                  <div className="fl-nw" style={{fontSize: 12, fontWeight: 600}}>{u.name}</div>
                  <div className="fl-nw" style={{fontSize: 10.5, color: C.muted}}>{u.mail}</div>
                </div>
              </div>
              <div><Code>{u.role}</Code></div>
              <div className="fl-nw" style={{fontSize: 11.5, color: C.inkSoft}}>{u.clinics}</div>
              <div><Pill tone={userTone(u)} dot={false}>{u.status}</Pill></div>
              <div style={{display: "flex", alignItems: "center", gap: 8, minWidth: 0}}>
                <span className="fl-nw" style={{flex: 1, minWidth: 0}}><Mono size={10.5} color={C.muted}>{u.last}</Mono></span>
                {u.status === "INVITED" && <button style={btnXs}>Resend</button>}
              </div>
            </div>
          ))}
          <CardFoot>
            <span>Roles are per clinic. The same person can hold different roles in each one.</span>
          </CardFoot>
        </Card>
      </div>

      <div className="fl-rail">
        {adding ? <AddClinicCard onClose={() => setAdding(false)}/> : (
          <Card>
            <CardHead icon="building" title="Add a clinic" caption="A row in this org's schema"/>
            <div style={{padding: "8px 12px 9px"}}>
              <div style={{fontSize: 11.5, color: C.inkSoft, lineHeight: 1.5}}>A new clinic needs no new schema and no migration.</div>
              <button style={{...btnSm, marginTop: 10}} onClick={() => setAdding(true)}>Start</button>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

function AddClinicCard({onClose}) {
  const {ORG} = useOrgDetail();
  const creates = [
    ["clinics", "1 row, with its own GSTIN"],
    ["addresses", "1 row"],
    ["clinic_members", "owner and admins, same roles"],
    ["copied setup", "services, price list, working hours"],
  ];
  return (
    <Card>
      <CardHead icon="building" title="Add a clinic" caption={`Into ${ORG.schema} · no new schema, no migration`}
        right={<button aria-label="Close" onClick={onClose} style={{background: "transparent", border: 0, cursor: "pointer", display: "flex", padding: 4}}><FI name="x" size={13} color={C.muted}/></button>}/>
      <div style={{padding: "9px 12px 10px", display: "flex", flexDirection: "column", gap: 12}}>
        <Field id="ac-name" label="Clinic name · required" placeholder="Harborview West"/>
        <Field id="ac-code" label="Clinic code" value="HPC-03" readOnly tail={<Code>auto</Code>}/>
        <Field id="ac-gstin" label="GSTIN" value="29AAHCH1204L1Z3" tail={<Code>from org</Code>} hint="Change it if this clinic is registered in another state."/>
        <Field id="ac-tz" label="Time zone" value="Asia/Kolkata"/>
        <Field id="ac-addr" label="Address · required" placeholder="Search or enter address"/>
        <Field id="ac-copy" label="Copy setup from" value="Harborview Central" readOnly tail={<FI name="chevDown" size={13} color={C.muted}/>}/>
        <div>
          <Eyebrow style={{marginBottom: 6}}>What gets created</Eyebrow>
          {creates.map(([t, n]) => (
            <div key={t} style={{display: "flex", alignItems: "baseline", gap: 10, padding: "4px 0"}}>
              <span style={{width: 100, flexShrink: 0}}><Code>{t}</Code></span>
              <span style={{fontSize: 11, color: C.inkSoft, lineHeight: 1.4}}>{n}</span>
            </div>
          ))}
        </div>
        <div style={{display: "flex", gap: 8}}>
          <button style={{...btnTerra, flex: 1, justifyContent: "center"}}>Create clinic</button>
          <button style={btnLine} onClick={onClose}>Cancel</button>
        </div>
        <div style={{fontSize: 10.5, color: C.muted, lineHeight: 1.5}}>Existing devices see the clinic after their next sync. Its first device still has to bootstrap.</div>
      </div>
    </Card>
  );
}

// ---------------- Devices & sync ----------------
export function DevicesSyncTab() {
  const {ORG, ORG_DEVICES, ORG_QUEUES, ORG_ERRORS} = useOrgDetail();
  const kpis = [
    {label: "Devices", value: "11", sub: "across 2 clinics", tone: "idle"},
    {label: "Failing", value: "3", sub: "rejected pushes", tone: "crit", pulse: true},
    {label: "Unsynced changes", value: "1,204", sub: "oldest 3h 12m", tone: "crit"},
    {label: "On latest app", value: "7", sub: "of 11 · latest 5.2.1", tone: "warn"},
  ];
  return (
    <React.Fragment>
      <KpiStrip items={kpis}/>
      <div className="fl-cols">
        <div className="fl-main">
          <Card>
            <CardHead icon="monitor" title="Devices" caption="Heartbeat from each clinic app · 5 of 11 shown"
              right={<button style={btnSm}>Request sync on all</button>}/>
            <ColHead grid={DV_GRID} gap={10} cols={[
              {label: "Device"}, {label: "Clinic"}, {label: "App"}, {label: "Last sync"},
              {label: "Pending", right: true}, {label: "Failed", right: true}, {label: "State", right: true},
            ]}/>
            {ORG_DEVICES.map((d, i) => (
              <div key={d.id} style={{
                borderBottom: i === ORG_DEVICES.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
                background: d.tone === "crit" ? alpha(C.red, "06") : "transparent",
              }}>
                <div style={{display: "grid", gridTemplateColumns: DV_GRID, gap: 10, alignItems: "center", padding: `7px 14px ${d.reason ? 3 : 7}px`}}>
                  <div style={{minWidth: 0}}>
                    <div className="fl-nw" style={{fontSize: 12, fontWeight: 600}}>{d.name}</div>
                    <span className="fl-nw" style={{display: "block", minWidth: 0}}><Mono size={10} color={C.muted}>{d.id} · {d.os}</Mono></span>
                  </div>
                  <div className="fl-nw" style={{fontSize: 11.5, color: C.inkSoft, minWidth: 0}}>{d.clinic}</div>
                  <div><Code tone={d.app === "5.2.1" ? undefined : "warn"}>{d.app}</Code></div>
                  <div className="fl-nw" style={{minWidth: 0}}><Mono size={11} color={d.tone === "ok" ? C.muted : TONE[d.tone].fg}>{d.lastSync}</Mono></div>
                  <div style={{textAlign: "right"}}><Mono size={12} color={d.pending > 200 ? RED : d.pending ? C.rust : C.muted} weight={600}>{d.pending}</Mono></div>
                  <div style={{textAlign: "right"}}><Mono size={11.5} color={d.failed ? C.rust : C.muted}>{d.failed}</Mono></div>
                  <div style={{display: "flex", justifyContent: "flex-end"}}><Pill tone={d.tone} pulse={d.tone === "crit"}>{d.state}</Pill></div>
                </div>
                {d.reason && (
                  <div style={{display: "flex", alignItems: "center", gap: 8, padding: "0 14px 6px", flexWrap: "wrap"}}>
                    <Code tone={d.tone}>{d.reason}</Code>
                    <div style={{marginLeft: "auto", display: "flex", gap: 7}}>
                      <button style={btnXs}>Request sync</button>
                      <button style={btnXs}>Re-bootstrap</button>
                      <button style={{...btnXs, color: C.rust, border: `1px solid ${alpha(C.red, "55")}`}}>Revoke</button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </Card>

          <Card>
            <CardHead icon="server" title="Server queues for this org" caption={`Rows and jobs that belong to ${ORG.schema}`}/>
            <ColHead grid={QU_GRID} gap={10} cols={[{label: "Stage"}, {label: "Kind"}, {label: "Depth", right: true}, {label: "Oldest"}, {label: "Dead", right: true}]}/>
            {ORG_QUEUES.map((q, i) => (
              <div key={q.name} style={{
                display: "grid", gridTemplateColumns: QU_GRID, gap: 10, alignItems: "center", padding: "7px 14px",
                borderBottom: i === ORG_QUEUES.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
              }}>
                <div style={{display: "flex", alignItems: "center", gap: 8, minWidth: 0}}>
                  <Dot tone={q.tone} size={6}/>
                  <span className="fl-nw" style={{minWidth: 0}}><Mono size={11.5} color={C.ink} weight={600}>{q.name}</Mono></span>
                </div>
                <div><Code>{q.kind}</Code></div>
                <div style={{textAlign: "right"}}><Mono size={12} color={C.inkSoft} weight={600}>{q.depth}</Mono></div>
                <div><Mono size={11} color={C.muted}>{q.oldest}</Mono></div>
                <div style={{textAlign: "right"}}><Mono size={11.5} color={q.dead ? RED : C.muted} weight={q.dead ? 700 : 500}>{q.dead}</Mono></div>
              </div>
            ))}
          </Card>
        </div>

        <div className="fl-rail">
          <Card>
            <CardHead icon="alert" title="Why pushes are rejected" caption="This org · last 24h"/>
            <div style={{padding: "6px 0 5px"}}>
              {ORG_ERRORS.map(e => (
                <div key={e.code} style={{padding: "5px 12px"}}>
                  <div style={{display: "flex", alignItems: "center", gap: 8}}>
                    <span className="fl-nw" style={{flex: 1, minWidth: 0}}><Mono size={10.5} color={C.ink} weight={600}>{e.code}</Mono></span>
                    <Mono size={12} color={TONE[e.tone].fg} weight={700}>{e.n}</Mono>
                  </div>
                  <div style={{fontSize: 10.5, color: C.muted, marginTop: 4, lineHeight: 1.4}}>{e.hint}</div>
                </div>
              ))}
            </div>
            <NoteBox>Likely cause: the schema is at 0145 while 8 devices run v5.2.1, which expects 0147. <a href="#releases">Open the migration</a>.</NoteBox>
          </Card>
        </div>
      </div>
    </React.Fragment>
  );
}

// ---------------- Flags ----------------
export function OrgFlagsTab() {
  const {FLAGS} = useOrgDetail();
  return (
    <div className="fl-cols">
      <div className="fl-main">
        <Card>
          <CardHead icon="flag" title="Feature flags for this org" caption={`${FLAGS.filter(flagOverridden).length} overrides · everything else follows the default or the ring`}
            right={<a href="#flags" style={btnSm}>All flags<FI name="arrowUR" size={12} color={C.inkSoft}/></a>}/>
          <ColHead grid={FL_GRID} gap={10} cols={[{label: "Flag"}, {label: "Value"}, {label: "Default"}, {label: "Source"}, {label: "", right: true}]}/>
          {FLAGS.map((f, i) => {
            const over = flagOverridden(f);
            return (
              <div key={f.name} style={{
                display: "grid", gridTemplateColumns: FL_GRID, gap: 10, alignItems: "center", padding: "7px 14px 7px 11px",
                borderBottom: i === FLAGS.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
                borderLeft: `3px solid ${over ? C.terra : "transparent"}`, background: over ? alpha(C.terraSoft, "18") : "transparent",
              }}>
                <span className="fl-nw" style={{minWidth: 0}}><Mono size={11.5} color={C.ink} weight={600}>{f.name}</Mono></span>
                <Toggle on={f.state === "on"} label={f.name}/>
                <div><Code>{f.def}</Code></div>
                <div className="fl-nw" style={{fontSize: 11, color: over ? C.inkSoft : C.muted, minWidth: 0}}>{over ? `Override · ${f.by} · ${f.when}` : "Default"}</div>
                <div style={{display: "flex", justifyContent: "flex-end"}}>{over && <button style={btnXs}>Clear override</button>}</div>
              </div>
            );
          })}
        </Card>
      </div>
      <div className="fl-rail">
        <Card>
          <CardHead icon="list" title="How a value is decided" caption="First match wins"/>
          <RuleList rules={[
            "An override on this org.",
            "The org's rollout ring, if the flag is rolling out by ring.",
            "The flag's default.",
            "Devices get the result in their session config at the next sync. Offline devices keep the last value.",
          ]}/>
        </Card>
      </div>
    </div>
  );
}

// ---------------- Usage ----------------
export function OrgUsageTab() {
  const {ORG, QUOTAS, ORG_TRENDS, ORG_TOPUPS} = useOrgDetail();
  return (
    <div className="fl-cols">
      <div className="fl-main">
        <div style={{display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12}}>
          {QUOTAS.map(q => {
            const tone = quotaTone(q.used, q.cap);
            return (
              <Card key={q.label} pad="9px 12px 10px">
                <Meter label={q.label} used={q.used} cap={q.cap} unit={q.unit} tone={tone} h={6}/>
                <div style={{display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12, marginTop: 14}}>
                  <div>
                    <Eyebrow>Last 6 months</Eyebrow>
                    <div style={{fontSize: 10.5, color: C.muted, marginTop: 3}}>{Math.round((q.used / q.cap) * 100)}% of the plan limit</div>
                  </div>
                  <Spark data={ORG_TRENDS[q.label] || [1, 1]} tone={tone} w={110} h={28}/>
                </div>
              </Card>
            );
          })}
        </div>
        <Card>
          <CardHead icon="list" title="What happens at the limit" caption="Soft limits · clinical work is never blocked"/>
          <RuleList rules={[
            "At 80%, the owner gets an email and Fleet shows the org as near its limit.",
            "At 100%, the clinic app shows a banner to admins.",
            "At 110%, outbound messages pause and new uploads are refused. Visits, prescriptions and billing keep working.",
          ]}/>
        </Card>
      </div>
      <div className="fl-rail">
        <Card>
          <CardHead icon="coin" title="Plan" caption="Last invoice: due 15 Dec"
            right={<a href="#org-harborview-subscription" style={btnXs}>Subscription</a>}/>
          <KvRows rows={[["Plan", ORG.plan], ["Billing cycle", "Monthly · INR"], ["Contract start", ORG.created], ["Trial", "ended"]]}/>
        </Card>
        <Card>
          <CardHead icon="plus" title="Top-ups and overrides" caption="Temporary, with an end date"
            right={<button style={btnXs}>Add</button>}/>
          {ORG_TOPUPS.map(t => (
            <div key={t.what} style={{padding: "6px 12px"}}>
              <div style={{fontSize: 12, fontWeight: 600}}>{t.what}</div>
              <div style={{fontSize: 10.5, color: C.muted, marginTop: 2, lineHeight: 1.4}}>{t.why} · by {t.by} · until {t.until}</div>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

// ---------------- Audit ----------------
export function OrgAuditTab() {
  const {ORG, ORG_SESSIONS, ORG_AUDIT, ORG_ACCESS} = useOrgDetail();
  return (
    <div className="fl-cols">
      <div className="fl-main">
        <Card>
          <CardHead icon="key" title="Support sessions" caption="Fleet staff who opened this org · read-only"
            right={<a href="#audit" style={btnSm}>Start a session</a>}/>
          {ORG_SESSIONS.map((s, i) => (
            <div key={i} style={{display: "flex", alignItems: "center", gap: 12, padding: "7px 14px", flexWrap: "wrap", borderLeft: `3px solid ${s.state === "active" ? C.terra : "transparent"}`}}>
              <Avatar name={s.who.replace(".", " ")}/>
              <div style={{flex: "1 1 220px", minWidth: 0}}>
                <div style={{fontSize: 12, fontWeight: 600}}>{s.reason}</div>
                <div style={{marginTop: 2}}><Mono size={10.5} color={C.muted}>{s.who} · {s.mode} · started {s.started} · {s.reads} rows read</Mono></div>
              </div>
              <Pill tone={s.state === "active" ? "warn" : "idle"} dot={false}>{s.state === "active" ? `Ends ${s.expires}` : "Ended"}</Pill>
            </div>
          ))}
        </Card>
        <Card>
          <CardHead icon="history" title="Fleet actions on this org" caption={`Entries whose target is ${ORG.schema}`}/>
          <ColHead grid={AU_GRID} gap={10} cols={[{label: "When"}, {label: "Actor"}, {label: "Action"}, {label: "Target"}, {label: "Result", right: true}]}/>
          {ORG_AUDIT.map((a, i) => (
            <div key={i} style={{
              display: "grid", gridTemplateColumns: AU_GRID, gap: 10, alignItems: "center", padding: "6px 14px",
              borderBottom: i === ORG_AUDIT.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
            }}>
              <div className="fl-nw"><Mono size={10.5} color={C.muted}>{a.t}</Mono></div>
              <div className="fl-nw" style={{minWidth: 0}}><Mono size={11} color={a.who === "system" ? C.muted : C.ink} weight={600}>{a.who}</Mono></div>
              <div className="fl-nw" style={{minWidth: 0}}><Mono size={11} color={C.inkSoft}>{a.action}</Mono></div>
              <div className="fl-nw" style={{fontSize: 11.5, color: C.inkSoft, minWidth: 0}}>{a.target}</div>
              <div style={{display: "flex", justifyContent: "flex-end"}}><Pill tone={a.result === "ok" ? "ok" : "crit"} dot={false}>{a.result}</Pill></div>
            </div>
          ))}
          <CardFoot><span>The clinic's own audit log lives in its schema and is not shown here.</span></CardFoot>
        </Card>
      </div>
      <div className="fl-rail">
        <Card>
          <CardHead icon="shield" title="Data access" caption="From data_access_logs in this schema"/>
          <KvRows rows={ORG_ACCESS}/>
          <NoteBox>The org owner sees the same list of support sessions inside the clinic app.</NoteBox>
        </Card>
      </div>
    </div>
  );
}
