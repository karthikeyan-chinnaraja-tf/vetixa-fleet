// fleet-orgs.jsx — Module 3: Organizations registry (cross-tenant, lifecycle-first).
import React from "react";
import {alpha} from "../../../shared/ui/index.js";
import {C, FONT_SANS, FONT_MONO, FONT_SERIF, TONE, useT, FI, Pill, Code, Card, CardHead, ColHead, FleetGroup, Bar, Spark, Dot, OrgMark, Mono, Kbd, InspectorRow, btnLine, btnTerra, btnInk, FleetShell, navigate} from "../../../shared/ui/index.js";
import {useOrganizations} from "../application/useOrganizations.js";
import {STATE} from "../domain/organizations.rules.js";

const RGRID = "minmax(150px, 1fr) 112px 60px 30px 40px 72px 44px";

function Organizations() {
  const {REG, TOTAL} = useOrganizations();
  const [filter, setFilter] = React.useState("all");
  const [sel, setSel] = React.useState([]);
  const rows = filter === "all" ? REG : REG.filter(o => o.state === filter);
  const count = k => REG.filter(o => o.state === k).length;
  const chips = [
    {id: "all", label: "All", n: REG.length},
    {id: "live", label: "Live", n: count("live")},
    {id: "provisioning", label: "Onboarding", n: count("provisioning"), accent: true},
    {id: "suspended", label: "Suspended", n: count("suspended"), accent: true},
    {id: "churned", label: "Churned", n: count("churned")},
  ];
  const toggle = c => setSel(s => s.includes(c) ? s.filter(x => x !== c) : [...s, c]);

  return (
    <FleetShell
      active="orgs"
      title="Organizations"
      caption={`${TOTAL} tenants · one Postgres schema each · ap-south-1`}
      updated="Updated 4 min ago"
      actions={<React.Fragment>
        <button style={btnLine}><FI name="download" size={13} color={C.inkSoft}/>Export CSV</button>
        <a href="#provisioning" style={{...btnTerra, textDecoration: "none"}}><FI name="wand" size={13} color={C.onAccent}/>New organization</a>
      </React.Fragment>}
    >
      <Card>
        <div style={{padding: "7px 12px", background: C.cardAlt, borderBottom: `1px solid ${C.line}`, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap"}}>
          {chips.map(c => {
            const on = filter === c.id;
            return <button key={c.id} onClick={() => setFilter(c.id)} style={{
              display: "inline-flex", alignItems: "center", gap: 7, padding: "5px 12px", borderRadius: 999,
              background: on ? C.ink : "transparent", color: on ? C.card : C.inkSoft,
              border: on ? "0" : `1px solid ${C.line}`, fontSize: 11.5, fontWeight: 500,
              cursor: "pointer", fontFamily: FONT_SANS, flexShrink: 0,
            }}>{c.label}
              <span style={{fontFamily: FONT_MONO, fontSize: 10, fontWeight: 700, color: on ? C.card : (c.accent && c.n ? C.rust : C.muted)}}>{c.n}</span>
            </button>;
          })}
          <div style={{marginLeft: "auto", display: "flex", alignItems: "center", gap: 8, padding: "5px 11px", background: C.card, border: `1px solid ${C.line}`, borderRadius: 999, minWidth: 0}}>
            <FI name="search" size={12} color={C.muted}/>
            <span className="fl-nw" style={{fontSize: 11.5, color: C.mutedSoft, minWidth: 0}}>Name, code or schema…</span>
          </div>
        </div>

        {sel.length > 0 && (
          <div style={{
            padding: "6px 14px", background: C.ink, color: C.card,
            display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap",
          }}>
            <span style={{fontSize: 11.5, fontWeight: 600}}>{sel.length} selected</span>
            <div style={{display: "flex", gap: 7, marginLeft: "auto", flexWrap: "wrap"}}>
              {["Assign rollout ring", "Set flags", "Dump schemas to S3"].map(a => (
                <button key={a} style={{
                  padding: "4px 11px", borderRadius: 999, fontSize: 11, fontFamily: FONT_SANS,
                  background: alpha(C.card, "1f"), color: C.card, border: `1px solid ${alpha(C.card, "33")}`, cursor: "pointer",
                }}>{a}</button>
              ))}
              <button onClick={() => setSel([])} style={{
                padding: "4px 11px", borderRadius: 999, fontSize: 11, fontFamily: FONT_SANS,
                background: "transparent", color: C.card, opacity: 0.8, border: 0, cursor: "pointer",
              }}>Clear</button>
            </div>
          </div>
        )}

        <ColHead grid={`20px ${RGRID}`} gap={8} cols={[
          {label: ""}, {label: "Organization"}, {label: "State"}, {label: "Plan"},
          {label: "Cl", right: true}, {label: "Seats", right: true}, {label: "Created"}, {label: "Health", right: true},
        ]}/>

        {rows.map((o, i) => {
          const st = STATE[o.state];
          const checked = sel.includes(o.code);
          return (
            <div key={o.code} style={{
              display: "grid", gridTemplateColumns: `20px ${RGRID}`, gap: 8, alignItems: "center",
              padding: "7px 14px", borderBottom: i === rows.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
              background: checked ? alpha(C.bgDeep, "55") : o.tone === "crit" ? alpha(C.red, "06") : "transparent",
              /* churned orgs are marked by their pill and stay fully readable */
            }}>
              <button onClick={() => toggle(o.code)} role="checkbox" aria-checked={checked} aria-label={`Select ${o.name}`} style={{
                width: 15, height: 15, borderRadius: 4, cursor: "pointer", padding: 0,
                background: checked ? C.sageDark : C.bg, border: `1px solid ${checked ? C.sageDark : C.muted}`,
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>{checked && <FI name="check" size={10} color={C.onAccent} stroke={3}/>}</button>

              <a href="#org-harborview" style={{display: "flex", alignItems: "center", gap: 10, minWidth: 0, textDecoration: "none"}}>
                <OrgMark code={o.code} color={o.color} size={26} radius={7}/>
                <div style={{minWidth: 0}}>
                  <div className="fl-nw" style={{fontSize: 12, fontWeight: 600, color: C.ink}}>{o.name}</div>
                  {o.note
                    ? <div className="fl-nw" style={{fontSize: 10, color: o.tone === "crit" ? C.rust : C.muted}}>{o.note}</div>
                    : <span className="fl-nw" style={{display: "block", minWidth: 0}}><Mono size={10} color={C.mutedSoft}>{o.schema}</Mono></span>}
                </div>
              </a>

              <div><Pill tone={st.tone} pulse={o.state === "provisioning"}>{st.label}</Pill></div>
              <div className="fl-nw" style={{fontSize: 11.5, color: C.inkSoft, minWidth: 0}}>{o.plan === "Provisioning" ? "—" : o.plan}</div>
              <div style={{textAlign: "right"}}><Mono size={11.5}>{o.clinics}</Mono></div>
              <div style={{textAlign: "right"}}><Mono size={11.5}>{o.seats}</Mono></div>
              <div className="fl-nw" style={{minWidth: 0}}><Mono size={10.5} color={C.muted}>{o.created}</Mono></div>
              <div style={{display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 6}}>
                {o.offline > 0 && <FI name="wifiOff" size={12} color={C.rust}/>}
                <Dot tone={o.tone} pulse={o.tone === "crit"}/>
              </div>
            </div>
          );
        })}

        <div style={{
          padding: "6px 14px", background: C.cardAlt, borderTop: `1px solid ${C.line}`,
          display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, flexWrap: "wrap",
        }}>
          <span style={{fontSize: 11, color: C.muted}}>Showing {rows.length} of {TOTAL} organizations</span>
          <span style={{fontSize: 11, color: C.muted}}>Read from the tenant catalog · <Mono size={10.5}>platform.orgs</Mono> · an org is Live once its go-live checklist is complete</span>
        </div>
      </Card>
    </FleetShell>
  );
}

export default Organizations;
