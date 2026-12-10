// AppReleasesPage.jsx — App releases: publish a clinic app build, roll it out, set the minimum version.
import React from "react";
import {alpha} from "../../../shared/ui/index.js";
import {C, FONT_SANS, FONT_MONO, TONE, useT, FI, Pill, Code, Card, CardHead, ColHead, Bar, Spark, Dot, OrgMark, Mono, btnLine, btnTerra, btnInk, FleetShell, navigate, KpiStrip, FilterChips, SearchBox, RuleList, KvRows, NoteBox, CardFoot, Avatar, Toggle, Meter, CellMeter, Banner, Field, Eyebrow, Rows, OrgCell, Two, Txt, StepList, CodeBlock, SampleNote, Choice, btnSm, btnXs, btnSmDanger, RED} from "../../../shared/ui/index.js";
import {useAppReleases} from "../application/useAppReleases.js";
import {RELEASE_STATE, canPromote} from "../domain/app-releases.rules.js";

const AR_GRID = "minmax(150px,1.4fr) 64px minmax(110px,1fr) minmax(110px,1fr) 62px 96px";

export default function AppReleasesPage() {
  const {RELEASES, PUBLISH_STEPS, MANIFEST, POLICY, PLATFORMS, AR_KPIS} = useAppReleases();
  return (
    <FleetShell
      active="appreleases"
      title="App releases"
      caption="Publish a clinic app build · roll it out by ring · set the minimum version"
      updated="Updated 4 min ago"
      actions={<React.Fragment>
        <a href="#releases" style={{...btnLine, textDecoration: "none"}}>Migrations</a>
        <button style={btnTerra}><FI name="upload" size={13} color={C.onAccent}/>Publish a build</button>
      </React.Fragment>}
    >
      <KpiStrip items={AR_KPIS}/>
      <div className="fl-cols">
        <div className="fl-main">
          <Card>
            <CardHead icon="rocket" title="Releases" caption="Windows · newest first"/>
            <Rows grid={AR_GRID} items={RELEASES} keyOf={r => r.v}
              cols={[{label: "Version"}, {label: "Channel"}, {label: "Published"}, {label: "Rollout"}, {label: "Devices", right: true}, {label: "State", right: true}]}
              tone={r => (r.state === "withdrawn" ? "crit" : r.state === "rolling" ? "on" : null)}
              cells={r => [
                <Two a={r.v} b={r.notes} mono/>,
                <Code tone={r.channel === "Beta" ? "info" : undefined}>{r.channel}</Code>,
                <Mono size={10.5} color={C.muted}>{r.published}</Mono>,
                <Txt>{r.rollout}</Txt>,
                <Mono size={11.5} color={C.inkSoft} weight={600}>{r.devices}</Mono>,
                <Pill tone={RELEASE_STATE[r.state].tone} dot={false}>{RELEASE_STATE[r.state].label}</Pill>,
              ]}
              sub={r => (canPromote(r) || r.state === "current") && (
                <div style={{display: "flex", justifyContent: "flex-end", gap: 7}}>
                  {canPromote(r) && <button style={btnXs}>Widen to Early ring</button>}
                  {canPromote(r) && <button style={btnXs}>Promote to Stable</button>}
                  <button style={{...btnXs, color: C.rust, border: `1px solid ${alpha(C.red, "55")}`}}>Withdraw</button>
                </div>
              )}/>
          </Card>

          <Card>
            <CardHead icon="upload" title="Publishing 5.3.0-beta.2" caption="Each step is recorded; a release is never edited in place"
              right={<Pill tone="info" dot={false}>Step 5 of 6</Pill>}/>
            <StepList steps={PUBLISH_STEPS}/>
          </Card>
        </div>

        <div className="fl-rail">
          <Card>
            <CardHead icon="terminal" title="Manifest · stable" caption="What the app reads to find an update"/>
            <div style={{padding: 12}}><CodeBlock lines={MANIFEST}/></div>
          </Card>
          <Card>
            <CardHead icon="sliders" title="Update policy" caption="Applies to every device"
              right={<button style={btnXs}>Edit</button>}/>
            <KvRows rows={POLICY}/>
          </Card>
          <Card>
            <CardHead icon="monitor" title="Platforms" caption="Where builds are distributed"/>
            <div style={{padding: "4px 0"}}>
              {PLATFORMS.map(p => (
                <div key={p.name} style={{display: "flex", alignItems: "center", gap: 10, padding: "5px 12px"}}>
                  <Dot tone={p.tone} size={7}/>
                  <div style={{flex: 1, minWidth: 0}}>
                    <div style={{fontSize: 12, fontWeight: 600}}>{p.name}</div>
                    <div className="fl-nw" style={{fontSize: 10.5, color: C.muted}}>{p.how}</div>
                  </div>
                  <Pill tone={p.tone} dot={false}>{p.state}</Pill>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </FleetShell>
  );
}
