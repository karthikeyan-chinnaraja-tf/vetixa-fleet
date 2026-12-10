// UsagePage.jsx — Usage & quotas across the fleet. Billing is not built; this page only measures and limits.
import React from "react";
import {alpha} from "../../../shared/ui/index.js";
import {C, FONT_SANS, FONT_MONO, TONE, useT, FI, Pill, Code, Card, CardHead, ColHead, Bar, Spark, Dot, OrgMark, Mono, btnLine, btnTerra, btnInk, FleetShell, navigate, KpiStrip, FilterChips, SearchBox, RuleList, KvRows, NoteBox, CardFoot, Avatar, Toggle, Meter, CellMeter, Banner, Field, Eyebrow, btnSm, btnXs, btnSmDanger, RED, PricingNote} from "../../../shared/ui/index.js";
import {useUsage} from "../application/useUsage.js";
import {METERS} from "../domain/usage.rules.js";

const US_GRID = "minmax(150px,1.5fr) repeat(4, minmax(76px,1fr)) 96px";

export default function UsagePage() {
  const {kpis, sets, topups, plans} = useUsage();
  const [filter, setFilter] = React.useState("all");
  const rows = sets[filter];
  return (
    <FleetShell
      active="usage"
      title="Usage & quotas"
      caption="Measured against each org's plan · soft limits · invoices are on Billing & payments"
      updated="Updated 12 min ago"
      actions={<React.Fragment>
        <button style={btnLine}><FI name="download" size={13} color={C.inkSoft}/>Export CSV</button>
        <button style={btnInk}><FI name="refresh" size={13} color={C.card}/>Refresh</button>
      </React.Fragment>}
    >
      <PricingNote>The limits here are measured against the earlier plan design and are sample values. Quotas stay soft limits: clinical work is never blocked.</PricingNote>
      <KpiStrip items={kpis}/>
      <div className="fl-cols">
        <div className="fl-main">
          <Card>
            <CardHead icon="gauge" title="Usage by organization" caption="11 of 40 orgs shown"
              right={<a href="#billing" style={btnSm}>Billing<FI name="arrowUR" size={12} color={C.inkSoft}/></a>}/>
            <FilterChips value={filter} onChange={setFilter} chips={[
              {id: "all", label: "All", n: sets.all.length},
              {id: "warn", label: "Near limit", n: sets.warn.length, accent: true},
              {id: "crit", label: "Over limit", n: sets.crit.length, accent: true},
            ]}>
              <SearchBox placeholder="Name or plan…"/>
            </FilterChips>
            <ColHead grid={US_GRID} gap={12} cols={[
              {label: "Organization"}, ...METERS.map(m => ({label: m.label})), {label: "State", right: true},
            ]}/>
            {rows.map((o, i) => (
              <div key={o.code} style={{
                display: "grid", gridTemplateColumns: US_GRID, gap: 12, alignItems: "center", padding: "7px 14px",
                borderBottom: i === rows.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
                background: o.state.tone === "crit" ? alpha(C.red, "06") : "transparent",
              }}>
                <a href="#org-harborview-usage" style={{display: "flex", alignItems: "center", gap: 10, minWidth: 0, textDecoration: "none"}}>
                  <OrgMark code={o.code} color={o.color} size={26} radius={7}/>
                  <div style={{minWidth: 0}}>
                    <div className="fl-nw" style={{fontSize: 12, fontWeight: 600, color: C.ink}}>{o.name}</div>
                    <div className="fl-nw" style={{fontSize: 10.5, color: C.muted}}>{o.plan}</div>
                  </div>
                </a>
                {METERS.map(m => <CellMeter key={m.key} used={o.used[m.key]} cap={o.limits[m.key]} tone={o.tones[m.key]}/>)}
                <div style={{display: "flex", justifyContent: "flex-end"}}><Pill tone={o.state.tone} dot={false}>{o.state.label}</Pill></div>
              </div>
            ))}
            <CardFoot>
              <span>Seats and storage are counted nightly. Message counts update as jobs are sent.</span>
            </CardFoot>
          </Card>
        </div>

        <div className="fl-rail">
          <Card>
            <CardHead icon="tag" title="Plans" caption="Monthly limits"/>
            {Object.entries(plans).map(([name, p], i, all) => (
              <div key={name} style={{padding: "6px 12px", borderBottom: i === all.length - 1 ? "none" : `1px solid ${C.lineSoft}`}}>
                <div style={{display: "flex", alignItems: "baseline", gap: 8}}>
                  <span style={{flex: 1, fontSize: 12.5, fontWeight: 600}}>{name}</span>
                  <Mono size={12} color={C.ink} weight={700}>{p.price}</Mono>
                </div>
                <div style={{fontSize: 10.5, color: C.muted, marginTop: 3, lineHeight: 1.5}}>
                  {p.seats} seats · {p.storage} GB · {p.sms.toLocaleString()} SMS · {p.wa.toLocaleString()} WhatsApp
                </div>
              </div>
            ))}
          </Card>
          <Card>
            <CardHead icon="list" title="What happens at the limit" caption="Clinical work is never blocked"/>
            <RuleList rules={[
              "80%: the owner is emailed and the org shows here as near its limit.",
              "100%: admins see a banner in the clinic app.",
              "110%: outbound messages pause and new uploads are refused.",
              "During a trial nothing is enforced, but alerts still fire.",
            ]}/>
          </Card>
          <Card>
            <CardHead icon="plus" title="Top-ups and overrides" caption="Temporary, each with an end date"/>
            <div style={{padding: "4px 0"}}>
              {topups.map(t => (
                <div key={t.org} style={{padding: "5px 12px"}}>
                  <div style={{fontSize: 11.5, fontWeight: 600}}>{t.what}</div>
                  <div style={{fontSize: 10.5, color: C.muted, marginTop: 2, lineHeight: 1.4}}>{t.org} · by {t.by} · until {t.until}</div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </FleetShell>
  );
}
