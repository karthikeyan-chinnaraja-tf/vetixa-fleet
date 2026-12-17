// ConfigurationLive.jsx — api mode: the four fleet-wide switches and the settings some code reads, with each
// organization's own values. Only an Engineer changes them; every change needs a reason.
import React from "react";
import {C, FI, Pill, Card, CardHead, Mono, KpiStrip, RuleList, NoteBox, CardFoot, Remote, LoadingCard, ErrorCard, btnSm, btnXs,
  ReasonForm, TextField, NoteField, DoneLine, RoleLine, OverrideForm, ChangedLine} from "../../../shared/ui/index.js";
import {settingValueProblem, withUnit} from "../../../shared/domain/controls.js";
import {useSwitches, useSettings, useSetSwitch, useSetSetting, useSettingOverride} from "../application/useConfiguration.js";
import {switchInfo, orderSwitches, switchPill, switchStopsWork, bannerProblem, configKpis, settingOverrideChoices} from "../domain/configuration.rules.js";

const sectionLabel = {fontSize: 10, fontWeight: 700, letterSpacing: 0.6, textTransform: "uppercase", color: C.muted};

function SwitchRow({w, can, remote, last}) {
  const info = switchInfo(w.key);
  const pill = switchPill(w);
  const flip = useSetSwitch(remote);
  const [open, setOpen] = React.useState(null);
  const [message, setMessage] = React.useState(w.message);
  const toggle = id => { flip.reset(); setMessage(w.message); setOpen(o => (o === id ? null : id)); };
  React.useEffect(() => { if (flip.status === "done") setOpen(null); }, [flip.status]);
  const banner = w.key === "MAINTENANCE_BANNER";
  const turningOn = open === "flip" && !w.enabled;
  const needsMessage = banner && (turningOn || open === "message");
  const messageProblem = needsMessage ? bannerProblem(message) : null;
  return (
    <div style={{padding: "8px 12px", borderBottom: last ? "none" : `1px solid ${C.lineSoft}`, borderLeft: `3px solid ${switchStopsWork(w) ? (banner ? C.terra : C.red) : "transparent"}`}}>
      <div style={{display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap"}}>
        <span style={{fontSize: 12, fontWeight: 600, flex: "1 1 auto", minWidth: 0}}>{info.label}</span>
        <Pill tone={pill.tone} dot={false}>{pill.label}</Pill>
      </div>
      <div style={{fontSize: 11.5, color: C.inkSoft, lineHeight: 1.45, marginTop: 3}}>{w.enabled ? info.on : info.off}</div>
      {banner && w.enabled && w.message && <div style={{fontSize: 11.5, color: C.ink, lineHeight: 1.45, marginTop: 4, padding: "5px 8px", borderRadius: 7, background: C.cardAlt, border: `1px solid ${C.line}`, overflowWrap: "anywhere"}}>{w.message}</div>}
      <div style={{marginTop: 3}}><ChangedLine by={w.changedBy} at={w.changedAt} reason={w.reason}/></div>
      {can && (
        <div style={{display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6}}>
          <button style={btnXs} aria-expanded={open === "flip"} onClick={() => toggle("flip")}>{w.enabled ? (banner ? "Take the banner down…" : "Pause…") : (banner ? "Show a banner…" : "Turn back on…")}</button>
          {banner && w.enabled && <button style={btnXs} aria-expanded={open === "message"} onClick={() => toggle("message")}>Change the message…</button>}
        </div>
      )}
      {open && (
        <div style={{marginTop: 7}}>
          <ReasonForm id={`switch-${w.key}`} title={open === "message" ? "Change the banner's message" : `${w.enabled ? (banner ? "Take down" : "Pause") : (banner ? "Show" : "Turn on")}: ${info.label.toLowerCase()}`}
            intro={`${open === "message" ? info.on : w.enabled ? info.off : info.on} This affects every organization. It needs a sign-in from the last 15 minutes.`}
            submitLabel={open === "message" ? "Save the message" : w.enabled ? (banner ? "Take it down" : "Pause it") : (banner ? "Show the banner" : "Turn it on")}
            danger={!banner && w.enabled} ready={!messageProblem} action={flip}
            onSubmit={reason => flip.run(w.key, open === "message" ? true : !w.enabled, reason, needsMessage ? message : null)} onCancel={() => setOpen(null)}>
            {needsMessage && <NoteField id={`switch-${w.key}-message`} label="Message in the clinic app" value={message} onChange={v => { setMessage(v); if (flip.status === "error") flip.reset(); }} rows={2}
              placeholder="Maintenance on Saturday from 01:00 to 02:00. The app keeps working offline." hint={messageProblem || "Shown as a banner in every clinic app until it is taken down."}/>}
          </ReasonForm>
        </div>
      )}
      {flip.status === "done" && flip.result && <div style={{marginTop: 6}}><DoneLine>{switchInfo(flip.result.key).label}: {switchPill(flip.result).label.toLowerCase()}. {flip.result.enabled ? info.on : info.off}</DoneLine></div>}
    </div>
  );
}

function SwitchesCard({remote, can}) {
  return (
    <Card>
      <CardHead icon="pause" title="Fleet-wide switches" caption="One flip affects every organization"/>
      {remote.status === "loading" && <div style={{padding: 10}}><LoadingCard what="the switches"/></div>}
      {remote.status === "error" && <div style={{padding: 10}}><ErrorCard error={remote.error} what="the switches" onRetry={remote.reload}/></div>}
      {remote.status === "ready" && orderSwitches(remote.data).map((w, i, all) => <SwitchRow key={w.key} w={w} can={can} remote={remote} last={i === all.length - 1}/>)}
      <CardFoot><span>Each flip needs the Engineer role, a sign-in from the last 15 minutes and a reason. It is in Fleet activity.</span></CardFoot>
    </Card>
  );
}

function SettingChange({s, remote, onClose}) {
  const change = useSetSetting(remote);
  const [value, setValue] = React.useState(String(s.value));
  const problem = settingValueProblem(s, value);
  const same = !problem && Number(value.trim()) === s.value;
  return (
    <ReasonForm id={`setting-${s.key}`} title={`Change: ${s.label}`} intro={`From ${s.min} to ${s.max} ${s.unit}. The built-in default is ${withUnit(s.defaultValue, s.unit)}.`}
      submitLabel="Save the value" ready={!problem && !same} action={change} onSubmit={reason => change.run(s.key, Number(value.trim()), reason)} onCancel={onClose}>
      <TextField id={`setting-${s.key}-value`} label={`Fleet value, in ${s.unit}`} value={value} onChange={v => { setValue(v); if (change.status === "error") change.reset(); }} problem={problem} mono/>
      {change.status === "done" && <DoneLine>Saved: {withUnit(change.result.value, change.result.unit)} for every organization without its own value.</DoneLine>}
    </ReasonForm>
  );
}

function SettingBlock({s, can, remote, orgs, last}) {
  const [open, setOpen] = React.useState(null);
  const override = useSettingOverride(remote);
  const toggle = id => { override.reset(); setOpen(o => (o === id ? null : id)); };
  React.useEffect(() => { if (override.status === "done") setOpen(null); }, [override.status]);
  const changed = s.value !== s.defaultValue;
  const choices = settingOverrideChoices(orgs, s);
  return (
    <div style={{padding: "9px 14px 10px", borderBottom: last ? "none" : `1px solid ${C.lineSoft}`, display: "flex", flexDirection: "column", gap: 6}}>
      <div style={{display: "flex", alignItems: "flex-start", gap: "4px 12px", flexWrap: "wrap"}}>
        <div style={{flex: "1 1 240px", minWidth: 0}}>
          <div style={{fontSize: 12.5, fontWeight: 600, lineHeight: 1.35}}>{s.label}</div>
          <div style={{overflowWrap: "anywhere"}}><Mono size={10.5} color={C.muted}>{s.key}</Mono></div>
        </div>
        <div style={{textAlign: "right"}}>
          <Mono size={13} weight={700} color={changed ? C.terraInk : C.ink}>{withUnit(s.value, s.unit)}</Mono>
          <div style={{fontSize: 10.5, color: C.muted}}>{changed ? `default ${withUnit(s.defaultValue, s.unit)}` : "the built-in default"}</div>
        </div>
      </div>
      <div style={{display: "flex", gap: "4px 14px", flexWrap: "wrap", fontSize: 11, color: C.inkSoft}}>
        <span>Limits {s.min} to {s.max} {s.unit}</span>
        <span>Read by {s.usedBy}</span>
        <Pill tone={s.overridable ? "info" : "idle"} dot={false}>{s.overridable ? "An organization may have its own value" : "Same for every organization"}</Pill>
      </div>
      <ChangedLine by={s.changedBy} at={s.changedAt} reason={s.reason}/>
      {s.overridable && (
        <div style={{display: "flex", flexDirection: "column", gap: 5, paddingLeft: 10, borderLeft: `2px solid ${C.lineSoft}`}}>
          <div style={sectionLabel}>Organizations with their own value</div>
          {s.overrides.length === 0 && <div style={{fontSize: 11.5, color: C.muted}}>None. Every organization uses the fleet value.</div>}
          {s.overrides.map(o => (
            <div key={o.organizationId} style={{display: "flex", alignItems: "flex-start", gap: 8, flexWrap: "wrap"}}>
              <div style={{flex: "1 1 220px", minWidth: 0}}>
                <div style={{display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap"}}><span style={{fontSize: 11.5, fontWeight: 600}}>{o.organization}</span><Mono size={11.5} weight={600} color={C.terraInk}>{withUnit(o.value, s.unit)}</Mono></div>
                <ChangedLine by={o.changedBy} at={o.changedAt} reason={o.reason}/>
              </div>
              {can && <button style={btnXs} aria-expanded={open === o.organizationId} onClick={() => toggle(o.organizationId)}>Remove…</button>}
              {open === o.organizationId && (
                <div style={{flexBasis: "100%"}}>
                  <ReasonForm id={`setting-${s.key}-rm-${o.organizationId}`} title={`Remove ${o.organization}'s own value`} intro={`It goes back to the fleet value, ${withUnit(s.value, s.unit)}.`}
                    submitLabel="Remove its value" action={override} onSubmit={reason => override.run(s.key, o.organizationId, null, reason)} onCancel={() => setOpen(null)}/>
                </div>
              )}
            </div>
          ))}
          {can && open !== "add" && <div><button style={btnSm} onClick={() => toggle("add")}><FI name="plus" size={12} color={C.inkSoft}/>Give an organization its own value…</button></div>}
          {can && open === "add" && (
            <OverrideForm id={`setting-${s.key}-add`} title={`An organization's own value: ${s.label}`} intro={`From ${s.min} to ${s.max} ${s.unit}. It wins over the fleet value for that organization.`}
              orgs={choices} kind="number" unit={s.unit} valueProblem={v => settingValueProblem(s, v)} submitLabel="Save its value" action={override}
              onSubmit={(org, value, reason) => override.run(s.key, org, value, reason)} onCancel={() => setOpen(null)}/>
          )}
          {override.status === "done" && override.result && <DoneLine>Saved. {override.result.overrides.length} {override.result.overrides.length === 1 ? "organization has" : "organizations have"} their own value.</DoneLine>}
        </div>
      )}
      {can && open !== "change" && <div><button style={btnSm} onClick={() => toggle("change")}>Change the fleet value…</button></div>}
      {can && open === "change" && <SettingChange s={s} remote={remote} onClose={() => setOpen(null)}/>}
    </div>
  );
}

function SettingsCard({remote, can, orgs}) {
  return (
    <Card>
      <CardHead icon="sliders" title="Settings" caption="Only the settings some code reads"/>
      {remote.status === "loading" && <div style={{padding: 10}}><LoadingCard what="the settings"/></div>}
      {remote.status === "error" && <div style={{padding: 10}}><ErrorCard error={remote.error} what="the settings" onRetry={remote.reload}/></div>}
      {remote.status === "ready" && remote.data.map((s, i) => <SettingBlock key={s.key} s={s} can={can} remote={remote} orgs={orgs} last={i === remote.data.length - 1}/>)}
      <NoteBox>Only these settings exist because only these have code that reads them. A value nothing reads would look like policy and change nothing. The design's other settings are a sample and show in sample mode only.</NoteBox>
    </Card>
  );
}

export function ConfigurationLive({page, perms}) {
  const switches = useSwitches();
  const settings = useSettings();
  const kpis = configKpis(switches.status === "ready" ? switches.data : null, settings.status === "ready" ? settings.data : null);
  return (
    <React.Fragment>
      {kpis.length > 0 && <KpiStrip items={kpis} min={170}/>}
      <div className="fl-cols">
        <div className="fl-main">
          <SettingsCard remote={settings} can={perms.can("setSetting")} orgs={page.orgs}/>
        </div>
        <div className="fl-rail">
          <SwitchesCard remote={switches} can={perms.can("setSwitch")}/>
          {!perms.can("setSwitch") && <Card pad="10px 12px"><RoleLine>Flipping a switch and changing a setting need the Engineer role. You can read them all.</RoleLine></Card>}
          <Card>
            <CardHead icon="layers" title="Which value wins" caption="For one organization"/>
            <RuleList rules={[
              "The organization's own value, where the setting allows one.",
              "Else the fleet value on this page.",
              "Else the built-in default, which ships with the code.",
              "Every change needs a reason and is in Fleet activity.",
            ]}/>
          </Card>
        </div>
      </div>
    </React.Fragment>
  );
}
