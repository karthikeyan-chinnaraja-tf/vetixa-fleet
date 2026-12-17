// OrgCommercialTabs.jsx — an organization's Subscription and Usage tabs against the admin API: its subscription and
// standing, its invoices, and what it uses. Ops and Engineers change the subscription and the invoices here too.
import React from "react";
import {C, Pill, Card, CardHead, KvRows, CardFoot, Remote, DataNote, Elsewhere, FI, btnXs, RoleLine, DoneLine, ChangedLine,
  SubscriptionForm, CancelSubscriptionForm, InvoiceTable, InvoiceForm, RestrictionRulesCard} from "../../../shared/ui/index.js";
import {formatDay, formatDate, formatDateTime, todayDay} from "../../../shared/domain/time.js";
import {num} from "../../../shared/domain/numbers.js";
import {money, subscriptionState, standingState, storageLabel} from "../../../shared/domain/commercial.js";
import {useOrgPermissions, useOrgStanding, useOrgInvoices, useOrgUsage, useLastReady, useOrgSetSubscription, useOrgCancelSubscription,
  useOrgRecordInvoice, useOrgInvoiceChange} from "../application/useOrgDetail.js";

const NO_SENDER = "Nothing sends SMS or WhatsApp yet, so those counts stay at zero until a sender exists.";
const fact = (k, v, tone) => [k, v, tone];

