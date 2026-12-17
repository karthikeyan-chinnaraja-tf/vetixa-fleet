// billingBits.jsx — parts shared by Subscriptions, Billing and an organization's Subscription tab: the subscription form,
// the form that records an invoice, the invoice table with its changes, and the rules of the day-30 restriction.
import React from "react";
import {C, Mono, btnTerra} from "./opsBits.jsx";
import {Pill, Card, CardHead} from "./fleetBits.jsx";
import {btnXs, btnSm, Rows, Two, RuleList, CardFoot} from "./patterns.jsx";
import {btnOff} from "./remoteBits.jsx";
import {ActionProblem, DoneLine, TextField, ChoiceField, NoteField, ReasonForm} from "./actionBits.jsx";
import {ChangedLine} from "./controlBits.jsx";
import {formatDay, todayDay} from "../domain/time.js";
import {num} from "../domain/numbers.js";
import {money, paiseFrom, emptySubscription, subscriptionProblems, toSubscriptionInput, emptyInvoice, invoiceProblems, toInvoiceInput,
  paidProblems, dueDateProblem, canChangeInvoice, invoiceStatus, invoiceTone, isOverdue, overdueWords, restrictionRules} from "../domain/commercial.js";

const formBox = {display: "flex", flexDirection: "column", gap: 9, padding: "9px 12px", background: C.cardAlt, border: `1px solid ${C.line}`, borderRadius: 10};
const pair = {display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 8};
const line = {fontSize: 11.5, color: C.inkSoft, lineHeight: 1.5};

// Touched fields show their problem; the button stays off while any field has one.
function useForm(start, problemsOf, action) {
  const [form, setForm] = React.useState(start);
  const [touched, setTouched] = React.useState({});
  const set = key => value => { setTouched(t => ({...t, [key]: true})); setForm(f => ({...f, [key]: value})); if (action && action.status === "error") action.reset(); };
  const problems = problemsOf(form);
  const shown = key => (touched[key] ? problems[key] : null);
  const reset = next => { setForm(next); setTouched({}); };
  return {form, set, problems, shown, reset, ready: Object.keys(problems).length === 0};
}

export const PRICE_NOT_DECIDED = "The price per clinic is not decided yet, so Fleet suggests none. Type the price agreed with this organization.";

// Creates or changes one organization's subscription. `current` is its subscription, or null for a new one.
export function SubscriptionForm({id, title, current, activeClinics, action, onSubmit, onCancel}) {
  const f = useForm(() => emptySubscription(current), subscriptionProblems, action);
  const price = paiseFrom(f.form.price);
  const running = action.status === "running";
  const off = !f.ready || running;
  return (
    <div style={formBox}>
      {title && <div style={{fontSize: 12.5, fontWeight: 600}}>{title}</div>}
      <div style={line}>One flat price per clinic per month, with unlimited staff. {current ? "" : PRICE_NOT_DECIDED}</div>
      <TextField id={`${id}-price`} label="Price per clinic per month, in rupees" value={f.form.price} onChange={f.set("price")} placeholder="Not decided: type the agreed price" problem={f.shown("price")} mono
        hint={price != null && typeof activeClinics === "number" ? `At ${money(price)} per clinic, the ${num(activeClinics)} active ${activeClinics === 1 ? "clinic comes" : "clinics come"} to ${money(price * activeClinics)} a month before tax.` : "Before tax."}/>
      <div style={pair}>
        <TextField id={`${id}-starts`} type="date" label="Starts on" value={f.form.startsOn} onChange={f.set("startsOn")} problem={f.shown("startsOn")}/>
        <TextField id={`${id}-trial`} type="date" label="Trial ends on (optional)" value={f.form.trialEndsOn} onChange={f.set("trialEndsOn")} problem={f.shown("trialEndsOn")}/>
      </div>
      <NoteField id={`${id}-notes`} label="Notes (optional)" value={f.form.notes} onChange={f.set("notes")} rows={2} placeholder="What was agreed, and with whom. No contact details."/>
      {current && current.status === "CANCELLED" && <div style={line}>Saving makes the cancelled subscription active again.</div>}
      {action.status === "error" && <ActionProblem error={action.error}/>}
      <div style={{display: "flex", gap: 8, flexWrap: "wrap"}}>
        <button type="button" disabled={off} style={{...btnTerra, ...(off ? btnOff : null)}} onClick={() => onSubmit(toSubscriptionInput(f.form))}>{running ? "Saving…" : "Save the subscription"}</button>
        {onCancel && <button type="button" style={btnSm} onClick={onCancel}>Cancel</button>}
      </div>
    </div>
  );
}

