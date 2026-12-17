// OrgControlsTabs.jsx — an organization's Flags and Configuration tabs against the admin API: what each flag gives
// this organization and why, and each setting's value here. An Engineer sets this organization's own value.
import React from "react";
import {C, Pill, Code, Card, CardHead, Mono, KpiStrip, NoteBox, CardFoot, Rows, Two, Remote, btnXs,
  ReasonForm, DoneLine, RoleLine, OverrideForm, OnOff, ChangedLine} from "../../../shared/ui/index.js";
import {flagKind, rolloutWords, settingFor, settingValueProblem, withUnit, SETTING_SOURCE} from "../../../shared/domain/controls.js";
import {useOrgFlags, useOrgSettings, useOrgPermissions, useOrgFlagOverride, useOrgSettingOverride} from "../application/useOrgDetail.js";
import {orgFlags, orgFlagWhy, orgFlagCounts} from "../domain/org-detail.rules.js";

const FLAG_GRID = "minmax(170px,1.5fr) 84px minmax(96px,0.8fr) 50px minmax(160px,1.4fr)";

function FlagChange({row, org, remote}) {
  const [open, setOpen] = React.useState(null);
  const change = useOrgFlagOverride(remote);
  React.useEffect(() => { if (change.status === "done") setOpen(null); }, [change.status]);
  const f = row.flag;
  return (
    <div style={{display: "flex", flexDirection: "column", gap: 6}}>
      <div style={{display: "flex", gap: 6, flexWrap: "wrap"}}>
        <button style={btnXs} aria-expanded={open === "set"} onClick={() => { change.reset(); setOpen(o => (o === "set" ? null : "set")); }}>{row.source === "override" ? "Change the override…" : "Override…"}</button>
        {row.source === "override" && <button style={btnXs} aria-expanded={open === "remove"} onClick={() => { change.reset(); setOpen(o => (o === "remove" ? null : "remove")); }}>Remove…</button>}
      </div>
      {open === "set" && (
        <OverrideForm id={`of-${f.key}`} title={`Override ${f.key} for ${org.name}`} intro="An override wins over the ring and the default." organizationId={org.id} initial={row.on ? "on" : "off"}
          submitLabel="Save the override" action={change} onSubmit={(id, on, reason) => change.run(f.key, id, on, reason)} onCancel={() => setOpen(null)}/>
      )}
      {open === "remove" && (
        <ReasonForm id={`of-${f.key}-rm`} title={`Remove the override for ${org.name}`} intro="It goes back to what its ring and the default give it."
          submitLabel="Remove the override" action={change} onSubmit={reason => change.run(f.key, org.id, null, reason)} onCancel={() => setOpen(null)}/>
      )}
      {change.status === "done" && <DoneLine>Saved. It reaches this organization's clinic apps at their next sync.</DoneLine>}
    </div>
  );
}

export function OrgFlagsLive({detail}) {
  const org = detail.org;
  const flags = useOrgFlags();
  const perms = useOrgPermissions();
  const can = perms.can("overrideFlag") && org.status !== "DELETED";
  return (
    <Remote remote={flags} what="feature flags">{list => {
      const rows = orgFlags(list, org);
      const n = orgFlagCounts(rows);
      return (
        <React.Fragment>
          <KpiStrip min={170} items={[
            {label: "Flags on here", value: String(n.on), sub: `of ${n.total} flags`, tone: "idle"},
            {label: "Overrides", value: String(n.overrides), sub: "set for this organization", tone: n.overrides ? "info" : "idle"},
            {label: "Ring", value: org.ring == null ? "None" : String(org.ring), sub: "flags rolled out to it are on", tone: "idle"},
          ]}/>
          <Card>
            <CardHead icon="flag" title="Feature flags for this organization" caption="As the admin API resolves them: an override, then the ring, then the default"
              right={<a href="#flags" style={btnXs}>All flags</a>}/>
            {rows.length === 0 ? <div style={{padding: "12px 14px", fontSize: 12, color: C.muted}}>There are no flags yet.</div> : (
              <Rows grid={FLAG_GRID} gap={10} items={rows} keyOf={r => r.flag.key}
                cols={[{label: "Flag"}, {label: "Kind"}, {label: "Rollout"}, {label: "Default"}, {label: "Here, and why"}]}
                tone={r => (r.source === "override" ? "on" : null)}
                cells={r => {
                  const kind = flagKind(r.flag.kind);
                  return [
                    <Two a={r.flag.key} b={r.flag.description} mono/>,
                    <Code tone={kind.tone === "idle" ? undefined : kind.tone}>{kind.label}</Code>,
                    <span className="fl-nw" style={{fontSize: 11.5, color: r.flag.rolloutRing == null ? C.muted : C.inkSoft}}>{rolloutWords(r.flag.rolloutRing)}</span>,
                    <OnOff on={r.flag.defaultEnabled}/>,
                    <div style={{minWidth: 0}}>
                      <div style={{display: "flex", alignItems: "center", gap: 7}}><Pill tone={r.on ? "ok" : "idle"} dot={false}>{r.on ? "On" : "Off"}</Pill></div>
                      <div style={{fontSize: 10.5, color: C.muted, marginTop: 2, lineHeight: 1.4}}>{orgFlagWhy(r, org)}</div>
                    </div>,
                  ];
                }}
                sub={r => (r.source === "override" || can ? (
                  <div style={{display: "flex", flexDirection: "column", gap: 4}}>
                    {r.source === "override" && <ChangedLine prefix="Override set by" by={r.override.setBy} at={r.override.setAt} reason={r.override.reason}/>}
                    {can && <FlagChange row={r} org={org} remote={flags}/>}
                  </div>
                ) : null)}
              />
            )}
            <CardFoot><span>Archived flags are no longer sent to the clinic app, so they are not listed. Flags are engineering's switch, separate from the subscription.</span></CardFoot>
          </Card>
          {!perms.can("overrideFlag") && <Card pad="10px 12px"><RoleLine>Overriding a flag for this organization needs the Engineer role.</RoleLine></Card>}
        </React.Fragment>
      );
    }}</Remote>
  );
}

function SettingHere({s, org, can, remote, last}) {
  const [open, setOpen] = React.useState(null);
  const change = useOrgSettingOverride(remote);
  React.useEffect(() => { if (change.status === "done") setOpen(null); }, [change.status]);
  const here = settingFor(s, org.id);
  return (
    <div style={{padding: "9px 14px 10px", borderBottom: last ? "none" : `1px solid ${C.lineSoft}`, borderLeft: `3px solid ${here.source === "own" ? C.terra : "transparent"}`, display: "flex", flexDirection: "column", gap: 5}}>
      <div style={{display: "flex", alignItems: "flex-start", gap: "4px 12px", flexWrap: "wrap"}}>
        <div style={{flex: "1 1 240px", minWidth: 0}}>
          <div style={{fontSize: 12.5, fontWeight: 600, lineHeight: 1.35}}>{s.label}</div>
          <div style={{overflowWrap: "anywhere"}}><Mono size={10.5} color={C.muted}>{s.key}</Mono></div>
        </div>
        <div style={{textAlign: "right"}}>
          <Mono size={13} weight={700} color={here.source === "own" ? C.terraInk : C.ink}>{withUnit(here.value, s.unit)}</Mono>
          <div style={{fontSize: 10.5, color: C.muted}}>{SETTING_SOURCE[here.source]}</div>
        </div>
      </div>
      <div style={{fontSize: 11, color: C.inkSoft}}>Fleet value {withUnit(s.value, s.unit)} · default {withUnit(s.defaultValue, s.unit)} · limits {s.min} to {s.max} · read by {s.usedBy}</div>
      {here.override && <ChangedLine prefix="Set by" by={here.override.changedBy} at={here.override.changedAt} reason={here.override.reason}/>}
      {!s.overridable && <div style={{fontSize: 11, color: C.muted}}>The same for every organization: it is changed on Configuration.</div>}
      {s.overridable && can && (
        <div style={{display: "flex", gap: 6, flexWrap: "wrap"}}>
          <button style={btnXs} aria-expanded={open === "set"} onClick={() => { change.reset(); setOpen(o => (o === "set" ? null : "set")); }}>{here.override ? "Change its own value…" : "Give it its own value…"}</button>
          {here.override && <button style={btnXs} aria-expanded={open === "remove"} onClick={() => { change.reset(); setOpen(o => (o === "remove" ? null : "remove")); }}>Remove…</button>}
        </div>
      )}
      {open === "set" && (
        <OverrideForm id={`os-${s.key}`} title={`${org.name}'s own value`} intro={`From ${s.min} to ${s.max} ${s.unit}. It wins over the fleet value here.`} organizationId={org.id}
          kind="number" unit={s.unit} valueProblem={v => settingValueProblem(s, v)} initial={here.value} submitLabel="Save its value" action={change}
          onSubmit={(id, value, reason) => change.run(s.key, id, value, reason)} onCancel={() => setOpen(null)}/>
      )}
      {open === "remove" && (
        <ReasonForm id={`os-${s.key}-rm`} title={`Remove ${org.name}'s own value`} intro={`It goes back to the fleet value, ${withUnit(s.value, s.unit)}.`}
          submitLabel="Remove its value" action={change} onSubmit={reason => change.run(s.key, org.id, null, reason)} onCancel={() => setOpen(null)}/>
      )}
      {change.status === "done" && <DoneLine>Saved. {s.label}: {withUnit(settingFor(change.result, org.id).value, s.unit)} here.</DoneLine>}
    </div>
  );
}

export function OrgConfigLive({detail}) {
  const org = detail.org;
  const settings = useOrgSettings();
  const perms = useOrgPermissions();
  const can = perms.can("overrideSetting") && org.status !== "DELETED";
  return (
    <Remote remote={settings} what="settings">{list => (
      <React.Fragment>
        <Card>
          <CardHead icon="sliders" title="Settings for this organization" caption="Its own value where it has one, else the fleet value" right={<a href="#configuration" style={btnXs}>Configuration</a>}/>
          {list.map((s, i) => <SettingHere key={s.key} s={s} org={org} can={can} remote={settings} last={i === list.length - 1}/>)}
          <NoteBox>Only the settings some code reads are listed. Settings the clinic owner controls in the clinic app are not in the admin API, so they are not shown.</NoteBox>
        </Card>
        {!perms.can("overrideSetting") && <Card pad="10px 12px"><RoleLine>Giving this organization its own value needs the Engineer role.</RoleLine></Card>}
      </React.Fragment>
    )}</Remote>
  );
}
