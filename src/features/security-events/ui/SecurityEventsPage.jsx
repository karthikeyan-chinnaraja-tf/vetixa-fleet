// SecurityEventsPage.jsx — Security events: sign-in trouble, new devices and role changes across every org.
import React from "react";
import {C, FONT_SANS, FONT_MONO, TONE, useT, FI, Pill, Code, Card, CardHead, ColHead, Bar, Spark, Dot, OrgMark, Mono, btnLine, btnTerra, btnInk, FleetShell, navigate, KpiStrip, FilterChips, SearchBox, RuleList, KvRows, NoteBox, CardFoot, Avatar, Toggle, Meter, CellMeter, Banner, Field, Eyebrow, Rows, OrgCell, Two, Txt, StepList, CodeBlock, SampleNote, Choice, btnSm, btnXs, btnSmDanger, RED} from "../../../shared/ui/index.js";
import {useSecurityEvents} from "../application/useSecurityEvents.js";
import {EVENT} from "../domain/security-events.rules.js";

const SE_GRID = "58px minmax(150px,1.3fr) minmax(150px,1.3fr) 120px 96px";

export default function SecurityEventsPage() {
  const {sets, byOrg, thresholds, kpis} = useSecurityEvents();
  const [filter, setFilter] = React.useState("review");
  const max = byOrg[0].n;
  return (
    <FleetShell
      active="security"
      title="Security events"
      caption="Sign-in trouble, new devices and role changes in the clinic app · across every org"
      updated="Updated just now"
      actions={<button style={btnLine}><FI name="download" size={13} color={C.inkSoft}/>Export</button>}
    >
      <KpiStrip items={kpis} min={210}/>
      <div className="fl-cols">
        <div className="fl-main">
          <Card>
            <CardHead icon="shield" title="Events" caption="Today · times in IST"/>
            <FilterChips value={filter} onChange={setFilter} chips={[
              {id: "review", label: "Needs review", n: sets.review.length, accent: true},
              {id: "lockouts", label: "Lockouts", n: sets.lockouts.length},
              {id: "roles", label: "Role changes", n: sets.roles.length},
              {id: "all", label: "All", n: sets.all.length},
            ]}>
              <SearchBox placeholder="User, org or device…"/>
            </FilterChips>
            <Rows grid={SE_GRID} items={sets[filter]} keyOf={e => e.id}
              cols={[{label: "When"}, {label: "Organization"}, {label: "User"}, {label: "Event"}, {label: "", right: true}]}
              tone={e => (e.review ? (e.kind === "lockout" ? "crit" : "warn") : null)}
              cells={e => [
                <Mono size={10.5} color={C.muted}>{e.t}</Mono>,
                <OrgCell {...e.org} sub={e.where}/>,
                <Mono size={10.5} color={C.ink} weight={600}>{e.user}</Mono>,
                <Code tone={EVENT[e.kind].tone === "idle" ? undefined : EVENT[e.kind].tone}>{EVENT[e.kind].label}</Code>,
                e.review ? <Pill tone="warn" dot={false}>Review</Pill> : <Txt soft>{e.reviewed ? "Reviewed" : "No action"}</Txt>,
              ]}
              sub={e => (
                <div style={{display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap"}}>
                  <span style={{flex: 1, minWidth: 220, fontSize: 11, color: C.inkSoft, lineHeight: 1.4}}>{e.detail}</span>
                  {e.review && <button style={btnXs}>Mark reviewed</button>}
                  {e.review && <button style={btnXs}>{e.kind === "lockout" ? "Send reset link" : "Sign out everywhere"}</button>}
                </div>
              )}/>
            <CardFoot><span>Fleet sees events, not passwords. A reset link always goes to the user's own email.</span></CardFoot>
          </Card>
        </div>

        <div className="fl-rail">
          <Card>
            <CardHead icon="users" title="Failed sign-ins by org" caption="Last 24h · top five"/>
            <div style={{padding: "6px 12px 8px", display: "flex", flexDirection: "column", gap: 7}}>
              {byOrg.map(o => (
                <div key={o.code}>
                  <div style={{display: "flex", alignItems: "baseline", gap: 8, marginBottom: 3}}>
                    <span className="fl-nw" style={{flex: 1, fontSize: 11.5, color: C.inkSoft, minWidth: 0}}>{o.org.name}</span>
                    <Mono size={11} color={C.ink} weight={600}>{o.n}</Mono>
                  </div>
                  <Bar pct={(o.n / max) * 100} tone={o.n > 50 ? "warn" : "ok"}/>
                </div>
              ))}
            </div>
          </Card>
          <Card>
            <CardHead icon="key" title="What Fleet can do to a user" caption="Each action is audited and emailed to the org owner"/>
            <RuleList rules={[
              "Sign out everywhere: revokes every refresh token.",
              "Send a password reset link.",
              "Lock the account until the owner unlocks it.",
              "Revoke one device. Its local data is wiped on next launch.",
            ]}/>
          </Card>
          <Card>
            <CardHead icon="sliders" title="Thresholds" caption="Same for every org"/>
            <KvRows rows={thresholds}/>
          </Card>
        </div>
      </div>
    </FleetShell>
  );
}