export function CancelSubscriptionForm({id, org, action, onSubmit, onCancel}) {
  return (
    <ReasonForm id={id} title={`Cancel ${org}'s subscription`} danger submitLabel="Cancel the subscription" action={action} onSubmit={onSubmit} onCancel={onCancel}
      intro="It stops counting toward the monthly amount. Invoices already recorded stay as they are. It does not restrict or suspend the organization: suspension is on Organizations."/>
  );
}

// Records an invoice raised in the accounting tool. With `orgs` the organization is chosen; else it is `organizationId`.
export function InvoiceForm({id, orgs, organizationId, clinicsHint, action, onSubmit}) {
  const f = useForm(() => emptyInvoice(organizationId || ""), invoiceProblems, action);
  const running = action.status === "running";
  const off = !f.ready || running;
  const amount = paiseFrom(f.form.amount);
  const tax = paiseFrom(f.form.tax);
  return (
    <div style={{display: "flex", flexDirection: "column", gap: 9}}>
      <div style={line}>Raise the invoice in the accounting tool first, then type its number and amounts here exactly as they are there.</div>
      {orgs && <ChoiceField id={`${id}-org`} label="Organization" value={f.form.organizationId} onChange={f.set("organizationId")}
        options={[{value: "", label: orgs.length ? "Choose an organization" : "No organization to choose"}, ...orgs.map(o => ({value: o.id, label: o.name}))]}/>}
      <TextField id={`${id}-number`} label="Invoice number" value={f.form.number} onChange={f.set("number")} placeholder="As in the accounting tool" problem={f.shown("number")} mono hint="Each number is recorded once."/>
      <div style={pair}>
        <TextField id={`${id}-from`} type="date" label="Period from" value={f.form.periodStart} onChange={f.set("periodStart")} problem={f.shown("periodStart")}/>
        <TextField id={`${id}-to`} type="date" label="Period to" value={f.form.periodEnd} onChange={f.set("periodEnd")} problem={f.shown("periodEnd")}/>
      </div>
      <TextField id={`${id}-clinics`} label="Clinics billed" value={f.form.clinicCount} onChange={f.set("clinicCount")} problem={f.shown("clinicCount")} mono hint={clinicsHint}/>
      <div style={pair}>
        <TextField id={`${id}-amount`} label="Amount before tax, ₹" value={f.form.amount} onChange={f.set("amount")} problem={f.shown("amount")} mono/>
        <TextField id={`${id}-tax`} label="Tax, ₹" value={f.form.tax} onChange={f.set("tax")} problem={f.shown("tax")} mono/>
      </div>
      {amount != null && tax != null && <div style={line}>Total {money(amount + tax)}.</div>}
      <div style={pair}>
        <TextField id={`${id}-issued`} type="date" label="Issued on" value={f.form.issuedOn} onChange={f.set("issuedOn")} problem={f.shown("issuedOn")}/>
        <TextField id={`${id}-due`} type="date" label="Due on" value={f.form.dueOn} onChange={f.set("dueOn")} problem={f.shown("dueOn")}/>
      </div>
      {action.status === "error" && <ActionProblem error={action.error}/>}
      <div><button type="button" disabled={off} style={{...btnTerra, ...(off ? btnOff : null)}} onClick={() => onSubmit(toInvoiceInput(f.form))}>{running ? "Saving…" : "Record the invoice"}</button></div>
      {action.status === "done" && action.result && (
        <DoneLine>{action.result.number} recorded for {action.result.organization}, due {formatDay(action.result.dueOn)}.{" "}
          <button type="button" style={{...btnXs, marginLeft: 4}} onClick={() => { action.reset(); f.reset(emptyInvoice(organizationId || "")); }}>Record another</button></DoneLine>
      )}
    </div>
  );
}

