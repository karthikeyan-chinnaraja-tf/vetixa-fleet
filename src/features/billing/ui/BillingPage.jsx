// BillingPage.jsx — Billing & payments: this month's invoices, who has not paid, and recording offline payments.
import React from "react";
import {alpha} from "../../../shared/ui/index.js";
import {C, FONT_SANS, FONT_MONO, TONE, useT, FI, Pill, Code, Card, CardHead, ColHead, Bar, Spark, Dot, OrgMark, Mono, btnLine, btnTerra, btnInk, FleetShell, navigate, KpiStrip, FilterChips, SearchBox, RuleList, KvRows, NoteBox, CardFoot, Avatar, Toggle, Meter, CellMeter, Banner, Field, Eyebrow, btnSm, btnXs, btnSmDanger, RED, PricingNote} from "../../../shared/ui/index.js";
import {useBilling} from "../application/useBilling.js";
import {inr, DUNNING} from "../domain/billing.rules.js";

const BL_GRID = "minmax(150px,1.5fr) 104px 80px minmax(92px,0.9fr) 58px 104px";
const METHODS = ["UPI", "Bank transfer", "Cheque", "Cash"];

export default function BillingPage() {
  const {rows, sets, kpis, upcoming} = useBilling();
  const [filter, setFilter] = React.useState("all");
  const [method, setMethod] = React.useState("Bank transfer");
  const list = sets[filter];
  return (
    <FleetShell
      active="billing"
      title="Billing & payments"
      caption="One invoice per org per cycle · raised in the accounting tool · payments recorded here by hand"
      updated="Updated 3 min ago"
      actions={<React.Fragment>
        <button style={btnLine}><FI name="download" size={13} color={C.inkSoft}/>Export for accounts</button>
        <button style={btnTerra}><FI name="plus" size={13} color={C.onAccent}/>Record payment</button>
      </React.Fragment>}
    >
      <PricingNote>Invoices are raised in the accounting tool and payment status is recorded here by hand; collection through a payment provider is future scope. Amounts and plan names here are sample values.</PricingNote>
      <KpiStrip items={kpis} min={170}/>
      <div className="fl-cols">
        <div className="fl-main">
          <Card>
            <CardHead icon="coin" title="Invoices · December 2026" caption="Plan and add-ons plus 18% GST · 12 of 41 shown"
              right={<a href="#subscriptions" style={btnSm}>Subscriptions<FI name="arrowUR" size={12} color={C.inkSoft}/></a>}/>
            <FilterChips value={filter} onChange={setFilter} chips={[
              {id: "all", label: "All", n: sets.all.length},
              {id: "overdue", label: "Overdue", n: sets.overdue.length, accent: true},
              {id: "failed", label: "Debit failed", n: sets.failed.length, accent: true},
              {id: "due", label: "Due", n: sets.due.length},
              {id: "paid", label: "Paid", n: sets.paid.length},
            ]}>
              <SearchBox placeholder="Org or invoice no…"/>
            </FilterChips>
            <ColHead grid={BL_GRID} gap={10} cols={[
              {label: "Organization"}, {label: "Invoice"}, {label: "Amount", right: true}, {label: "Method"}, {label: "Due"}, {label: "State", right: true},
            ]}/>
            {list.map((v, i) => (
              <div key={v.no} style={{
                borderBottom: i === list.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
                borderLeft: `3px solid ${v.status === "overdue" ? C.red : v.status === "failed" ? C.terra : "transparent"}`,
                background: v.status === "overdue" ? alpha(C.red, "06") : "transparent",
              }}>
                <div style={{display: "grid", gridTemplateColumns: BL_GRID, gap: 10, alignItems: "center", padding: `6px 14px ${v.daysLate ? 2 : 6}px 11px`}}>
                  <div style={{display: "flex", alignItems: "center", gap: 10, minWidth: 0}}>
                    <OrgMark code={v.code} color={v.color} size={24} radius={6}/>
                    <div style={{minWidth: 0}}>
                      <div className="fl-nw" style={{fontSize: 12, fontWeight: 600}}>{v.name}</div>
                      <div className="fl-nw" style={{fontSize: 10.5, color: C.muted}}>{v.plan}{v.addons.length ? ` + ${v.addons.length} add-on` : ""}{v.cycle === "Annual" ? " · annual" : ""} · {inr(v.net)} + GST</div>
                    </div>
                  </div>
                  <span className="fl-nw"><Mono size={10.5} color={C.muted}>{v.no}</Mono></span>
                  <div style={{textAlign: "right"}}><Mono size={12} color={v.status === "overdue" ? RED : C.ink} weight={700}>{inr(v.amount)}</Mono></div>
                  <div className="fl-nw" style={{fontSize: 11.5, color: C.inkSoft, minWidth: 0}}>{v.method}</div>
                  <div className="fl-nw"><Mono size={11} color={v.daysLate ? C.rust : C.muted}>{v.due}</Mono></div>
                  <div style={{display: "flex", justifyContent: "flex-end"}}><Pill tone={v.state.tone} dot={false}>{v.daysLate ? `${v.daysLate} days late` : v.state.label}</Pill></div>
                </div>
                {v.daysLate > 0 && (
                  <div style={{display: "flex", alignItems: "center", gap: 8, padding: "0 14px 6px 45px", flexWrap: "wrap"}}>
                    <span style={{flex: 1, minWidth: 180, fontSize: 11, color: v.daysLate ? C.inkSoft : C.muted, lineHeight: 1.4}}>
                      {v.note || `Reminder step: ${v.step.step.toLowerCase()}.`}
                    </span>
                    {v.daysLate > 0 && <button style={btnXs}>Send reminder</button>}
                    <button style={btnXs}>Record payment</button>
                  </div>
                )}
              </div>
            ))}
            <CardFoot>
              <span>Invoice numbers and GST filing live in the accounting system. Fleet mirrors their status.</span>
            </CardFoot>
          </Card>

          <Card>
            <CardHead icon="calendar" title="Coming up" caption="Trials ending, renewals and plan changes in the next 30 days"/>
            {upcoming.map((u, i) => (
              <div key={u.org} style={{display: "flex", alignItems: "center", gap: 12, padding: "7px 14px", flexWrap: "wrap", borderBottom: i === upcoming.length - 1 ? "none" : `1px solid ${C.lineSoft}`}}>
                <span style={{width: 108, flexShrink: 0}}><Code tone="info">{u.what}</Code></span>
                <div style={{flex: "1 1 200px", minWidth: 0}}>
                  <div style={{fontSize: 12, fontWeight: 600}}>{u.org}</div>
                  <div style={{fontSize: 10.5, color: C.muted, lineHeight: 1.4}}>{u.detail}</div>
                </div>
                <Mono size={11} color={C.inkSoft} weight={600}>{u.when}</Mono>
              </div>
            ))}
          </Card>
        </div>

        <div className="fl-rail">
          <Card>
            <CardHead icon="plus" title="Record an offline payment" caption="For bank transfer, cheque or cash"/>
            <div style={{padding: "10px 12px 12px", display: "flex", flexDirection: "column", gap: 9}}>
              <Field id="bp-inv" label="Invoice" value="VX/26-27/0421 · Ironwood Animal Care" readOnly tail={<FI name="chevDown" size={13} color={C.muted}/>}/>
              <Field id="bp-amt" label="Amount received" value="₹14,632"/>
              <div>
                <Eyebrow style={{marginBottom: 5}}>Method</Eyebrow>
                <div style={{display: "flex", gap: 5, flexWrap: "wrap"}}>
                  {METHODS.map(m => (
                    <button key={m} onClick={() => setMethod(m)} aria-pressed={method === m} style={{
                      padding: "5px 10px", borderRadius: 8, cursor: "pointer", fontFamily: FONT_SANS, fontSize: 11.5, fontWeight: 600,
                      background: method === m ? C.ink : C.bg, color: method === m ? C.card : C.inkSoft,
                      border: `1px solid ${method === m ? C.ink : C.line}`,
                    }}>{m}</button>
                  ))}
                </div>
              </div>
              <Field id="bp-ref" label="Reference · required" placeholder="UTR, cheque no. or receipt no."/>
              <Field id="bp-date" label="Received on" value="10 Dec 2026"/>
              <button style={{...btnTerra, justifyContent: "center"}}>Record and send receipt</button>
              <div style={{fontSize: 10.5, color: C.muted, lineHeight: 1.5}}>Marks the invoice paid, stops reminders and lifts the day-30 restrictions. Audited.</div>
            </div>
          </Card>
          <Card>
            <CardHead icon="clock" title="If an invoice is not paid" caption="Days after the due date"/>
            <div style={{padding: "5px 0 6px"}}>
              {DUNNING.map(d => (
                <div key={d.day} style={{display: "flex", alignItems: "baseline", gap: 10, padding: "4px 12px"}}>
                  <span style={{width: 44, flexShrink: 0}}><Mono size={10.5} color={d.day >= 30 ? C.rust : C.muted} weight={600}>day {d.day}</Mono></span>
                  <span style={{fontSize: 11.5, color: C.inkSoft, lineHeight: 1.4}}>{d.step}</span>
                </div>
              ))}
            </div>
            <NoteBox>There is no read-only mode: clinical records keep working however late the payment is. Suspension is a manual decision after a call to the owner, never automatic, and reading and export are kept.</NoteBox>
          </Card>
          <Card>
            <CardHead icon="list" title="Who handles what" caption="Fleet is not the ledger"/>
            <RuleList rules={[
              "The payment provider collects: UPI AutoPay and cards.",
              "The accounting system issues the GST invoice and is the book of record.",
              "Fleet shows status, records offline payments and runs the reminders.",
              "A plan change takes effect on the next invoice.",
            ]}/>
          </Card>
        </div>
      </div>
    </FleetShell>
  );
}
