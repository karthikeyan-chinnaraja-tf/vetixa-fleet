// UsageLive.jsx — api mode: what each organization uses, counted from its own records when the page asks, and one
// organization counted again on request. Nothing is limited: quotas are future scope.
import React from "react";
import {C, Card, CardHead, Mono, KpiStrip, KvRows, CardFoot, Rows, DataNote, Elsewhere, Remote, OrgPickerBar, FI, btnSm, btnXs} from "../../../shared/ui/index.js";
import {formatDay} from "../../../shared/domain/time.js";
import {num} from "../../../shared/domain/numbers.js";
import {storageLabel} from "../../../shared/domain/commercial.js";
import {useOrganizationUsage} from "../application/useUsage.js";
import {usageKpis, usageFacts, NO_SENDER} from "../domain/usage.rules.js";

const GRID = "minmax(160px,1.5fr) 64px 60px 84px 70px 56px 76px";
const COLS = [{label: "Organization"}, {label: "Clinics", right: true}, {label: "Seats", right: true}, {label: "Storage", right: true}, {label: "Emails", right: true}, {label: "SMS", right: true}, {label: "WhatsApp", right: true}];

function OneOrganization({rows}) {
  const [id, setId] = React.useState(rows[0].organizationId);
  const usage = useOrganizationUsage(id);
  const row = rows.find(r => r.organizationId === id) || rows[0];
  return (
    <React.Fragment>
      <OrgPickerBar id="usage-org" orgs={rows.map(r => ({id: r.organizationId, name: r.organization}))} value={id} onChange={setId}>
        <span>Counted again for this organization alone.</span>
      </OrgPickerBar>
      <Card>
        <CardHead icon="gauge" title={row.organization} caption="Counted now"
          right={<div style={{display: "flex", gap: 6, flexWrap: "wrap"}}>
            {row.slug && <a href={`#org-${row.slug}-usage`} style={btnXs}>Usage tab</a>}
            <button style={btnXs} onClick={usage.reload}><FI name="refresh" size={12} color={C.inkSoft}/>Count again</button>
          </div>}/>
        <Remote remote={usage} what="this organization's usage">{u => (
          <React.Fragment>
            <KvRows rows={usageFacts(u)}/>
            <CardFoot><span>Messages are counted from {formatDay(u.monthStart)}. {NO_SENDER}</span></CardFoot>
          </React.Fragment>
        )}</Remote>
      </Card>
    </React.Fragment>
  );
}

export function UsageLive({page}) {
  const rows = page.rows;
  const month = rows.length ? rows[0].monthStart : null;
  return (
    <React.Fragment>
      <DataNote label="Nothing is limited">Quotas and plan limits are future scope, with plans. These counts limit nothing, and clinical work is never blocked.</DataNote>
      <KpiStrip items={usageKpis(rows)} min={150}/>
      <div className="fl-cols">
        <div className="fl-main">
          <Card>
            <CardHead icon="gauge" title="Usage by organization" caption={month ? `Counted when this page opened · messages since ${formatDay(month)}` : "Counted when this page opened"}/>
            {rows.length === 0 ? <div style={{padding: "12px 14px", fontSize: 12, color: C.muted}}>No organization has a built schema yet, so there is nothing to count.</div> : (
              <Rows grid={GRID} gap={10} items={rows} keyOf={r => r.organizationId} cols={COLS}
                cells={r => [
                  r.slug ? <a href={`#org-${r.slug}-usage`} className="fl-nw" style={{fontSize: 12, fontWeight: 600, color: C.ink, textDecoration: "none", minWidth: 0}}>{r.organization}</a>
                    : <span className="fl-nw" style={{fontSize: 12, fontWeight: 600}}>{r.organization}</span>,
                  <Mono size={11.5}>{num(r.activeClinics)}</Mono>,
                  <Mono size={11.5}>{num(r.seats)}</Mono>,
                  <Mono size={11.5}>{storageLabel(r.storageBytes)}</Mono>,
                  <Mono size={11.5}>{num(r.emails)}</Mono>,
                  <Mono size={11.5} color={r.sms ? C.ink : C.muted}>{num(r.sms)}</Mono>,
                  <Mono size={11.5} color={r.whatsapp ? C.ink : C.muted}>{num(r.whatsapp)}</Mono>,
                ]}/>
            )}
            <CardFoot><span>Seats are active people with a sign-in. Storage is the size recorded on each organization's documents. {NO_SENDER}</span></CardFoot>
          </Card>
          {rows.length > 0 && <OneOrganization rows={rows}/>}
        </div>
        <div className="fl-rail">
          <Card>
            <CardHead icon="list" title="How it is counted" caption="By the admin API, when asked"/>
            <KvRows rows={[["Active clinics", "status active"], ["Seats", "active, can sign in"], ["Storage", "document sizes"], ["Messages", "sent this month"]]}/>
          </Card>
          <Elsewhere>No quotas, limits, top-ups or alerts at a limit: they come with plans, which are future scope. Billing is one flat price per clinic per month, with unlimited staff, so seats are not billed.</Elsewhere>
        </div>
      </div>
    </React.Fragment>
  );
}
