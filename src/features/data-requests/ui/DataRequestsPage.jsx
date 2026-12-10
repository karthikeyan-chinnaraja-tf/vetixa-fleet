// DataRequestsPage.jsx — Data requests: export, correction and deletion of personal data, and org offboarding.
import React from "react";
import {C, FONT_SANS, FONT_MONO, TONE, useT, FI, Pill, Code, Card, CardHead, ColHead, Bar, Spark, Dot, OrgMark, Mono, btnLine, btnTerra, btnInk, FleetShell, navigate, KpiStrip, FilterChips, SearchBox, RuleList, KvRows, NoteBox, CardFoot, Avatar, Toggle, Meter, CellMeter, Banner, Field, Eyebrow, Rows, OrgCell, Two, Txt, StepList, CodeBlock, SampleNote, Choice, btnSm, btnXs, btnSmDanger, RED} from "../../../shared/ui/index.js";
import {useDataRequests} from "../application/useDataRequests.js";
import {REQUEST_KIND, REQUEST_STATE} from "../domain/data-requests.rules.js";

const DR_GRID = "70px 112px minmax(150px,1.3fr) minmax(150px,1.4fr) 84px 118px";

export default function DataRequestsPage() {
  const {sets, detail, retention, kpis} = useDataRequests();
  const [filter, setFilter] = React.useState("open");
  return (
    <FleetShell
      active="datarequests"
      title="Data requests"
      caption="Export, correction and deletion of personal data · the clinic is the first contact, Fleet does the work"
      updated="Updated 10 min ago"
      actions={<button style={btnTerra}><FI name="plus" size={13} color={C.onAccent}/>Log a request</button>}
    >
      <KpiStrip items={kpis} min={210}/>
      <div className="fl-cols">
        <div className="fl-main">
          <Card>
            <CardHead icon="clipboard" title="Requests" caption="Each has a due date from the day it was received"/>
            <FilterChips value={filter} onChange={setFilter} chips={[
              {id: "open", label: "Open", n: sets.open.length, accent: true},
              {id: "done", label: "Done", n: sets.done.length},
              {id: "all", label: "All", n: sets.all.length},
            ]}/>
            <Rows grid={DR_GRID} items={sets[filter]} keyOf={r => r.id}
              cols={[{label: "Id"}, {label: "Kind"}, {label: "Organization"}, {label: "About"}, {label: "Due"}, {label: "State", right: true}]}
              tone={r => (r.id === detail.id ? "on" : null)}
              cells={r => [
                <Mono size={11} color={C.ink} weight={600}>{r.id}</Mono>,
                <Code tone={REQUEST_KIND[r.kind].tone === "idle" ? undefined : REQUEST_KIND[r.kind].tone}>{REQUEST_KIND[r.kind].label}</Code>,
                <OrgCell {...r.org} sub={`received ${r.received}`}/>,
                <Two a={r.subject} b={r.from}/>,
                <Mono size={10.5} color={r.due.includes("5 days") ? C.rust : C.muted}>{r.due}</Mono>,
                <Pill tone={REQUEST_STATE[r.state].tone} dot={false}>{REQUEST_STATE[r.state].label}</Pill>,
              ]}/>
          </Card>

          <Card>
            <CardHead icon="shield" title={`${detail.id} · delete a pet owner's data`} caption={`${detail.request.org.name} · ${detail.request.subject}`}
              right={<button style={{...btnXs, background: C.terra, color: C.onAccent, border: 0}}>Run the next step</button>}/>
            <StepList steps={detail.steps}/>
            <NoteBox>Clinical records under a retention rule are kept and detached from the owner's contact details. Nothing is hard-deleted before the hold ends.</NoteBox>
          </Card>
        </div>

        <div className="fl-rail">
          <Card>
            <CardHead icon="clock" title="Retention · Maple Vet Group" caption="Set per org · sample values"
              right={<button style={btnXs}>Edit</button>}/>
            <KvRows rows={retention}/>
            <NoteBox>Sample periods only. Set the real ones with legal advice before go-live.</NoteBox>
          </Card>
          <Card>
            <CardHead icon="list" title="Rules" caption="For every request"/>
            <RuleList rules={[
              "The clinic confirms who is asking. Fleet never contacts a pet owner.",
              "An export is a signed link that expires in 7 days.",
              "A deletion reaches devices through sync, as tombstones.",
              "Every step is written to the audit log with the request id.",
            ]}/>
          </Card>
        </div>
      </div>
    </FleetShell>
  );
}
