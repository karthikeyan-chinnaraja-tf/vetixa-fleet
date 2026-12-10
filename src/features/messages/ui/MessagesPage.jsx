// MessagesPage.jsx — Messages & templates: approval per language, sender setup per org, and one message's trail.
import React from "react";
import {C, FONT_SANS, FONT_MONO, TONE, useT, FI, Pill, Code, Card, CardHead, ColHead, Bar, Spark, Dot, OrgMark, Mono, btnLine, btnTerra, btnInk, FleetShell, navigate, KpiStrip, FilterChips, SearchBox, RuleList, KvRows, NoteBox, CardFoot, Avatar, Toggle, Meter, CellMeter, Banner, Field, Eyebrow, Rows, OrgCell, Two, Txt, StepList, CodeBlock, SampleNote, Choice, btnSm, btnXs, btnSmDanger, RED} from "../../../shared/ui/index.js";
import {useMessages} from "../application/useMessages.js";
import {APPROVAL} from "../domain/messages.rules.js";

const TP_GRID = "minmax(170px,1.6fr) minmax(110px,0.9fr) minmax(130px,1.2fr) 64px 92px";

export default function MessagesPage() {
  const {sets, trail, senders, kpis} = useMessages();
  const [filter, setFilter] = React.useState("all");
  return (
    <FleetShell
      active="messages"
      title="Messages & templates"
      caption="WhatsApp, SMS and email templates · approval per language · who sends as what"
      updated="Updated 3 min ago"
      actions={<React.Fragment>
        <a href="#sync" style={{...btnLine, textDecoration: "none"}}>Delivery queues</a>
        <button style={btnTerra}><FI name="plus" size={13} color={C.onAccent}/>New template</button>
      </React.Fragment>}
    >
      <KpiStrip items={kpis} min={200}/>
      <div className="fl-cols">
        <div className="fl-main">
          <Card>
            <CardHead icon="chat" title="Templates" caption="A template is only as good as its worst language"/>
            <FilterChips value={filter} onChange={setFilter} chips={[
              {id: "all", label: "All", n: sets.all.length},
              {id: "attention", label: "Needs attention", n: sets.attention.length, accent: true},
              {id: "whatsapp", label: "WhatsApp", n: sets.whatsapp.length},
              {id: "sms", label: "SMS", n: sets.sms.length},
            ]}/>
            <Rows grid={TP_GRID} items={sets[filter]} keyOf={t => t.id}
              cols={[{label: "Template"}, {label: "Channels"}, {label: "Languages"}, {label: "Sent 24h", right: true}, {label: "State", right: true}]}
              tone={t => (t.state === "rejected" ? "crit" : null)}
              cells={t => [
                <Two a={t.id} b={`${t.purpose} · changed ${t.changed}`} mono/>,
                <Txt>{t.channels}</Txt>,
                <div style={{display: "flex", gap: 4, flexWrap: "wrap"}}>
                  {t.langs.map(l => <Code key={l.l} tone={l.s === "approved" ? "ok" : APPROVAL[l.s].tone}>{l.l}</Code>)}
                </div>,
                <Mono size={11.5} color={C.inkSoft}>{t.sent.toLocaleString()}</Mono>,
                <Pill tone={APPROVAL[t.state].tone} dot={false}>{APPROVAL[t.state].label}</Pill>,
              ]}
              sub={t => t.state === "rejected" && (
                <div style={{display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap"}}>
                  <span style={{flex: 1, minWidth: 200, fontSize: 11, color: C.rust, lineHeight: 1.4}}>Messages in a rejected language fall back to SMS or English until it is approved.</span>
                  <button style={btnXs}>See the rejection</button>
                  <button style={btnXs}>Edit and resubmit</button>
                </div>
              )}/>
          </Card>

          <Card>
            <CardHead icon="search" title="Trace one message" caption="By phone number or job id"
              right={<SearchBox placeholder="job_7f21c0"/>}/>
            <div style={{display: "flex", gap: 16, padding: "8px 14px 0", flexWrap: "wrap"}}>
              {[["Job", trail.id], ["To", trail.to], ["Org", trail.org], ["Template", trail.template]].map(([k, v]) => (
                <div key={k}><Eyebrow>{k}</Eyebrow><Mono size={11.5} color={C.ink} weight={600}>{v}</Mono></div>
              ))}
            </div>
            <StepList steps={trail.steps}/>
          </Card>
        </div>

        <div className="fl-rail">
          <Card>
            <CardHead icon="users" title="Senders by org" caption="4 of 40 shown"
              right={<button style={btnXs}>All</button>}/>
            {senders.map((s, i) => (
              <div key={s.code} style={{padding: "6px 12px", borderBottom: i === senders.length - 1 ? "none" : `1px solid ${C.lineSoft}`}}>
                <div className="fl-nw" style={{fontSize: 12, fontWeight: 600}}>{s.org.name}</div>
                <div style={{display: "flex", gap: 5, marginTop: 4, flexWrap: "wrap"}}>
                  <Code tone={s.wa === "Own number" ? "ok" : undefined}>WA · {s.wa}</Code>
                  <Code>SMS · {s.sms}</Code>
                  <Code>Mail · {s.mail}</Code>
                </div>
              </div>
            ))}
          </Card>
          <Card>
            <CardHead icon="shield" title="Sending rules" caption="Checked before a job is queued"/>
            <RuleList rules={[
              "The recipient's consent for that channel is on file.",
              "No reminders between 21:00 and 08:00. Sign-in codes are exempt.",
              "Language follows the recipient, not the clinic.",
              "A queued message keeps the template it was created with.",
            ]}/>
          </Card>
        </div>
      </div>
    </FleetShell>
  );
}
