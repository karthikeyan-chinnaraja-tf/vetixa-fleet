// SubscriptionsLive.jsx — api mode: one row per organization with its subscription and where it stands on paying.
// Ops and Engineers set up or change a subscription, and cancel one with a reason.
import React from "react";
import {C, Pill, Card, CardHead, Mono, KpiStrip, FilterChips, CardFoot, Rows, Two, DataNote, Elsewhere, btnXs, RoleLine, DoneLine,
  SubscriptionForm, CancelSubscriptionForm, RestrictionRulesCard, ChangedLine} from "../../../shared/ui/index.js";
import {formatDay, formatDate, formatDateTime, todayDay} from "../../../shared/domain/time.js";
import {num} from "../../../shared/domain/numbers.js";
import {orgStatus} from "../../../shared/domain/tenancy.js";
import {money, subscriptionState, standingState} from "../../../shared/domain/commercial.js";
import {useSetSubscription, useCancelSubscription} from "../application/useSubscriptions.js";
import {standingChips, filterStandings, standingKpis} from "../domain/subscriptions.rules.js";

const GRID = "minmax(160px,1.4fr) 96px 92px 50px 100px 86px minmax(104px,0.8fr) 58px 112px 84px 58px";
const COLS = [{label: "Organization"}, {label: "Subscription"}, {label: "Per clinic", right: true}, {label: "Clinics", right: true}, {label: "Monthly", right: true},
  {label: "Trial ends"}, {label: "Open invoices", right: true}, {label: "Overdue", right: true}, {label: "Restricted since"}, {label: "Suspended"}, {label: "", right: true}];
const Quiet = ({children}) => <span className="fl-nw" style={{fontSize: 11, color: C.muted}}>{children}</span>;

function Detail({s, can, remote}) {
  const [open, setOpen] = React.useState(null);
  const [last, setLast] = React.useState(null);
  const set = useSetSubscription(remote);
  const cancel = useCancelSubscription(remote);
  React.useEffect(() => { if (set.status === "done") { setLast("set"); setOpen(null); } }, [set.status]);
  React.useEffect(() => { if (cancel.status === "done") { setLast("cancel"); setOpen(null); } }, [cancel.status]);
  const sub = s.subscription;
  const toggle = kind => () => { set.reset(); cancel.reset(); setLast(null); setOpen(o => (o === kind ? null : kind)); };
  return (
    <div style={{display: "flex", flexDirection: "column", gap: 7, padding: "4px 0 6px"}}>
      {sub ? (
        <div style={{fontSize: 11.5, color: C.inkSoft, lineHeight: 1.5}}>
          Starts {formatDay(sub.startsOn)}{sub.trialEndsOn ? `, trial until ${formatDay(sub.trialEndsOn)}` : ", no trial"}. {money(sub.pricePerClinicPaise, sub.currency)} per clinic per month for {num(sub.activeClinics)} active {sub.activeClinics === 1 ? "clinic" : "clinics"}.
          {sub.notes && <span style={{overflowWrap: "anywhere"}}> Notes: {sub.notes}</span>}
        </div>
      ) : <div style={{fontSize: 11.5, color: C.inkSoft}}>No subscription is recorded for this organization.</div>}
      {sub && <ChangedLine prefix={sub.changedBy ? "Last changed by" : "Set up by"} by={sub.changedBy || sub.createdBy} at={sub.updatedAt}/>}
      {sub && sub.status === "CANCELLED" && <div style={{fontSize: 11.5, color: C.inkSoft, overflowWrap: "anywhere"}}>Cancelled {formatDateTime(sub.cancelledAt)}: {sub.cancelReason}</div>}
      <div style={{display: "flex", gap: 6, flexWrap: "wrap"}}>
        {s.slug && <a href={`#org-${s.slug}-subscription`} style={btnXs}>Subscription tab</a>}
        {can && <button type="button" style={btnXs} aria-expanded={open === "set"} onClick={toggle("set")}>{sub ? "Change…" : "Set up a subscription…"}</button>}
        {can && sub && sub.status === "ACTIVE" && <button type="button" style={btnXs} aria-expanded={open === "cancel"} onClick={toggle("cancel")}>Cancel…</button>}
      </div>
      {open === "set" && <SubscriptionForm id={`sub-${s.organizationId}`} title={sub ? `Change ${s.organization}'s subscription` : `Set up ${s.organization}'s subscription`}
        current={sub} activeClinics={sub ? sub.activeClinics : undefined} action={set} onSubmit={input => set.run(s.organizationId, input)} onCancel={() => setOpen(null)}/>}
      {open === "cancel" && <CancelSubscriptionForm id={`sub-${s.organizationId}-cancel`} org={s.organization} action={cancel} onSubmit={reason => cancel.run(s.organizationId, reason)} onCancel={() => setOpen(null)}/>}
      {last === "set" && set.result && <DoneLine>Saved: {money(set.result.pricePerClinicPaise, set.result.currency)} per clinic, {money(set.result.monthlyAmountPaise, set.result.currency)} a month before tax today.</DoneLine>}
      {last === "cancel" && cancel.result && <DoneLine>Cancelled. It no longer counts toward the monthly amount.</DoneLine>}
    </div>
  );
}