function StandingCard({org, standing, can}) {
  const [open, setOpen] = React.useState(null);
  const [last, setLast] = React.useState(null);
  const set = useOrgSetSubscription(standing);
  const cancel = useOrgCancelSubscription(standing);
  React.useEffect(() => { if (set.status === "done") { setLast("set"); setOpen(null); } }, [set.status]);
  React.useEffect(() => { if (cancel.status === "done") { setLast("cancel"); setOpen(null); } }, [cancel.status]);
  const s = useLastReady(standing);
  if (!s) {
    return standing.status === "ready"
      ? <Card pad="12px 14px"><div style={{fontSize: 12, color: C.muted}}>A deleted organization has no billing standing.</div></Card>
      : <Remote remote={standing} what="its subscription">{() => null}</Remote>;
  }
  const sub = s.subscription;
  const subState = subscriptionState(sub, todayDay());
  const st = standingState(s);
  const toggle = kind => () => { set.reset(); cancel.reset(); setLast(null); setOpen(o => (o === kind ? null : kind)); };
  const subFacts = sub ? [
    fact("Price per clinic per month", money(sub.pricePerClinicPaise, sub.currency)), fact("Active clinics today", num(sub.activeClinics)),
    fact("Monthly, before tax", money(sub.monthlyAmountPaise, sub.currency)), fact("Starts", formatDay(sub.startsOn)),
    fact("Trial ends", sub.trialEndsOn ? formatDay(sub.trialEndsOn) : "No trial"),
  ] : [];
  const standingFacts = [
    fact("Open invoices", s.openInvoices ? `${num(s.openInvoices)} · ${money(s.openAmountPaise)}` : "None"),
    fact("Overdue invoices", num(s.overdueInvoices), s.overdueInvoices ? "crit" : null),
    fact("Restricted since", s.restrictedSince ? formatDay(s.restrictedSince) : "Not restricted", s.restrictedSince ? "crit" : null),
    fact("Suspended", s.suspendedAt ? formatDate(s.suspendedAt) : "No", s.suspendedAt ? "crit" : null),
    fact("Restricts after", `${num(s.restrictAfterDays)} days unpaid`),
  ];
  return (
    <Card>
      <CardHead icon="calendar" title="Subscription" caption="One flat price per clinic per month, with unlimited staff"
        right={<div style={{display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap"}}><Pill tone={subState.tone} dot={false}>{subState.label}</Pill><Pill tone={st.tone} dot={false}>{st.label}</Pill></div>}/>
      <div style={{display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 0}}>
        <div>{sub ? <KvRows rows={subFacts}/> : <div style={{padding: "10px 12px", fontSize: 12, color: C.muted}}>No subscription is recorded for this organization.</div>}</div>
        <div><KvRows rows={standingFacts}/></div>
      </div>
      <div style={{padding: "0 12px 10px", display: "flex", flexDirection: "column", gap: 7}}>
        {s.restrictedSince && <div role="note" style={{fontSize: 11.5, color: C.redInk, lineHeight: 1.5}}>Restricted since {formatDay(s.restrictedSince)} for an unpaid invoice: no new staff invites, no new clinics, no SMS. Clinical work goes on. Paying, voiding or moving the due date of the overdue invoice lifts it.</div>}
        {s.suspendedAt && <div style={{fontSize: 11.5, color: C.inkSoft, lineHeight: 1.5}}>Suspended {formatDateTime(s.suspendedAt)}, on Organizations. The clinic app is read only once each device has sent the changes it queued.</div>}
        {sub && sub.notes && <div style={{fontSize: 11.5, color: C.inkSoft, overflowWrap: "anywhere"}}>Notes: {sub.notes}</div>}
        {sub && sub.status === "CANCELLED" && <div style={{fontSize: 11.5, color: C.inkSoft, overflowWrap: "anywhere"}}>Cancelled {formatDateTime(sub.cancelledAt)}: {sub.cancelReason}</div>}
        {sub && <ChangedLine prefix={sub.changedBy ? "Last changed by" : "Set up by"} by={sub.changedBy || sub.createdBy} at={sub.updatedAt}/>}
        {can && (
          <div style={{display: "flex", gap: 6, flexWrap: "wrap"}}>
            <button type="button" style={btnXs} aria-expanded={open === "set"} onClick={toggle("set")}>{sub ? "Change…" : "Set up a subscription…"}</button>
            {sub && sub.status === "ACTIVE" && <button type="button" style={btnXs} aria-expanded={open === "cancel"} onClick={toggle("cancel")}>Cancel…</button>}
          </div>
        )}
        {open === "set" && <SubscriptionForm id="org-sub" title={sub ? "Change the subscription" : "Set up the subscription"} current={sub}
          activeClinics={sub ? sub.activeClinics : org.activeClinics} action={set} onSubmit={input => set.run(org.id, input)} onCancel={() => setOpen(null)}/>}
        {open === "cancel" && <CancelSubscriptionForm id="org-sub-cancel" org={org.name} action={cancel} onSubmit={reason => cancel.run(org.id, reason)} onCancel={() => setOpen(null)}/>}
        {last === "set" && set.result && <DoneLine>Saved: {money(set.result.pricePerClinicPaise, set.result.currency)} per clinic, {money(set.result.monthlyAmountPaise, set.result.currency)} a month before tax today.</DoneLine>}
        {last === "cancel" && cancel.result && <DoneLine>Cancelled. It no longer counts toward the monthly amount.</DoneLine>}
      </div>
    </Card>
  );
}

export function OrgSubscriptionLive({detail}) {
  const org = detail.org;
  const perms = useOrgPermissions();
  const standing = useOrgStanding(org.id);
  const invoices = useOrgInvoices(org.id);
  const change = useOrgInvoiceChange(invoices, standing);
  const record = useOrgRecordInvoice(invoices, standing);
  const s = useLastReady(standing);
  const afterDays = s ? s.restrictAfterDays : null;
  const canSub = perms.can("subscription") && org.status !== "DELETED";
  const canInvoice = perms.can("invoice");
  return (
    <div className="fl-cols">
      <div className="fl-main">
        <DataNote label="Price not decided">The price per clinic is not decided, so Fleet fills in none: this organization's subscription carries the price typed for it.</DataNote>
        <StandingCard org={org} standing={standing} can={canSub}/>
        <Card>
          <CardHead icon="coin" title="Invoices" caption="Raised in the accounting tool and recorded here by hand · newest first" right={<a href="#billing" style={btnXs}>Billing</a>}/>
          <Remote remote={invoices} what="its invoices">{rows => (
            <InvoiceTable invoices={rows} can={canInvoice} change={change} afterDaysOf={() => afterDays} empty="No invoice has been recorded for this organization."/>
          )}</Remote>
          <CardFoot><span>Overdue days are counted by the admin API from the due date.</span></CardFoot>
        </Card>
        {!perms.can("subscription") && <Card pad="10px 12px"><RoleLine>Changing the subscription and recording or changing an invoice need the Ops or Engineer role.</RoleLine></Card>}
      </div>
      <div className="fl-rail">
        {canInvoice && org.status !== "DELETED" && (
          <Card>
            <CardHead icon="plus" title="Record an invoice" caption="For this organization"/>
            <div style={{padding: "9px 12px 10px"}}>
              <InvoiceForm id="org-inv" organizationId={org.id} action={record} onSubmit={input => record.run(input)}
                clinicsHint={typeof org.activeClinics === "number" ? `${num(org.activeClinics)} ${org.activeClinics === 1 ? "clinic is" : "clinics are"} active today.` : undefined}/>
            </div>
          </Card>
        )}
        <RestrictionRulesCard afterDays={afterDays} caption="This organization's setting, from Configuration"/>
      </div>
    </div>
  );
}

export function OrgUsageLive({detail}) {
  const org = detail.org;
  if (!org.schemaReady) {
    return <Card pad="12px 14px"><div style={{fontSize: 12, color: C.muted}}>Nothing to count until this organization's schema is built.</div></Card>;
  }
  return <UsageCounted org={org}/>;
}

function UsageCounted({org}) {
  const usage = useOrgUsage(org.id);
  return (
    <div className="fl-cols">
      <div className="fl-main">
        <DataNote label="Nothing is limited">Quotas and plan limits are future scope, with plans. These counts limit nothing, and clinical work is never blocked.</DataNote>
        <Card>
          <CardHead icon="gauge" title="Usage" caption="Counted from this organization's records, now"
            right={<button style={btnXs} onClick={usage.reload}><FI name="refresh" size={12} color={C.inkSoft}/>Count again</button>}/>
          <Remote remote={usage} what="its usage">{u => (
            <React.Fragment>
              <KvRows rows={[
                ["Active clinics", num(u.activeClinics)], ["Seats", num(u.seats)], ["Storage", storageLabel(u.storageBytes)],
                ["Emails this month", num(u.emails)], ["SMS this month", num(u.sms)], ["WhatsApp this month", num(u.whatsapp)],
              ]}/>
              <CardFoot><span>Messages since {formatDay(u.monthStart)}. Seats are active people with a sign-in; storage is the size recorded on its documents. {NO_SENDER}</span></CardFoot>
            </React.Fragment>
          )}</Remote>
        </Card>
      </div>
      <div className="fl-rail">
        <Elsewhere>No quotas, limits or top-ups: they come with plans, which are future scope. Staff are unlimited, so seats are not billed.</Elsewhere>
        <Card pad="10px 12px"><a href="#usage" style={{...btnXs, display: "inline-flex"}}>Every organization's usage</a></Card>
      </div>
    </div>
  );
}
