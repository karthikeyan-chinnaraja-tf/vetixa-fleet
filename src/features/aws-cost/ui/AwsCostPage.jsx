// AwsCostPage.jsx — Cost per org: what each org costs to run against what it pays.
import React from "react";
import {C, FONT_SANS, FONT_MONO, TONE, useT, FI, Pill, Code, Card, CardHead, ColHead, Bar, Spark, Dot, OrgMark, Mono, btnLine, btnTerra, btnInk, FleetShell, navigate, KpiStrip, FilterChips, SearchBox, RuleList, KvRows, NoteBox, CardFoot, Avatar, Toggle, Meter, CellMeter, Banner, Field, Eyebrow, Rows, OrgCell, Two, Txt, StepList, CodeBlock, SampleNote, Choice, btnSm, btnXs, btnSmDanger, RED} from "../../../shared/ui/index.js";
import {useAwsCost} from "../application/useAwsCost.js";
import {COST_PARTS, inr} from "../domain/aws-cost.rules.js";

const CO_GRID = "minmax(150px,1.4fr) repeat(4, 62px) 70px minmax(84px,0.8fr) 78px";

export default function AwsCostPage() {
  const {kpis, sets, services, spend, budget, movers} = useAwsCost();
  const [filter, setFilter] = React.useState("all");
  return (
    <FleetShell
      active="cost"
      title="Cost per org"
      caption="What each org costs to run this month against its plan price · lowest margin first"
      updated="Updated today 06:00 · costs lag by a day"
      actions={<button style={btnLine}><FI name="download" size={13} color={C.inkSoft}/>Export CSV</button>}
    >
      <KpiStrip items={kpis} min={220}/>
      <div className="fl-cols">
        <div className="fl-main">
          <Card>
            <CardHead icon="coin" title="Cost and margin by organization" caption="Month to date, in rupees · 11 of 40 shown"/>
            <FilterChips value={filter} onChange={setFilter} chips={[
              {id: "all", label: "All", n: sets.all.length},
              {id: "thin", label: "Thin or loss", n: sets.thin.length, accent: true},
            ]}/>
            <Rows grid={CO_GRID} gap={8} items={sets[filter]} keyOf={r => r.code}
              cols={[{label: "Organization"}, ...COST_PARTS.map(p => ({label: p.label, right: true})), {label: "Total", right: true}, {label: "Margin"}, {label: "State", right: true}]}
              tone={r => (r.state.tone === "crit" ? "crit" : null)}
              cells={r => [
                <OrgCell code={r.code} color={r.color} name={r.name} sub={`${r.plan} · ${inr(r.price)}`}/>,
                ...COST_PARTS.map(p => <Mono key={p.key} size={10.5} color={p.key === "messages" && r.cost.messages > r.price * 0.4 ? C.rust : C.muted}>{r.cost[p.key].toLocaleString("en-IN")}</Mono>),
                <Mono size={11.5} color={C.ink} weight={700}>{r.total.toLocaleString("en-IN")}</Mono>,
                <div style={{flex: 1, minWidth: 0}}>
                  <div style={{marginBottom: 3}}><Mono size={10.5} color={r.state.tone === "ok" ? C.muted : TONE[r.state.tone].fg} weight={600}>{r.pct}%</Mono></div>
                  <Bar pct={Math.max(0, r.pct)} tone={r.state.tone}/>
                </div>,
                <Pill tone={r.state.tone} dot={false}>{r.state.label}</Pill>,
              ]}/>
            <CardFoot><span>Messages are the cost that moves. Database and API are a share of fixed spend.</span></CardFoot>
          </Card>

          <Card>
            <CardHead icon="server" title="Spend by service" caption={`${inr(spend)} this month`}/>
            <div style={{padding: "8px 14px 10px", display: "flex", flexDirection: "column", gap: 8}}>
              {services.map(s => (
                <div key={s.name} style={{display: "grid", gridTemplateColumns: "minmax(140px,1fr) minmax(120px,1.4fr) 76px", gap: 12, alignItems: "center"}}>
                  <div style={{minWidth: 0}}>
                    <div className="fl-nw" style={{fontSize: 12, fontWeight: 600}}>{s.name}</div>
                    <div className="fl-nw" style={{fontSize: 10.5, color: C.muted}}>{s.note}</div>
                  </div>
                  <Bar pct={(s.amount / services[0].amount) * 100} tone={s.name === "Messaging providers" ? "warn" : "ok"} h={6}/>
                  <div style={{textAlign: "right"}}><Mono size={11.5} color={C.ink} weight={600}>{inr(s.amount)}</Mono></div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="fl-rail">
          <Card>
            <CardHead icon="gauge" title="Budget" caption="AWS Budgets alarm, mirrored"/>
            <KvRows rows={budget}/>
          </Card>
          <Card>
            <CardHead icon="list" title="How cost is shared out" caption="Estimates, good enough to compare orgs"/>
            <RuleList rules={[
              "Messages: counted per org, times the provider's unit price.",
              "Storage: bytes under the org's S3 prefix and in its schema dumps.",
              "API: the org's share of requests in the logs.",
              "Database: the org's share of table size. The instance is one fixed bill.",
            ]}/>
          </Card>
          <Card>
            <CardHead icon="pulse" title="Biggest changes" caption="Against last month"/>
            <div style={{padding: "4px 0"}}>
              {movers.map(m => (
                <div key={m.what} style={{padding: "5px 12px"}}>
                  <div style={{display: "flex", alignItems: "baseline", gap: 8}}>
                    <span style={{flex: 1, fontSize: 11.5, fontWeight: 600}}>{m.what}</span>
                    <Mono size={11.5} color={m.change.startsWith("+") ? C.rust : C.sageDark} weight={700}>{m.change}</Mono>
                  </div>
                  <div style={{fontSize: 10.5, color: C.muted, lineHeight: 1.4}}>{m.why}</div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </FleetShell>
  );
}