function Standings({page, remote, can}) {
  const today = todayDay();
  const [filter, setFilter] = React.useState("all");
  const [open, setOpen] = React.useState(null);
  const rows = filterStandings(page.standings, filter, today);
  return (
    <Card>
      <CardHead icon="calendar" title="Subscriptions" caption="One row per organization that is not deleted"/>
      <div style={{background: C.cardAlt}}><FilterChips chips={standingChips(page.standings, today)} value={filter} onChange={setFilter}/></div>
      {rows.length === 0
        ? <div style={{padding: "12px 14px", fontSize: 12, color: C.muted}}>{page.standings.length ? "No organization is in this list." : "There are no organizations yet."}</div>
        : <Rows grid={GRID} gap={10} items={rows} keyOf={s => s.organizationId} cols={COLS}
          tone={s => {
            const st = standingState(s);
            return st.tone === "crit" ? "crit" : st.tone === "warn" ? "warn" : open === s.organizationId ? "on" : null;
          }}
          cells={s => {
            const sub = s.subscription;
            const subState = subscriptionState(sub, today);
            const active = sub && sub.status === "ACTIVE";
            return [
              <Two a={s.organization} b={orgStatus(s.organizationStatus).label}/>,
              <Pill tone={subState.tone} dot={false}>{subState.label}</Pill>,
              sub ? <Mono size={11.5} color={active ? C.ink : C.muted}>{money(sub.pricePerClinicPaise, sub.currency)}</Mono> : <Quiet>None</Quiet>,
              sub ? <Mono size={11.5}>{num(sub.activeClinics)}</Mono> : <Quiet>-</Quiet>,
              sub ? <Mono size={11.5} color={active ? C.ink : C.muted} weight={700}>{money(sub.monthlyAmountPaise, sub.currency)}</Mono> : <Quiet>None</Quiet>,
              sub && sub.trialEndsOn ? <Mono size={10.5} color={C.inkSoft}>{formatDay(sub.trialEndsOn)}</Mono> : <Quiet>No trial</Quiet>,
              s.openInvoices ? <div style={{textAlign: "right", minWidth: 0}}>
                <Mono size={11.5} color={C.ink}>{num(s.openInvoices)}</Mono>
                <div className="fl-nw"><Mono size={10.5} color={C.muted}>{money(s.openAmountPaise)}</Mono></div>
              </div> : <Quiet>None</Quiet>,
              <Mono size={11.5} color={s.overdueInvoices ? C.redInk : C.muted} weight={s.overdueInvoices ? 700 : 500}>{num(s.overdueInvoices)}</Mono>,
              s.restrictedSince ? <Mono size={10.5} color={C.redInk} weight={700}>{formatDay(s.restrictedSince)}</Mono> : <Quiet>No</Quiet>,
              s.suspendedAt ? <span className="fl-nw" title={formatDateTime(s.suspendedAt)}><Mono size={10.5} color={C.redInk} weight={700}>{formatDate(s.suspendedAt)}</Mono></span> : <Quiet>No</Quiet>,
              <button type="button" style={btnXs} aria-expanded={open === s.organizationId} onClick={() => setOpen(o => (o === s.organizationId ? null : s.organizationId))}>{open === s.organizationId ? "Close" : "Open"}</button>,
            ];
          }}
          sub={s => (open === s.organizationId ? <Detail key={s.organizationId} s={s} can={can} remote={remote}/> : null)}
        />}
      <CardFoot><span>Monthly is the price times the clinics active today, before tax; a cancelled subscription counts nothing. Restricted since and Suspended come from the API.</span></CardFoot>
    </Card>
  );
}

export function SubscriptionsLive({page, remote, perms}) {
  const can = perms.can("subscription");
  const today = todayDay();
  const afterDays = page.standings.length ? page.standings[0].restrictAfterDays : null;
  return (
    <React.Fragment>
      <DataNote label="Price not decided">One flat price per clinic per month, with unlimited staff. The price itself is not decided, so Fleet fills in none: each subscription carries the price typed for it.</DataNote>
      <KpiStrip items={standingKpis(page.standings, today)} min={170}/>
      <Standings page={page} remote={remote} can={can}/>
      {!can && <Card pad="10px 12px"><RoleLine>Setting up, changing and cancelling a subscription need the Ops or Engineer role. You can read every subscription.</RoleLine></Card>}
      <div style={{display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 12, alignItems: "start"}}>
        <RestrictionRulesCard afterDays={page.standings.every(s => s.restrictAfterDays === afterDays) ? afterDays : null}/>
        <Elsewhere>Plans, add-ons, modules, annual cycles and collection by a payment provider are future scope. Invoices are raised in the accounting tool and recorded on Billing.</Elsewhere>
      </div>
    </React.Fragment>
  );
}
