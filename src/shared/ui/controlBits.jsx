// controlBits.jsx — parts shared by the pages that change flags and settings: an override form for one organization,
// a small on or off mark, and a line saying who changed something and why.
import React from "react";
import {C, Mono} from "./opsBits.jsx";
import {Code} from "./fleetBits.jsx";
import {ReasonForm, ChoiceField, TextField} from "./actionBits.jsx";
import {formatDateTime, timeAgo} from "../domain/time.js";

export const OnOff = ({on}) => <Code tone={on ? "ok" : undefined}>{on ? "on" : "off"}</Code>;

// "who · when · why", for a change the API recorded. Nothing when nobody changed it.
export function ChangedLine({by, at, reason, prefix = "Changed by"}) {
  if (!by && !at) return null;
  return (
    <div style={{fontSize: 10.5, color: C.muted, lineHeight: 1.45, overflowWrap: "anywhere"}}>
      {prefix} {by || "someone"}{at ? <span title={formatDateTime(at)}> · {timeAgo(at)}</span> : null}{reason ? ` · ${reason}` : ""}
    </div>
  );
}

// Sets one organization's own value: on or off for a flag, a number for a setting. With `orgs` the organization is
// chosen; without it the form is for one organization already known. onSubmit(organizationId, value, reason).
export function OverrideForm({id, title, intro, orgs, organizationId, kind = "onoff", unit, valueProblem, initial, submitLabel = "Save", action, onSubmit, onCancel}) {
  const [org, setOrg] = React.useState(orgs ? "" : organizationId);
  const [value, setValue] = React.useState(initial == null ? (kind === "onoff" ? "on" : "") : String(initial));
  const problem = kind === "number" && valueProblem ? valueProblem(value) : null;
  const ready = !!org && !problem;
  const reset = () => { if (action && action.status === "error") action.reset(); };
  const send = reason => onSubmit(org, kind === "onoff" ? value === "on" : Number(String(value).trim()), reason);
  return (
    <ReasonForm id={id} title={title} intro={intro} submitLabel={submitLabel} action={action} ready={ready} onSubmit={send} onCancel={onCancel}>
      {orgs && <ChoiceField id={`${id}-org`} label="Organization" value={org} onChange={v => { setOrg(v); reset(); }}
        options={[{value: "", label: orgs.length ? "Choose an organization" : "No organization to choose"}, ...orgs.map(o => ({value: o.id, label: o.name}))]}/>}
      {kind === "onoff"
        ? <ChoiceField id={`${id}-value`} label="For this organization" value={value} onChange={v => { setValue(v); reset(); }} options={[{value: "on", label: "On"}, {value: "off", label: "Off"}]}/>
        : <TextField id={`${id}-value`} label={`Value, in ${unit}`} value={value} onChange={v => { setValue(v); reset(); }} problem={value === "" ? null : problem} mono/>}
    </ReasonForm>
  );
}

export const AgoAt = ({iso}) => (iso ? <span className="fl-nw" title={formatDateTime(iso)}><Mono size={10.5} color={C.muted}>{timeAgo(iso)}</Mono></span> : null);
