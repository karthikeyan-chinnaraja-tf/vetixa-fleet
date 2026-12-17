// SettingsPage.jsx — Console settings: who you are signed in as, your preferences, the team and what each role may do.
import React from "react";
import {C, FI, Pill, Code, Card, CardHead, ColHead, Dot, Mono, btnLine, FleetShell, KvRows, NoteBox, Avatar, Remote, SampleTag, btnSm} from "../../../shared/ui/index.js";
import {useTheme, THEMES, Choice, useMenu} from "../../../shared/ui/index.js";
import {timeAgo} from "../../../shared/domain/time.js";
import {roleLabel} from "../../../shared/domain/fleetRoles.js";
import {useSettings, usePreferences, useAccount} from "../application/useSettings.js";
import {ROLES, PERMISSIONS, PREFERENCES, can} from "../domain/settings.rules.js";

const PM_GRID = "minmax(200px,1fr) 64px 64px 80px";
const TM_GRID = "minmax(160px,1.5fr) 84px 84px minmax(90px,0.8fr)";

function Mark({yes}) {
  return (
    <span aria-label={yes ? "Allowed" : "Not allowed"} style={{
      width: 17, height: 17, borderRadius: 99, display: "inline-flex", alignItems: "center", justifyContent: "center",
      background: yes ? C.sageDark : "transparent", border: yes ? 0 : `1.5px solid ${C.line}`,
    }}>{yes && <FI name="check" size={10} color={C.onAccent} stroke={3}/>}</span>
  );
}

function SaveState({saving, live, onRetry}) {
  if (!live) return <span style={{fontSize: 10.5, color: C.muted}}>Sample mode: kept on this page only</span>;
  if (saving.status === "saving") return <span role="status" style={{fontSize: 10.5, color: C.muted}}>Saving…</span>;
  if (saving.status === "saved") return <span role="status" style={{fontSize: 10.5, color: C.sageDark, fontWeight: 600}}>Saved</span>;
  if (saving.status === "error") {
    return (
      <span role="alert" style={{display: "inline-flex", alignItems: "center", gap: 8, flexWrap: "wrap", fontSize: 10.5, color: C.redInk}}>
        Not saved: {saving.error.message}
        <button style={{...btnSm, padding: "2px 9px", fontSize: 10.5}} onClick={onRetry}>Try again</button>
      </span>
    );
  }
  return <span style={{fontSize: 10.5, color: C.muted}}>Saved to your Fleet account</span>;
}

// The theme and side menu stay in this browser. The rest is saved to the person's Fleet account as it is chosen.
function PreferencesCard({stored, live}) {
  const [theme, setTheme] = useTheme();
  const menu = useMenu();
  const {prefs, saving, choose, retry} = usePreferences(stored);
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
      <CardHead icon="sliders" title="My preferences" caption="Only for you" right={<SaveState saving={saving} live={live} onRetry={retry}/>}/>
      {row("Theme", "This browser", <Choice options={labels} value={THEMES[theme].label}
        onChange={label => setTheme(Object.values(THEMES).find(t => t.label === label).id)}/>)}
      {row("Side menu", "This browser · Ctrl B switches", <Choice options={["Open", "Collapsed"]} value={menu.collapsed ? "Collapsed" : "Open"}
        onChange={label => menu.setCollapsed(label === "Collapsed")}/>)}
      {PREFERENCES.map(o => row(o.label, o.hint, <Choice options={o.options} value={prefs[o.id]} onChange={v => choose(o.id, v)}/>))}
      <NoteBox style={{marginTop: 9}}>The theme and side menu are kept in this browser. The other choices are stored with your Fleet account and follow you to any browser. Fleet stores them today and does not act on them yet.</NoteBox>
    </Card>
  );
}

