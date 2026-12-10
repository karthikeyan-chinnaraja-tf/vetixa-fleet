// SubscriptionsPage.jsx — Subscriptions: every org's plan, cycle, add-ons and payment state in one list.
import React from "react";
import {C, FONT_SANS, FONT_MONO, TONE, useT, FI, Pill, Code, Card, CardHead, ColHead, Bar, Spark, Dot, OrgMark, Mono, btnLine, btnTerra, btnInk, FleetShell, navigate, KpiStrip, FilterChips, SearchBox, RuleList, KvRows, NoteBox, CardFoot, Avatar, Toggle, Meter, CellMeter, Banner, Field, Eyebrow, Rows, OrgCell, Two, Txt, StepList, CodeBlock, SampleNote, Choice, btnSm, btnXs, btnSmDanger, RED, PricingNote} from "../../../shared/ui/index.js";
import {useSubscriptions} from "../application/useSubscriptions.js";
import {SUB_STATUS, LIFECYCLE, inr} from "../../../shared/domain/subscription.js";

const SB_GRID = "minmax(160px,1.5fr) 74px minmax(130px,1.2fr) minmax(104px,0.9fr) 76px 104px";

export default function SubscriptionsPage() {
  const {sets, kpis, changes} = useSubscriptions();
  const [filter, setFilter] = React.useState("all");
  return (
    <FleetShell
      active="subscriptions"
      title="Subscriptions"
      caption="Each org's plan, cycle, add-ons and payment state · the state decides what the clinic can do"
      updated="Updated 3 min ago"
      actions={<React.Fragment>
        <a href="#plans" style={{...btnLine, textDecoration: "none"}}>Plans & modules</a>
        <a href="#billing" style={{...btnLine, textDecoration: "none"}}>Invoices</a>
      </React.Fragment>}
    >
      <PricingNote>Plan names, add-ons and the revenue figures here come from the earlier plan design and are sample values. Billing is recorded by hand for now.</PricingNote>
      <KpiStrip items={kpis} min={200}/>
      <div className="fl-cols">
        <div className="fl-main">
          <Card>
            <CardHead icon="calendar" title="Subscriptions" caption="14 of 42 shown"/>
            <FilterChips value={filter} onChange={setFilter} chips={[
              {id: "all", label: "All", n: sets.all.length},
              {id: "active", label: "Active", n: sets.active.length},
              {id: "trial", label: "Trials", n: sets.trial.length},
              {id: "attention", label: "Past due or worse", n: sets.attention.length, accent: true},
            ]}>
              <SearchBox placeholder="Org or plan…"/>
            </FilterChips>
            <Rows grid={SB_GRID} items={sets[filter]} keyOf={s => s.code}
              cols={[{label: "Organization"}, {label: "Cycle"}, {label: "Add-ons"}, {label: "Next invoice"}, {label: "Monthly", right: true}, {label: "State", right: true}]}
              tone={s => (s.status === "suspended" || s.status === "restricted" ? "crit" : s.status === "past_due" ? "warn" : null)}
              cells={s => [
                <a href="#org-harborview-subscription" style={{textDecoration: "none", color: "inherit", minWidth: 0}}><OrgCell {...s.org} sub={`${s.plan} · ${inr(s.price)} list`}/></a>,
                <Txt>{s.cycle}</Txt>,
                s.addonNames.length ? <div style={{display: "flex", gap: 4, flexWrap: "wrap"}}>{s.addonNames.map(n => <Code key={n} tone="info">{n}</Code>)}</div> : <Txt soft>none</Txt>,
                <Mono size={10.5} color={s.daysLate ? C.rust : C.muted}>{s.next}</Mono>,
                <Mono size={11.5} color={s.mrr ? C.ink : C.muted} weight={700}>{s.mrr ? inr(s.mrr) : "—"}</Mono>,
                <Pill tone={s.state.tone} dot={false}>{s.daysLate && s.status === "past_due" ? `${s.daysLate} days late` : s.state.label}</Pill>,
              ]}
              sub={s => (s.change || s.status === "trial" || s.status === "suspended") && (
                <div style={{display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", paddingLeft: 33}}>
                  <span style={{flex: 1, minWidth: 200, fontSize: 11, color: C.inkSoft, lineHeight: 1.4}}>
                    {s.change || (s.status === "trial" ? "No payment method on file yet." : "Suspended by a person after a call to the owner. Data is kept; the owner can still read and export.")}
                  </span>
                  {s.status === "trial" && <button style={btnXs}>Extend trial</button>}
                  {s.status === "suspended" && <button style={btnXs}>Restore access</button>}
                </div>
              )}/>
          </Card>
        </div>

        <div className="fl-rail">
          <Card>
            <CardHead icon="refresh" title="What each state allows" caption="Payment moves an org down this list"/>
            <div style={{padding: "4px 0 6px"}}>
              {LIFECYCLE.map(id => (
                <div key={id} style={{display: "flex", alignItems: "center", gap: 10, padding: "4px 12px"}}>
                  <span style={{width: 86, flexShrink: 0}}><Pill tone={SUB_STATUS[id].tone} dot={false}>{SUB_STATUS[id].label}</Pill></span>
                  <span style={{fontSize: 11.5, color: C.inkSoft, lineHeight: 1.4}}>{SUB_STATUS[id].access}</span>
                </div>
              ))}
            </div>
            <NoteBox>Past due starts the day after the due date. At day 30 SMS and WhatsApp stop and new seats and clinics are blocked; clinical records keep working. Suspension is a manual decision after a call to the owner. Paying lifts the restrictions at once.</NoteBox>
          </Card>
          <Card>
            <CardHead icon="history" title="Recent changes" caption="Plan, cycle and add-on changes"/>
            <div style={{padding: "4px 0"}}>
              {changes.map(c => (
                <div key={c.org} style={{padding: "5px 12px"}}>
                  <div style={{fontSize: 11.5, fontWeight: 600, lineHeight: 1.4}}>{c.what}</div>
                  <div style={{fontSize: 10.5, color: C.muted, lineHeight: 1.4}}>{c.org} · {c.when} · {c.by}</div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </FleetShell>
  );
}
