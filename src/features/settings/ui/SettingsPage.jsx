// SettingsPage.jsx — Console settings: team, role permissions, defaults for new orgs, integrations.
import React from "react";
import {C, FONT_SANS, FONT_MONO, TONE, useT, FI, Pill, Code, Card, CardHead, ColHead, Bar, Spark, Dot, OrgMark, Mono, btnLine, btnTerra, btnInk, FleetShell, navigate, KpiStrip, FilterChips, SearchBox, RuleList, KvRows, NoteBox, CardFoot, Avatar, Toggle, Meter, CellMeter, Banner, Field, Eyebrow, btnSm, btnXs, btnSmDanger, RED} from "../../../shared/ui/index.js";
import {useTheme, THEMES, Choice, useMenu} from "../../../shared/ui/index.js";
import {useSettings} from "../application/useSettings.js";
import {ROLES, can} from "../domain/settings.rules.js";

const PM_GRID = "minmax(200px,1fr) 70px 80px";
const TM_GRID = "minmax(160px,1.5fr) 84px 76px minmax(80px,0.8fr)";

function Mark({yes}) {
  return (
    <span aria-label={yes ? "Allowed" : "Not allowed"} style={{
      width: 17, height: 17, borderRadius: 99, display: "inline-flex", alignItems: "center", justifyContent: "center",
      background: yes ? C.sageDark : "transparent", border: yes ? 0 : `1.5px solid ${C.line}`,
    }}>{yes && <FI name="check" size={10} color={C.onAccent} stroke={3}/>}</span>
  );
}

// Per-person choices. Only the theme is wired in the prototype; the rest keep their state on this page.
function PreferencesCard({options}) {
  const [theme, setTheme] = useTheme();
  const menu = useMenu();
  const [prefs, setPrefs] = React.useState(() => Object.fromEntries(options.map(o => [o.id, o.value])));
  const labels = Object.values(THEMES).map(t => t.label);
  const row = (label, hint, control) => (
    <div key={label} style={{padding: "6px 12px", borderBottom: `1px solid ${C.lineSoft}`}}>
      <div style={{display: "flex", alignItems: "baseline", gap: 8, marginBottom: 5}}>
        <span style={{fontSize: 11.5, fontWeight: 600}}>{label}</span>
        {hint && <span className="fl-nw" style={{fontSize: 10.5, color: C.muted, minWidth: 0}}>{hint}</span>}
      </div>
      {control}
    </div>
  );
  return (
    <Card>
      <CardHead icon="sliders" title="My preferences" caption="Only for you, on every device you sign in on"/>
      {row("Theme", "", <Choice options={labels} value={THEMES[theme].label}
        onChange={label => setTheme(Object.values(THEMES).find(t => t.label === label).id)}/>)}
      {row("Side menu", "Ctrl B switches", <Choice options={["Open", "Collapsed"]} value={menu.collapsed ? "Collapsed" : "Open"}
        onChange={label => menu.setCollapsed(label === "Collapsed")}/>)}
      {options.map(o => row(o.label, o.hint, <Choice options={o.options} value={prefs[o.id]} onChange={v => setPrefs(p => ({...p, [o.id]: v}))}/>))}
      <NoteBox style={{marginTop: 9}}>The theme and side menu are saved in this browser today. The rest need a preferences row per person in the admin API.</NoteBox>
    </Card>
  );
}

