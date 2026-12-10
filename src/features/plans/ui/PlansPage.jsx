// PlansPage.jsx — Plans & modules: what each plan includes, what can be bought as an add-on, and the limits.
import React from "react";
import {C, FONT_SANS, FONT_MONO, TONE, useT, FI, Pill, Code, Card, CardHead, ColHead, Bar, Spark, Dot, OrgMark, Mono, btnLine, btnTerra, btnInk, FleetShell, navigate, KpiStrip, FilterChips, SearchBox, RuleList, KvRows, NoteBox, CardFoot, Avatar, Toggle, Meter, CellMeter, Banner, Field, Eyebrow, Rows, OrgCell, Two, Txt, StepList, CodeBlock, SampleNote, Choice, btnSm, btnXs, btnSmDanger, RED, PricingNote} from "../../../shared/ui/index.js";
import {usePlans} from "../application/usePlans.js";
import {cellFor, LIMIT_ROWS} from "../domain/plans.rules.js";
import {inr} from "../../../shared/domain/subscription.js";

const PL_GRID = "minmax(200px,1.8fr) repeat(3, minmax(92px,1fr)) minmax(120px,1fr)";

function PlanCell({cell}) {
  if (cell.kind === "included") {
    return (
      <span aria-label="Included" style={{width: 17, height: 17, borderRadius: 99, background: C.sageDark, display: "inline-flex", alignItems: "center", justifyContent: "center"}}>
        <FI name="check" size={10} color={C.onAccent} stroke={3}/>
      </span>
    );
  }
  if (cell.kind === "addon") return <Code tone="info">add-on</Code>;
  return <Mono size={11} color={C.muted}>—</Mono>;
}

export default function PlansPage() {
  const {plans, modules, TERMS, orgsOn} = usePlans();
  const names = Object.keys(plans);
  return (
    <FleetShell
      active="plans"
      title="Plans & modules"
      caption="A design for later: what a plan could include and what could be bought on top · sample prices"
      updated="Last changed 3 weeks ago by a.menon"
      actions={<React.Fragment>
        <a href="#subscriptions" style={{...btnLine, textDecoration: "none"}}>Subscriptions</a>
        <button style={btnLine}><FI name="edit" size={13} color={C.inkSoft}/>Edit catalog</button>
      </React.Fragment>}
    >
      <PricingNote>Plans, modules, add-ons and grants on this page are a design for later and are not being built now. Every price and limit here is a sample value.</PricingNote>
      <div className="fl-cols">
        <div className="fl-main">
          <Card>
            <CardHead icon="box" title="Modules by plan" caption="A module outside the plan can be an add-on, or granted free for a time"/>
            <div style={{display: "grid", gridTemplateColumns: PL_GRID, gap: 10, padding: "8px 14px", borderBottom: `1px solid ${C.line}`, alignItems: "end"}}>
              <Eyebrow>Module</Eyebrow>
              {names.map(n => (
                <div key={n}>
                  <div style={{fontSize: 12.5, fontWeight: 700}}>{n}</div>
                  <Mono size={11} color={C.inkSoft} weight={600}>{plans[n].price}</Mono>
                  <div style={{fontSize: 10, color: C.muted}}>{orgsOn[n] || 0} orgs shown</div>
                </div>
              ))}
              <Eyebrow>As an add-on</Eyebrow>
            </div>
            {modules.map((m, i) => (
              <div key={m.id} style={{display: "grid", gridTemplateColumns: PL_GRID, gap: 10, alignItems: "center", padding: "6px 14px", borderBottom: `1px solid ${C.lineSoft}`}}>
                <div style={{minWidth: 0}}>
                  <div className="fl-nw" style={{fontSize: 12, fontWeight: 600}}>{m.name}</div>
                  {(m.note || m.flag) && <div className="fl-nw" style={{fontSize: 10.5, color: C.muted}}>{m.note || `Also needs the flag ${m.flag}`}</div>}
                </div>
                {names.map(n => <div key={n}><PlanCell cell={cellFor(m, n)}/></div>)}
                <div>{m.addon ? <Mono size={11} color={C.ink} weight={600}>{inr(m.addon)}{m.unit ? "" : " / month"}</Mono> : <Mono size={11} color={C.muted}>in every plan</Mono>}
                  {m.unit && <div style={{fontSize: 10, color: C.muted}}>{m.unit}, per month</div>}
                </div>
              </div>
            ))}
            {LIMIT_ROWS.map((l, i) => (
              <div key={l.key} style={{display: "grid", gridTemplateColumns: PL_GRID, gap: 10, alignItems: "center", padding: "6px 14px", background: C.cardAlt, borderBottom: i === LIMIT_ROWS.length - 1 ? "none" : `1px solid ${C.lineSoft}`}}>
                <div style={{fontSize: 12, fontWeight: 600}}>{l.label}</div>
                {names.map(n => <Mono key={n} size={11.5} color={C.ink} weight={600}>{plans[n][l.key].toLocaleString("en-IN")}{l.unit || ""}</Mono>)}
                <a href="#usage" style={{fontSize: 11}}>top-ups on Usage</a>
              </div>
            ))}
          </Card>
        </div>

        <div className="fl-rail">
          <Card>
            <CardHead icon="list" title="Entitlement is not a flag" caption="Two switches, two owners"/>
            <RuleList rules={[
              "Entitlement: what the org pays for. Set by plan, add-on or a free grant. Owned by Ops.",
              "Flag: what engineering has rolled out. Owned by Engineers.",
              "A clinic sees a module only when both say yes.",
              "Turning a module off hides it. Its data stays and comes back if the module returns.",
            ]}/>
          </Card>
          <Card>
            <CardHead icon="calendar" title="Subscription terms" caption="Sample values"
              right={<button style={btnXs}>Edit</button>}/>
            <KvRows rows={TERMS}/>
          </Card>
          <Card>
            <CardHead icon="refresh" title="How a change reaches a clinic" caption="No app update needed"/>
            <RuleList rules={[
              "The server works out the org's modules from its subscription.",
              "They travel in the session config at the next sync.",
              "The app hides what is off and shows a lock with the price, for owners only.",
              "The server refuses calls to a module the org does not have.",
            ]}/>
          </Card>
        </div>
      </div>
    </FleetShell>
  );
}