function PaidForm({inv, change, onCancel}) {
  const [form, setForm] = React.useState({paidOn: todayDay(), reference: ""});
  const set = key => value => { setForm(x => ({...x, [key]: value})); if (change.status === "error") change.reset(); };
  const problems = paidProblems(form, inv);
  const running = change.status === "running";
  const off = Object.keys(problems).length > 0 || running;
  return (
    <div style={formBox}>
      <div style={{fontSize: 12.5, fontWeight: 600}}>Mark {inv.number} paid</div>
      <div style={line}>For money already received. If this invoice was keeping the organization restricted, marking it paid lifts that.</div>
      <div style={pair}>
        <TextField id={`inv-${inv.id}-paid-on`} type="date" label="Paid on" value={form.paidOn} onChange={set("paidOn")} problem={problems.paidOn}/>
        <TextField id={`inv-${inv.id}-paid-ref`} label="Reference" value={form.reference} onChange={set("reference")} placeholder="UTR, cheque or receipt number" problem={form.reference ? problems.reference : null} hint="3 to 120 characters."/>
      </div>
      {change.status === "error" && <ActionProblem error={change.error}/>}
      <div style={{display: "flex", gap: 8, flexWrap: "wrap"}}>
        <button type="button" disabled={off} style={{...btnTerra, ...(off ? btnOff : null)}} onClick={() => change.run("paid", inv.id, form.paidOn, form.reference.trim())}>{running ? "Saving…" : "Mark paid"}</button>
        <button type="button" style={btnSm} onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}

function DueDateForm({inv, change, afterDays, onCancel}) {
  const [day, setDay] = React.useState(inv.dueOn);
  const problem = dueDateProblem(inv, day);
  return (
    <ReasonForm id={`inv-${inv.id}-due`} title={`Move the due date of ${inv.number}`} submitLabel="Move the due date" action={change} ready={!problem}
      intro={`The restriction counts from the due date${typeof afterDays === "number" ? `: ${afterDays} days after it` : ""}. Moving it later lifts a restriction this invoice caused. Use it for an agreed extension.`}
      onSubmit={reason => change.run("due", inv.id, day, reason)} onCancel={onCancel}>
      <TextField id={`inv-${inv.id}-due-on`} type="date" label="New due date" value={day} onChange={v => { setDay(v); if (change.status === "error") change.reset(); }} problem={day === inv.dueOn ? null : problem}/>
    </ReasonForm>
  );
}

const DONE_WORDS = {
  paid: inv => `${inv.number} is marked paid on ${formatDay(inv.paidOn)}.`,
  void: inv => `${inv.number} is void.`,
  due: inv => `${inv.number} is now due ${formatDay(inv.dueOn)}.`,
};

// The facts of one invoice, and for an issued one the three changes a person with the role can make.
function InvoiceDetail({inv, can, change, afterDays}) {
  const [open, setOpen] = React.useState(null);
  const [last, setLast] = React.useState(null);
  React.useEffect(() => { if (change.status === "done" && open) { setLast(open); setOpen(null); } }, [change.status]);
  const toggle = kind => () => { change.reset(); setLast(null); setOpen(o => (o === kind ? null : kind)); };
  const facts = [
    ["Amount before tax", money(inv.amountPaise)], ["Tax", money(inv.taxPaise)], ["Total", money(inv.totalPaise)],
    ["Period", `${formatDay(inv.periodStart)} to ${formatDay(inv.periodEnd)}`], ["Clinics billed", num(inv.clinicCount)], ["Issued", formatDay(inv.issuedOn)], ["Due", formatDay(inv.dueOn)],
  ];
  return (
    <div style={{display: "flex", flexDirection: "column", gap: 8, padding: "4px 0 6px"}}>
      <div style={{display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "6px 14px"}}>
        {facts.map(([k, v]) => (
          <div key={k} style={{minWidth: 0}}>
            <div style={{fontSize: 9.5, fontWeight: 700, letterSpacing: 0.6, textTransform: "uppercase", color: C.muted}}>{k}</div>
            <Mono size={11.5} color={C.ink}>{v}</Mono>
          </div>
        ))}
      </div>
      {inv.status === "PAID" && <div style={line}>Paid on {formatDay(inv.paidOn)}, reference <Mono size={11} color={C.ink}>{inv.reference}</Mono>.</div>}
      {inv.status === "VOID" && <div style={{...line, overflowWrap: "anywhere"}}>Void: {inv.voidReason}</div>}
      <ChangedLine prefix="Recorded by" by={inv.createdBy} at={inv.createdAt}/>
      {!canChangeInvoice(inv) && <div style={{fontSize: 11, color: C.muted}}>A paid or void invoice does not change.</div>}
      {can && canChangeInvoice(inv) && (
        <div style={{display: "flex", gap: 6, flexWrap: "wrap"}}>
          <button type="button" style={btnXs} aria-expanded={open === "paid"} onClick={toggle("paid")}>Mark paid…</button>
          <button type="button" style={btnXs} aria-expanded={open === "due"} onClick={toggle("due")}>Move the due date…</button>
          <button type="button" style={btnXs} aria-expanded={open === "void"} onClick={toggle("void")}>Void…</button>
        </div>
      )}
      {open === "paid" && <PaidForm inv={inv} change={change} onCancel={() => setOpen(null)}/>}
      {open === "due" && <DueDateForm inv={inv} change={change} afterDays={afterDays} onCancel={() => setOpen(null)}/>}
      {open === "void" && (
        <ReasonForm id={`inv-${inv.id}-void`} title={`Void ${inv.number}`} danger submitLabel="Void the invoice" action={change}
          intro="Only for an invoice that should not have been raised, for example one cancelled in the accounting tool. It no longer counts as open, so it lifts a restriction it caused. It cannot be undone."
          onSubmit={reason => change.run("void", inv.id, reason)} onCancel={() => setOpen(null)}/>
      )}
      {last && change.status === "done" && change.result && change.result.id === inv.id && <DoneLine>{DONE_WORDS[last](change.result)}</DoneLine>}
    </div>
  );
}

const GRID = "minmax(150px,1.3fr) minmax(150px,1.1fr) 52px minmax(104px,0.9fr) minmax(112px,1fr) 66px 58px";
const GRID_ONE = "minmax(120px,1fr) minmax(150px,1.1fr) 52px minmax(104px,0.9fr) minmax(112px,1fr) 66px 58px";

// Invoices, newest first. `afterDaysOf(organizationId)` is that organization's restriction setting, when known.
// `change` is one useAction for the whole table: only one invoice is open at a time.
export function InvoiceTable({invoices, showOrg, can, change, afterDaysOf = () => null, empty}) {
  const [open, setOpen] = React.useState(null);
  if (!invoices.length) return <div style={{padding: "12px 14px", fontSize: 12, color: C.muted}}>{empty}</div>;
  return (
    <Rows grid={showOrg ? GRID : GRID_ONE} gap={10} items={invoices} keyOf={i => i.id}
      cols={[{label: showOrg ? "Invoice, organization" : "Invoice"}, {label: "Period"}, {label: "Clinics", right: true}, {label: "Total", right: true}, {label: "Due"}, {label: "Status", right: true}, {label: "", right: true}]}
      tone={i => invoiceTone(i, afterDaysOf(i.organizationId)) || (open === i.id ? "on" : null)}
      cells={i => {
        const st = invoiceStatus(i.status);
        const late = isOverdue(i);
        return [
          showOrg ? <Two a={i.number} b={i.organization} mono/> : <span className="fl-nw" title={i.number}><Mono size={11.5} color={C.ink} weight={600}>{i.number}</Mono></span>,
          <span className="fl-nw" style={{fontSize: 11.5, color: C.inkSoft}}>{formatDay(i.periodStart)} to {formatDay(i.periodEnd)}</span>,
          <Mono size={11.5}>{num(i.clinicCount)}</Mono>,
          <Mono size={11.5} color={C.ink} weight={600}>{money(i.totalPaise)}</Mono>,
          <div style={{minWidth: 0}}>
            <div className="fl-nw"><Mono size={10.5} color={late ? C.redInk : C.muted} weight={late ? 700 : 500}>{formatDay(i.dueOn)}</Mono></div>
            {late && <div className="fl-nw" style={{fontSize: 10.5, color: C.redInk}}>{num(i.overdueDays)} {i.overdueDays === 1 ? "day" : "days"} overdue</div>}
          </div>,
          <Pill tone={st.tone} dot={false}>{st.label}</Pill>,
          <button type="button" style={btnXs} aria-expanded={open === i.id} onClick={() => { change.reset(); setOpen(o => (o === i.id ? null : i.id)); }}>{open === i.id ? "Close" : "Open"}</button>,
        ];
      }}
      sub={i => {
        const words = overdueWords(i, afterDaysOf(i.organizationId));
        if (!words && open !== i.id) return null;
        return (
          <div style={{display: "flex", flexDirection: "column", gap: 4}}>
            {words && <div style={{fontSize: 11, color: C.redInk, lineHeight: 1.45}}>{words}</div>}
            {open === i.id && <InvoiceDetail inv={i} can={can} change={change} afterDays={afterDaysOf(i.organizationId)}/>}
          </div>
        );
      }}/>
  );
}

export function RestrictionRulesCard({afterDays, caption = "What the clinic API does about an unpaid invoice"}) {
  return (
    <Card>
      <CardHead icon="list" title="If an invoice is not paid" caption={caption}/>
      <RuleList rules={restrictionRules(afterDays)}/>
      <CardFoot><span>Fleet sends no reminders and no invoices: invoices are raised in the accounting tool and recorded here by hand.</span></CardFoot>
    </Card>
  );
}