export default function SettingsPage() {
  const {TEAM, PERMISSIONS, DEFAULTS, ENVIRONMENT, SECURITY, INTEGRATIONS, PREFERENCES} = useSettings();
  return (
    <FleetShell
      active="settings"
      title="Console settings"
      caption="Who can use Fleet, what each role may do, and the defaults a new org starts with"
      updated="Last changed 9 days ago by a.menon"
      actions={<button style={btnLine}><FI name="edit" size={13} color={C.inkSoft}/>Edit settings</button>}
    >
      <div className="fl-cols">
        <div className="fl-main">
          <Card>
            <CardHead icon="users" title="Team" caption="Fleet has its own sign-in, separate from the clinic app"
              right={<button style={btnSm}><FI name="plus" size={12} color={C.inkSoft}/>Invite</button>}/>
            <ColHead grid={TM_GRID} gap={10} cols={[{label: "Person"}, {label: "Role"}, {label: "MFA"}, {label: "Last seen"}]}/>
            {TEAM.map((p, i) => (
              <div key={p.mail} style={{
                display: "grid", gridTemplateColumns: TM_GRID, gap: 10, alignItems: "center", padding: "6px 14px",
                borderBottom: i === TEAM.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
              }}>
                <div style={{display: "flex", alignItems: "center", gap: 10, minWidth: 0}}>
                  <Avatar name={p.name}/>
                  <div style={{minWidth: 0}}>
                    <div className="fl-nw" style={{fontSize: 12, fontWeight: 600}}>{p.name}</div>
                    <div className="fl-nw" style={{fontSize: 10.5, color: C.muted}}>{p.mail}</div>
                  </div>
                </div>
                <div><Code>{p.role}</Code></div>
                <div><Pill tone={p.mfa ? "ok" : "crit"} dot={false}>{p.mfa ? "On" : "Missing"}</Pill></div>
                <div className="fl-nw"><Mono size={10.5} color={C.muted}>{p.last}</Mono></div>
              </div>
            ))}
          </Card>

          <Card>
            <CardHead icon="shieldCheck" title="Role permissions" caption="Enforced by the admin API on every call"/>
            <ColHead grid={PM_GRID} gap={10} cols={[{label: "Action"}, ...ROLES.map(r => ({label: r, right: true}))]}/>
            {PERMISSIONS.map((p, i) => (
              <div key={p.action} style={{
                display: "grid", gridTemplateColumns: PM_GRID, gap: 10, alignItems: "center", padding: "6px 14px",
                borderBottom: i === PERMISSIONS.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
              }}>
                <div style={{display: "flex", alignItems: "center", gap: 8, minWidth: 0, flexWrap: "wrap"}}>
                  <span style={{fontSize: 12, color: C.ink}}>{p.action}</span>
                  {p.note && <Code tone="warn">{p.note}</Code>}
                </div>
                {ROLES.map(r => <div key={r} style={{display: "flex", justifyContent: "flex-end"}}><Mark yes={can(p, r)}/></div>)}
              </div>
            ))}
          </Card>

          <Card>
            <CardHead icon="wand" title="Defaults for a new organization" caption="Pre-filled in the provisioning wizard; each can be changed per org"
              right={<a href="#configuration" style={btnSm}>All configuration<FI name="arrowUR" size={11} color={C.inkSoft}/></a>}/>
            <KvRows rows={DEFAULTS}/>
          </Card>
        </div>

        <div className="fl-rail">
          <PreferencesCard options={PREFERENCES}/>
          <Card>
            <CardHead icon="server" title="Environment" caption="Read-only"/>
            <KvRows rows={ENVIRONMENT}/>
          </Card>
          <Card>
            <CardHead icon="shield" title="Security" caption="Applies to everyone on the team"/>
            <KvRows rows={SECURITY}/>
            <NoteBox>One teammate has no MFA and is blocked from danger actions until it is set up.</NoteBox>
          </Card>
          <Card>
            <CardHead icon="layers" title="Integrations" caption="Services Fleet reads from or sends through"/>
            <div style={{padding: "4px 0"}}>
              {INTEGRATIONS.map(g => (
                <div key={g.name} style={{display: "flex", alignItems: "center", gap: 10, padding: "5px 12px"}}>
                  <Dot tone={g.tone} size={7}/>
                  <div style={{flex: 1, minWidth: 0}}>
                    <div style={{fontSize: 12, fontWeight: 600}}>{g.name}</div>
                    <div style={{fontSize: 10.5, color: g.tone === "ok" ? C.muted : C.rust, lineHeight: 1.4}}>{g.detail}</div>
                  </div>
                  <Pill tone={g.tone} dot={false}>{g.state}</Pill>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </FleetShell>
  );
}
