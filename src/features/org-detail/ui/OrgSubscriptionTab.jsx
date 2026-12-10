// OrgSubscriptionTab.jsx — one org's subscription: plan, add-ons, and which modules it has and why.
import React from "react";
import {alpha} from "../../../shared/ui/index.js";
import {C, FONT_SANS, FONT_MONO, TONE, useT, FI, Pill, Code, Card, CardHead, ColHead, Bar, Spark, Dot, OrgMark, Mono, btnLine, btnTerra, btnInk, FleetShell, navigate, KpiStrip, FilterChips, SearchBox, RuleList, KvRows, NoteBox, CardFoot, Avatar, Toggle, Meter, CellMeter, Banner, Field, Eyebrow, Rows, OrgCell, Two, Txt, StepList, CodeBlock, SampleNote, Choice, btnSm, btnXs, btnSmDanger, RED, PricingNote} from "../../../shared/ui/index.js";
import {useOrgSample} from "../application/useOrgDetail.js";
import {SUB_STATUS, LIFECYCLE, inr} from "../../../shared/domain/subscription.js";

const MD_GRID = "minmax(190px,1.7fr) 44px minmax(150px,1.3fr) 110px";
const SOURCE = {plan: "In the plan", addon: "Paid add-on", grant: "Granted free", none: "Not in the plan"};

export function OrgSubscriptionTab() {
  const {ORG, ORG_SUB} = useOrgSample();
  const state = SUB_STATUS[ORG_SUB.status];
  const on = ORG_SUB.modules.filter(m => m.on).length;
  return (
    <>
    <PricingNote>The plan, add-ons and module sources on this tab come from the earlier plan design and are sample values.</PricingNote>
    <div className="fl-cols">
      <div className="fl-main">
        <Card>
          <CardHead icon="calendar" title="Subscription" caption={`${ORG.name} · started ${ORG.created}`}
            right={<div style={{display: "flex", gap: 7, flexWrap: "wrap"}}>
              <button style={btnXs}>Change plan</button>
              <button style={btnXs}>Switch to annual</button>
              <button style={{...btnXs, color: C.rust, border: `1px solid ${alpha(C.red, "55")}`}}>Cancel at period end</button>
            </div>}/>
          <div style={{display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "8px 16px", padding: "9px 14px 10px"}}>
            {[
              ["Plan", `${ORG_SUB.plan} · ${inr(ORG_SUB.planNet)}`], ["Add-ons", inr(ORG_SUB.addonsNet)], ["Monthly, before GST", inr(ORG_SUB.planNet + ORG_SUB.addonsNet)],
              ["Cycle", ORG_SUB.cycle], ["Next invoice", ORG_SUB.next], ["Pays by", "UPI AutoPay"],
            ].map(([k, v]) => (
              <div key={k}><Eyebrow>{k}</Eyebrow><Mono size={12} color={C.ink} weight={600}>{v}</Mono></div>
            ))}
            <div><Eyebrow>State</Eyebrow><Pill tone={state.tone} dot={false}>{state.label}</Pill></div>
            <div><Eyebrow>Clinic can</Eyebrow><span style={{fontSize: 11.5, color: C.inkSoft}}>{state.access}</span></div>
          </div>
        </Card>

        <Card>
          <CardHead icon="box" title="Modules" caption={`${on} of ${ORG_SUB.modules.length} on · the switch changes what this org pays or is granted`}
            right={<a href="#plans" style={btnSm}>Plans & modules<FI name="arrowUR" size={12} color={C.inkSoft}/></a>}/>
          <Rows grid={MD_GRID} items={ORG_SUB.modules} keyOf={m => m.id}
            cols={[{label: "Module"}, {label: "On"}, {label: "Why"}, {label: "", right: true}]}
            tone={m => (m.source === "grant" ? "warn" : null)}
            cells={m => [
              <Two a={m.name} b={m.flag ? `Also needs the flag ${m.flag}` : m.note}/>,
              <Toggle on={m.on} label={m.name}/>,
              <div style={{minWidth: 0}}>
                <div className="fl-nw" style={{fontSize: 11.5, color: m.on ? C.inkSoft : C.muted, fontWeight: m.source === "plan" ? 400 : 600}}>
                  {SOURCE[m.source]}{m.source === "addon" ? ` · ${inr(m.addon)}${m.unit ? " " + m.unit : ""}` : ""}
                </div>
                {m.grant && <div className="fl-nw" style={{fontSize: 10.5, color: C.rust}}>until {m.grant.until} · {m.grant.by} · {m.grant.why}</div>}
                {m.source === "none" && <div className="fl-nw" style={{fontSize: 10.5, color: C.muted}}>{inr(m.addon)} a month as an add-on</div>}
              </div>,
              m.source === "none" ? <span style={{display: "flex", gap: 6}}><button style={btnXs}>Add</button><button style={btnXs}>Grant</button></span>
                : m.source === "addon" ? <button style={btnXs}>Remove</button>
                : m.source === "grant" ? <button style={btnXs}>End grant</button>
                : <Txt soft>with the plan</Txt>,
            ]}/>
          <CardFoot><span>Limits for seats, storage and messages come from the plan. Top-ups are on the Usage tab.</span></CardFoot>
        </Card>
      </div>

      <div className="fl-rail">
        <Card>
          <CardHead icon="refresh" title="If a payment is missed" caption="This org is here now"/>
          <div style={{padding: "4px 0 6px"}}>
            {LIFECYCLE.filter(id => id !== "trial").map(id => {
              const here = id === ORG_SUB.status;
              return (
                <div key={id} style={{display: "flex", alignItems: "center", gap: 10, padding: "4px 12px", background: here ? alpha(C.terraSoft, "22") : "transparent", borderLeft: `3px solid ${here ? C.terra : "transparent"}`}}>
                  <span style={{width: 84, flexShrink: 0}}><Pill tone={SUB_STATUS[id].tone} dot={false}>{SUB_STATUS[id].label}</Pill></span>
                  <span style={{fontSize: 11.5, color: C.inkSoft, lineHeight: 1.4}}>{SUB_STATUS[id].access}</span>
                </div>
              );
            })}
          </div>
          <NoteBox>When a grant or add-on ends, the module is hidden and its data is kept.</NoteBox>
        </Card>
        <Card>
          <CardHead icon="history" title="Changes" caption="Plan, add-ons and grants"/>
          <div style={{padding: "4px 0"}}>
            {ORG_SUB.history.map(h => (
              <div key={h.what} style={{padding: "5px 12px"}}>
                <div style={{fontSize: 11.5, fontWeight: 600, lineHeight: 1.4}}>{h.what}</div>
                <div style={{fontSize: 10.5, color: C.muted}}>{h.when} · {h.by}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
    </>
  );
}
