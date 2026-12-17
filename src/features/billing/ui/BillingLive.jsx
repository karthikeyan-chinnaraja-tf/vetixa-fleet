// BillingLive.jsx — api mode: invoices raised in the accounting tool and recorded here by hand, and what an unpaid one
// does to its organization. Ops and Engineers record an invoice, mark it paid, void it or move its due date.
import React from "react";
import {C, Card, CardHead, KpiStrip, CardFoot, Remote, Banner, Elsewhere, SelectField, RoleLine, InvoiceTable, InvoiceForm, RestrictionRulesCard} from "../../../shared/ui/index.js";
import {formatDay} from "../../../shared/domain/time.js";
import {INVOICE_STATUSES, invoiceStatus} from "../../../shared/domain/commercial.js";
import {useStandings, useInvoices, useRecordInvoice, useInvoiceChange, useLastReady} from "../application/useBilling.js";
import {billingKpis, sharedAfterDays, EMPTY_INVOICE_FILTER} from "../domain/billing.rules.js";

function RestrictedBanner({standings}) {
  const restricted = standings.filter(s => s.restrictedSince);
  if (!restricted.length) return null;
  return (
    <Banner tone="crit" icon="alert" title={`${restricted.length === 1 ? "1 organization is" : `${restricted.length} organizations are`} restricted for an unpaid invoice`}>
      {restricted.map(s => `${s.organization}, since ${formatDay(s.restrictedSince)}`).join("; ")}. Their staff cannot be invited, no clinic can be added and no SMS is sent. Clinical work goes on.
      Paying the overdue invoice, voiding it or moving its due date lifts the restriction.
    </Banner>
  );
}

function Invoices({standings, invoices, change, can, filter, setFilter}) {
  const list = standings.status === "ready" ? standings.data : [];
  const afterDaysOf = id => (list.find(s => s.organizationId === id) || {}).restrictAfterDays;
  const set = key => value => setFilter(f => ({...f, [key]: value}));
  const filtered = !!(filter.organizationId || filter.status);
  return (
    <Card>
      <CardHead icon="coin" title="Invoices" caption="Newest first, as recorded from the accounting tool"/>
      <div style={{padding: "7px 12px", borderBottom: `1px solid ${C.line}`, display: "flex", alignItems: "center", gap: "7px 14px", flexWrap: "wrap", background: C.cardAlt}}>
        <SelectField id="inv-f-org" label="Organization" value={filter.organizationId} onChange={set("organizationId")}
          options={[{value: "", label: "Every organization"}, ...list.map(s => ({value: s.organizationId, label: s.organization}))]}/>
        <SelectField id="inv-f-status" label="Status" value={filter.status} onChange={set("status")}
          options={[{value: "", label: "Any"}, ...INVOICE_STATUSES.map(v => ({value: v, label: invoiceStatus(v).label}))]}/>
      </div>
      <Remote remote={invoices} what="invoices">{rows => (
        <InvoiceTable invoices={rows} showOrg={!filter.organizationId} can={can} change={change} afterDaysOf={afterDaysOf}
          empty={filtered ? "No invoice matches these filters." : "No invoice has been recorded yet."}/>
      )}</Remote>
      <CardFoot><span>Overdue days are counted by the admin API from the due date. A red row has passed the day its organization is restricted.</span></CardFoot>
    </Card>
  );
}

function RecordInvoice({standings, record}) {
  const list = useLastReady(standings);
  return (
    <Card>
      <CardHead icon="plus" title="Record an invoice" caption="Ops and Engineer"/>
      <div style={{padding: "9px 12px 10px"}}>
        {list ? <InvoiceForm id="inv-new" orgs={list.map(s => ({id: s.organizationId, name: s.organization}))} action={record} onSubmit={input => record.run(input)}/>
          : <Remote remote={standings} what="organizations">{() => null}</Remote>}
      </div>
    </Card>
  );
}

export function BillingLive({perms}) {
  const can = perms.can("invoice");
  const standings = useStandings();
  const [filter, setFilter] = React.useState(EMPTY_INVOICE_FILTER);
  const invoices = useInvoices(filter);
  const change = useInvoiceChange(invoices, standings);
  const record = useRecordInvoice(invoices, standings, filter);
  return (
    <React.Fragment>
      <Remote remote={standings} what="where each organization stands">{list => (
        <React.Fragment>
          <KpiStrip items={billingKpis(list)} min={170}/>
          <RestrictedBanner standings={list}/>
        </React.Fragment>
      )}</Remote>
      <div className="fl-cols">
        <div className="fl-main"><Invoices standings={standings} invoices={invoices} change={change} can={can} filter={filter} setFilter={setFilter}/></div>
        <div className="fl-rail">
          {can ? <RecordInvoice standings={standings} record={record}/>
            : <Card pad="10px 12px"><RoleLine>Recording an invoice, marking it paid, voiding it and moving its due date need the Ops or Engineer role. You can read every invoice.</RoleLine></Card>}
          <RestrictionRulesCard afterDays={standings.status === "ready" ? sharedAfterDays(standings.data) : null}/>
          <Elsewhere>No payment provider, no automatic invoices and no reminders: invoices are raised in the accounting tool, which also keeps GST and the book of record. Fleet records what was raised and whether it was paid.</Elsewhere>
        </div>
      </div>
    </React.Fragment>
  );
}
