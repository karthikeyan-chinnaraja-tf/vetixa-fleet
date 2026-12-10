// SupportInboxPage.jsx — Support inbox (sample page): a ticket with the device and sync facts beside it.
import React from "react";
import {C, FONT_SANS, FONT_MONO, TONE, useT, FI, Pill, Code, Card, CardHead, ColHead, Bar, Spark, Dot, OrgMark, Mono, btnLine, btnTerra, btnInk, FleetShell, navigate, KpiStrip, FilterChips, SearchBox, RuleList, KvRows, NoteBox, CardFoot, Avatar, Toggle, Meter, CellMeter, Banner, Field, Eyebrow, Rows, OrgCell, Two, Txt, StepList, CodeBlock, SampleNote, Choice, btnSm, btnXs, btnSmDanger, RED} from "../../../shared/ui/index.js";
import {useSupportInbox} from "../application/useSupportInbox.js";
import {PRIORITY, TICKET_STATE} from "../domain/support-inbox.rules.js";

const TK_GRID = "62px minmax(200px,2fr) minmax(140px,1.2fr) 66px 62px 124px";

export default function SupportInboxPage() {
  const {TICKETS, CONTEXT, SI_KPIS} = useSupportInbox();
  const first = TICKETS[0];
  return (
    <FleetShell
      active="support"
      title="Support inbox"
      caption="Questions from clinics, each with the device and sync facts already attached"
      updated="Updated 1 min ago"
    >
      <SampleNote>A sketch of the idea. The value is the context panel; the ticket list itself can come from a helpdesk product.</SampleNote>
      <KpiStrip items={SI_KPIS} min={210}/>
      <div className="fl-cols">
        <div className="fl-main">
          <Card>
            <CardHead icon="chat" title="Tickets" caption="Raised from Help inside the clinic app"/>
            <Rows grid={TK_GRID} items={TICKETS} keyOf={t => t.id}
              cols={[{label: "Id"}, {label: "Subject"}, {label: "Organization"}, {label: "Priority"}, {label: "Age", right: true}, {label: "State", right: true}]}
              tone={t => (t.id === first.id ? "on" : null)}
              cells={t => [
                <Mono size={11} color={C.ink} weight={600}>{t.id}</Mono>,
                <Two a={t.subject} b={t.who}/>,
                <OrgCell {...t.org}/>,
                <Code tone={PRIORITY[t.priority].tone === "idle" ? undefined : PRIORITY[t.priority].tone}>{PRIORITY[t.priority].label}</Code>,
                <Mono size={10.5} color={C.muted}>{t.age}</Mono>,
                <Pill tone={TICKET_STATE[t.state].tone} dot={false}>{TICKET_STATE[t.state].label}</Pill>,
              ]}/>
          </Card>
          <Card>
            <CardHead icon="mail" title={`${first.id} · ${first.subject}`} caption={`${first.who} · ${first.age} ago`}/>
            <div style={{padding: "10px 14px 12px", fontSize: 12, color: C.inkSoft, lineHeight: 1.6}}>
              We saved about 30 visits on the reception PC yesterday evening. This morning the consult room PC does not show them. The reception PC still has them. Is anything lost?
            </div>
            <CardFoot>
              <span>Reply goes to the clinic by email and shows in the app.</span>
              <span style={{display: "flex", gap: 7}}>
                <a href="#audit" style={btnXs}>Start support session</a>
                <button style={{...btnXs, background: C.terra, color: C.onAccent, border: 0}}>Reply</button>
              </span>
            </CardFoot>
          </Card>
        </div>
        <div className="fl-rail">
          <Card>
            <CardHead icon="monitor" title="What Fleet already knows" caption="Attached when the ticket was raised"/>
            <KvRows rows={CONTEXT}/>
            <NoteBox>Nothing is lost: the visits are on the reception PC and will sync once migration 0146 is fixed. <a href="#releases">Open the migration</a>.</NoteBox>
          </Card>
        </div>
      </div>
    </FleetShell>
  );
}