function SignedInCard({me, live}) {
  const account = useAccount();
  return (
    <Card>
      <CardHead icon="key" title="Signed in as" caption="Fleet's own sign-in, separate from the clinic app"/>
      <div style={{display: "flex", alignItems: "center", gap: 10, padding: "8px 12px 4px"}}>
        <Avatar name={me.displayName} size={30}/>
        <div style={{minWidth: 0, flex: 1}}>
          <div className="fl-nw" style={{fontSize: 12.5, fontWeight: 600}}>{me.displayName}</div>
          <div className="fl-nw" title={me.email} style={{fontSize: 10.5, color: C.muted}}>{me.email}</div>
        </div>
        <Code>{roleLabel(me.role)}</Code>
      </div>
      <div style={{padding: "4px 12px 10px", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap"}}>
        {account.canSignOut
          ? <button style={btnSm} onClick={account.signOut}>Sign out</button>
          : <span style={{fontSize: 10.5, color: C.muted, lineHeight: 1.5}}>{live ? "Local sign-in: there is no password and nothing to sign out of." : "Sample mode: nobody is signed in."}</span>}
      </div>
    </Card>
  );
}

function EnvironmentCard({live, sampleRows}) {
  const env = useAccount().environment;
  if (!live || !env) return <Card><CardHead icon="server" title="Environment" caption="Read-only"/><KvRows rows={sampleRows}/></Card>;
  return (
    <Card>
      <CardHead icon="server" title="Environment" caption="From config.json and the admin API"/>
      <KvRows rows={[
        ["Stage", env.label, env.prod ? "crit" : undefined],
        ["Admin API", <span key="api" title={env.apiUrl} style={{minWidth: 0, maxWidth: 170, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"}}><Mono size={11} color={C.ink} weight={600}>{env.apiUrl.replace(/^https?:\/\//, "")}</Mono></span>],
        ["Sign-in", env.hostedSignIn ? "Hosted sign-in" : "Local header, no password"],
        ["Tenancy", "schema-per-org"],
      ]}/>
    </Card>
  );
}

function SettingsBody({data}) {
  const live = data.source === "api";
  const {DEFAULTS, ENVIRONMENT, SECURITY, INTEGRATIONS} = data.sampleCards;
  const sampleTag = live ? <SampleTag/> : null;
  return (
    <div className="fl-cols">
      <div className="fl-main">
        <Card>
          <CardHead icon="users" title="Team" caption="Everyone who can sign in to Fleet"
            right={live ? null : <button style={btnSm}><FI name="plus" size={12} color={C.inkSoft}/>Invite</button>}/>
          <ColHead grid={TM_GRID} gap={10} cols={[{label: "Person"}, {label: "Role"}, {label: "Status"}, {label: "Last seen"}]}/>
          {data.team.length === 0 && <div style={{padding: "12px 14px", fontSize: 12, color: C.muted}}>Nobody is on the team yet.</div>}
          {data.team.map((p, i) => (
            <div key={p.id} style={{
              display: "grid", gridTemplateColumns: TM_GRID, gap: 10, alignItems: "center", padding: "6px 14px",
              borderBottom: i === data.team.length - 1 ? "none" : `1px solid ${C.lineSoft}`,
            }}>
              <div style={{display: "flex", alignItems: "center", gap: 10, minWidth: 0}}>
                <Avatar name={p.name}/>
                <div style={{minWidth: 0}}>
                  <div className="fl-nw" style={{fontSize: 12, fontWeight: 600}}>{p.name}</div>
                  <div className="fl-nw" style={{fontSize: 10.5, color: C.muted}}>{p.email}</div>
                </div>
              </div>
              <div><Code>{p.roleLabel}</Code></div>
              <div><Pill tone={p.active ? "ok" : "idle"} dot={false}>{p.active ? "Active" : "Disabled"}</Pill></div>
              <div className="fl-nw"><Mono size={10.5} color={C.muted}>{p.lastSeenAt ? timeAgo(p.lastSeenAt) : "Never"}</Mono></div>
            </div>
          ))}
          {live && <div style={{padding: "6px 14px", background: C.cardAlt, borderTop: `1px solid ${C.line}`, fontSize: 11, color: C.muted, lineHeight: 1.5}}>Adding a person, disabling one and changing a role cannot be done from Fleet yet.</div>}
        </Card>

        <Card>
          <CardHead icon="shieldCheck" title="Role permissions" caption="Three roles. Most of these actions arrive in later phases"/>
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
            right={sampleTag || <a href="#configuration" style={btnSm}>All configuration<FI name="arrowUR" size={11} color={C.inkSoft}/></a>}/>
          <KvRows rows={DEFAULTS}/>
        </Card>
      </div>

      <div className="fl-rail">
        <SignedInCard me={data.me} live={live}/>
        <PreferencesCard stored={data.me.preferences} live={live}/>
        <EnvironmentCard live={live} sampleRows={ENVIRONMENT}/>
        <Card>
          <CardHead icon="shield" title="Security" caption="Applies to everyone on the team" right={sampleTag}/>
          <KvRows rows={SECURITY}/>
        </Card>
        <Card>
          <CardHead icon="layers" title="Integrations" caption="Services Fleet reads from or sends through" right={sampleTag}/>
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
  );
}

export default function SettingsPage() {
  const remote = useSettings();
  const live = !!remote.data && remote.data.source === "api";
  return (
    <FleetShell
      active="settings"
      wired
      title="Console settings"
      caption="Who can use Fleet, what each role may do, and your own preferences"
      updated={live || !remote.data ? undefined : "Last changed 9 days ago by a.menon"}
      actions={live || !remote.data ? null : <button style={btnLine}><FI name="edit" size={13} color={C.inkSoft}/>Edit settings</button>}
    >
      <Remote remote={remote} what="console settings">{data => <SettingsBody data={data}/>}</Remote>
    </FleetShell>
  );
}
