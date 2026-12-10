// AnnouncementsPage.jsx — notices shown inside the clinic app: maintenance windows, what's new, billing changes.
import React from "react";
import {alpha} from "../../../shared/ui/index.js";
import {C, FONT_SANS, FONT_MONO, TONE, useT, FI, Pill, Code, Card, CardHead, ColHead, Bar, Spark, Dot, OrgMark, Mono, btnLine, btnTerra, btnInk, FleetShell, navigate, KpiStrip, FilterChips, SearchBox, RuleList, KvRows, NoteBox, CardFoot, Avatar, Toggle, Meter, CellMeter, Banner, Field, Eyebrow, Rows, OrgCell, Two, Txt, StepList, CodeBlock, SampleNote, Choice, btnSm, btnXs, btnSmDanger, RED} from "../../../shared/ui/index.js";
import {useAnnouncements} from "../application/useAnnouncements.js";
import {KIND, STATE} from "../domain/announcements.rules.js";

const AN_GRID = "minmax(200px,2fr) 96px minmax(110px,1fr) minmax(110px,1fr) 64px 84px";

export default function AnnouncementsPage() {
  const {sets, kpis} = useAnnouncements();
  const [filter, setFilter] = React.useState("all");
  const [kind, setKind] = React.useState("Maintenance");
  return (
    <FleetShell
      active="announcements"
      title="Announcements"
      caption="Notices shown inside the clinic app · to every org or a chosen few"
      updated="Updated 2 min ago"
      actions={<button style={btnTerra}><FI name="plus" size={13} color={C.onAccent}/>New announcement</button>}
    >
      <KpiStrip items={kpis} min={200}/>
      <div className="fl-cols">
        <div className="fl-main">
          <Card>
            <CardHead icon="bell" title="Announcements" caption="Newest first"/>
            <FilterChips value={filter} onChange={setFilter} chips={[
              {id: "all", label: "All", n: sets.all.length}, {id: "live", label: "Live", n: sets.live.length},
              {id: "scheduled", label: "Scheduled", n: sets.scheduled.length}, {id: "draft", label: "Drafts", n: sets.draft.length},
              {id: "ended", label: "Ended", n: sets.ended.length},
            ]}/>
            <Rows grid={AN_GRID} items={sets[filter]} keyOf={a => a.id}
              cols={[{label: "Title"}, {label: "Kind"}, {label: "Audience"}, {label: "Shown"}, {label: "Seen", right: true}, {label: "State", right: true}]}
              tone={a => (a.state === "live" && a.kind === "maintenance" ? "warn" : null)}
              cells={a => [
                <Two a={a.title} b={`${a.id} · ${a.channels}`}/>,
                <Code tone={KIND[a.kind].tone === "idle" ? undefined : KIND[a.kind].tone}>{KIND[a.kind].label}</Code>,
                <Txt>{a.audience}</Txt>,
                <Mono size={10.5} color={C.muted}>{a.show}</Mono>,
                <Mono size={11.5} color={C.inkSoft} weight={600}>{a.seen ? a.seen + "%" : "—"}</Mono>,
                <Pill tone={STATE[a.state].tone} dot={false}>{STATE[a.state].label}</Pill>,
              ]}/>
            <CardFoot><span>A device that is offline sees a notice after its next sync. Only one banner shows at a time; maintenance wins.</span></CardFoot>
          </Card>

          <Card>
            <CardHead icon="monitor" title="How it looks in the clinic app" caption="Preview of the live maintenance notice"/>
            <div style={{padding: 12}}>
              <div style={{display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", borderRadius: 10, background: alpha(C.terraSoft, "55"), border: `1px solid ${C.terraSoft}`}}>
                <FI name="alert" size={15} color={C.rust}/>
                <div style={{flex: 1, minWidth: 0, fontSize: 12, color: C.ink, lineHeight: 1.45}}>
                  <strong>Scheduled maintenance on Saturday 13 Dec, 01:00 to 02:00.</strong> You can keep working. Changes will sync when it ends.
                </div>
                <button style={btnXs}>Got it</button>
              </div>
            </div>
          </Card>
        </div>

        <div className="fl-rail">
          <Card>
            <CardHead icon="edit" title="Compose" caption="Draft · not saved"/>
            <div style={{padding: "10px 12px 12px", display: "flex", flexDirection: "column", gap: 9}}>
              <Field id="an-title" label="Title · required" placeholder="Short and specific"/>
              <Field id="an-body" label="Message" placeholder="What changes for the clinic, and when"/>
              <div>
                <Eyebrow style={{marginBottom: 5}}>Kind</Eyebrow>
                <Choice options={["Maintenance", "What's new", "Billing", "Notice"]} value={kind} onChange={setKind}/>
              </div>
              <Field id="an-aud" label="Audience" value="All orgs" readOnly tail={<FI name="chevDown" size={13} color={C.muted}/>} hint="Or a ring, selected orgs, or owners and admins only."/>
              <Field id="an-from" label="Show from · until" value="12 Dec 09:00 · 13 Dec 02:00"/>
              {[["In-app banner", true], ["Email to owners", true], ["WhatsApp to owners", false], ["Ask users to acknowledge", false]].map(([l, on]) => (
                <div key={l} style={{display: "flex", alignItems: "center", gap: 10}}>
                  <span style={{flex: 1, fontSize: 11.5, color: C.inkSoft}}>{l}</span>
                  <Toggle on={on} label={l}/>
                </div>
              ))}
              <div style={{display: "flex", gap: 7}}>
                <button style={{...btnTerra, flex: 1, justifyContent: "center"}}>Schedule</button>
                <button style={btnLine}>Save draft</button>
              </div>
            </div>
          </Card>
          <Card>
            <CardHead icon="list" title="Rules" caption="Kept short on purpose"/>
            <RuleList rules={[
              "Scheduling a migration ring suggests a maintenance notice for those orgs.",
              "Kind decides the look: maintenance is amber, what's new opens once on launch.",
              "Every announcement has an end date. Nothing stays up forever.",
            ]}/>
          </Card>
        </div>
      </div>
    </FleetShell>
  );
}
