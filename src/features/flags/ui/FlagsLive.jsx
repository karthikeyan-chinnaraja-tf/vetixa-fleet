// FlagsLive.jsx — api mode: the flags the admin API holds, who has each one and why, and the changes an Engineer makes.
import React from "react";
import {C, FI, Pill, Code, Card, CardHead, Bar, Mono, KpiStrip, FilterChips, RuleList, CardFoot, Rows, Two, Remote, btnSm, btnXs, btnTerra, btnRed, btnOff,
  ReasonForm, TextField, ChoiceField, ActionProblem, DoneLine, RoleLine, OverrideForm, OnOff, ChangedLine, AgoAt} from "../../../shared/ui/index.js";
import {rolloutWords, ROLLOUT_CHOICES, flagKind, flagKeyProblem, descriptionProblem} from "../../../shared/domain/controls.js";
import {useFlagOrganizations, useCreateFlag, useUpdateFlag, useArchiveFlag, useFlagOverride} from "../application/useFlags.js";
import {liveFlagState, liveFlagChips, filterFlags, liveFlagKpis, overrideChoices, flagChange, EMPTY_NEW_FLAG, toFlagInput} from "../domain/flags.rules.js";

const GRID = "minmax(170px,1.6fr) 84px 50px minmax(96px,0.9fr) minmax(96px,1fr) 64px 64px";
const pct = f => (f.organizationCount ? (f.enabledCount / f.organizationCount) * 100 : 0);

function Overrides({flag, can, remote, orgs}) {
  const [open, setOpen] = React.useState(null);
  const override = useFlagOverride(remote);
  const toggle = id => { override.reset(); setOpen(o => (o === id ? null : id)); };
  const choices = orgs.status === "ready" ? overrideChoices(orgs.data, flag) : [];
  return (
    <div style={{display: "flex", flexDirection: "column", gap: 6}}>
      <div style={{fontSize: 10, fontWeight: 700, letterSpacing: 0.6, textTransform: "uppercase", color: C.muted}}>Overrides</div>
      {flag.overrides.length === 0 && <div style={{fontSize: 11.5, color: C.muted}}>No organization has its own value. Rings and the default decide.</div>}
      {flag.overrides.map(o => (
        <div key={o.organizationId} style={{display: "flex", alignItems: "flex-start", gap: 8, flexWrap: "wrap"}}>
          <div style={{flex: "1 1 220px", minWidth: 0}}>
            <div style={{display: "flex", alignItems: "center", gap: 7}}><span className="fl-nw" style={{fontSize: 11.5, fontWeight: 600, minWidth: 0}}>{o.organization}</span><OnOff on={o.enabled}/></div>
            <ChangedLine prefix="Set by" by={o.setBy} at={o.setAt} reason={o.reason}/>
          </div>
          {can && !flag.archived && <button style={btnXs} aria-expanded={open === o.organizationId} onClick={() => toggle(o.organizationId)}>Remove…</button>}
          {open === o.organizationId && (
            <div style={{flexBasis: "100%"}}>
              <ReasonForm id={`flag-${flag.key}-rm-${o.organizationId}`} title={`Remove the override for ${o.organization}`} intro="The organization goes back to what its ring and the default give it."
                submitLabel="Remove the override" action={override} onSubmit={reason => override.run(flag.key, o.organizationId, null, reason)} onCancel={() => setOpen(null)}/>
            </div>
          )}
        </div>
      ))}
      {can && !flag.archived && (
        <div>
          {open !== "add" && <button style={btnSm} onClick={() => toggle("add")}><FI name="plus" size={12} color={C.inkSoft}/>Add an override…</button>}
          {open === "add" && (
            <Remote remote={orgs} what="organizations">{() => (
              <OverrideForm id={`flag-${flag.key}-add`} title={`Override ${flag.key} for one organization`} intro="An override wins over the ring and the default."
                orgs={choices} submitLabel="Save the override" action={override} onSubmit={(org, on, reason) => override.run(flag.key, org, on, reason)} onCancel={() => setOpen(null)}/>
            )}</Remote>
          )}
        </div>
      )}
      {override.status === "done" && override.result && override.result.key === flag.key && <DoneLine>Saved. {flag.key} is now on for {override.result.enabledCount} of {override.result.organizationCount} organizations.</DoneLine>}
    </div>
  );
}

function EditFlag({flag, remote}) {
  const update = useUpdateFlag(remote);
  const [form, setForm] = React.useState({description: flag.description, defaultEnabled: flag.defaultEnabled ? "on" : "off", rolloutRing: flag.rolloutRing == null ? "" : String(flag.rolloutRing)});
  const set = key => value => { setForm(f => ({...f, [key]: value})); if (update.status !== "running") update.reset(); };
  const change = flagChange(flag, form);
  const problem = descriptionProblem(form.description);
  const off = !change || !!problem || update.status === "running";
  return (
    <div style={{display: "flex", flexDirection: "column", gap: 8, padding: "9px 12px", background: C.cardAlt, border: `1px solid ${C.line}`, borderRadius: 10}}>
      <div style={{fontSize: 12.5, fontWeight: 600}}>Change {flag.key}</div>
      <TextField id={`flag-${flag.key}-desc`} label="What it switches" value={form.description} onChange={set("description")} problem={problem}/>
      <div style={{display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 8}}>
        <ChoiceField id={`flag-${flag.key}-default`} label="Default" value={form.defaultEnabled} onChange={set("defaultEnabled")} options={[{value: "off", label: "Off"}, {value: "on", label: "On"}]}/>
        <ChoiceField id={`flag-${flag.key}-ring`} label="Rollout" value={form.rolloutRing} onChange={set("rolloutRing")} options={ROLLOUT_CHOICES}/>
      </div>
      <div style={{fontSize: 10.5, color: C.muted, lineHeight: 1.45}}>A ring in the rollout turns the flag on for its organizations. Organizations outside it follow the default.</div>
      {update.status === "error" && <ActionProblem error={update.error}/>}
      <div style={{display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center"}}>
        <button style={{...btnTerra, ...(off ? btnOff : null)}} disabled={off} onClick={() => update.run(flag.key, change)}>{update.status === "running" ? "Saving…" : "Save changes"}</button>
        {update.status === "done" && <DoneLine>Saved. It reaches each clinic app at its next sync.</DoneLine>}
      </div>
    </div>
  );
}

function ArchiveFlag({flag, remote}) {
  const archive = useArchiveFlag(remote);
  const [open, setOpen] = React.useState(false);
  if (!open) return <div><button style={btnSm} onClick={() => setOpen(true)}><FI name="box" size={12} color={C.inkSoft}/>Archive…</button></div>;
  const running = archive.status === "running";
  return (
    <div style={{display: "flex", flexDirection: "column", gap: 8, padding: "9px 12px", background: C.cardAlt, border: `1px solid ${C.line}`, borderRadius: 10}}>
      <div style={{fontSize: 12.5, fontWeight: 600}}>Archive {flag.key}</div>
      <div style={{fontSize: 11.5, color: C.inkSoft, lineHeight: 1.5}}>
        The clinic app no longer receives it, so the code reads its own fallback. {flag.overrides.length ? `Its ${flag.overrides.length} ${flag.overrides.length === 1 ? "override is" : "overrides are"} removed. ` : ""}The flag is kept for the record and cannot be changed again.
      </div>
      {archive.status === "error" && <ActionProblem error={archive.error}/>}
      <div style={{display: "flex", gap: 8, flexWrap: "wrap"}}>
        <button style={{...btnRed, ...(running ? btnOff : null)}} disabled={running} onClick={() => archive.run(flag.key)}>{running ? "Sending…" : "Archive"}</button>
        <button style={btnSm} onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </div>
  );
}

function FlagDetail({flag, can, remote, orgs}) {
  return (
    <div style={{display: "flex", flexDirection: "column", gap: 10, padding: "4px 0 6px"}}>
      <ChangedLine prefix="Created by" by={flag.createdBy} at={flag.createdAt}/>
      {flag.archived && <div style={{fontSize: 11.5, color: C.inkSoft, lineHeight: 1.45}}>Archived. It is no longer sent to the clinic app and cannot be changed.</div>}
      <Overrides flag={flag} can={can} remote={remote} orgs={orgs}/>
      {can && !flag.archived && <EditFlag flag={flag} remote={remote}/>}
      {can && !flag.archived && <ArchiveFlag flag={flag} remote={remote}/>}
    </div>
  );
}

function FlagList({page, remote, can, showArchived, setShowArchived}) {
  const [filter, setFilter] = React.useState("all");
  const [open, setOpen] = React.useState(null);
  const orgs = useFlagOrganizations();
  const rows = filterFlags(page.flags, filter);
  return (
    <Card>
      <CardHead icon="flag" title="Flags" caption="Open a flag to see its overrides and change it"
        right={<button style={btnSm} aria-pressed={showArchived} onClick={() => { setFilter("all"); setShowArchived(!showArchived); }}>{showArchived ? "Hide archived" : "Show archived"}</button>}/>
      <div style={{background: C.cardAlt}}><FilterChips chips={liveFlagChips(page.flags)} value={filter} onChange={setFilter}/></div>
      {rows.length === 0
        ? <div style={{padding: "12px 14px", fontSize: 12, color: C.muted}}>{page.flags.length ? "No flag is in this list." : "There are no flags yet."}</div>
        : <Rows grid={GRID} gap={10} items={rows} keyOf={f => f.key}
          cols={[{label: "Flag"}, {label: "Kind"}, {label: "Default"}, {label: "Rollout"}, {label: "On for"}, {label: "Overrides", right: true}, {label: "", right: true}]}
          tone={f => (open === f.key ? "on" : null)}
          cells={f => {
            const state = liveFlagState(f);
            const kind = flagKind(f.kind);
            return [
              <Two a={f.key} b={f.description} mono/>,
              <Code tone={kind.tone === "idle" ? undefined : kind.tone}>{kind.label}</Code>,
              <OnOff on={f.defaultEnabled}/>,
              <span className="fl-nw" style={{fontSize: 11.5, color: f.rolloutRing == null ? C.muted : C.inkSoft}}>{rolloutWords(f.rolloutRing)}</span>,
              <div style={{minWidth: 0, width: "100%"}}>
                <div style={{display: "flex", alignItems: "center", gap: 6, marginBottom: 4}}><Mono size={10.5} color={C.inkSoft}>{f.enabledCount} of {f.organizationCount}</Mono>{state.id === "archived" && <Pill tone="idle" dot={false}>Archived</Pill>}</div>
                <Bar pct={pct(f)} tone={state.id === "some" ? "info" : "ok"}/>
              </div>,
              <Mono size={11.5} color={f.overrides.length ? C.terraInk : C.muted} weight={600}>{f.overrides.length}</Mono>,
              <button style={btnXs} aria-expanded={open === f.key} onClick={() => setOpen(o => (o === f.key ? null : f.key))}>{open === f.key ? "Close" : "Open"}</button>,
            ];
          }}
          sub={f => (open === f.key ? <FlagDetail flag={f} can={can} remote={remote} orgs={orgs}/> : null)}
        />}
      <CardFoot><span>On for counts the organizations that are live, being set up or suspended, after rings and overrides.{page.flags.length ? <React.Fragment> Last change to a flag: <AgoAt iso={page.flags.reduce((a, f) => (f.updatedAt > a ? f.updatedAt : a), "")}/>.</React.Fragment> : null}</span></CardFoot>
    </Card>
  );
}

function NewFlag({remote}) {
  const create = useCreateFlag(remote);
  const [form, setForm] = React.useState(EMPTY_NEW_FLAG);
  const [touched, setTouched] = React.useState(false);
  const set = key => value => { setTouched(true); setForm(f => ({...f, [key]: value})); if (create.status !== "running") create.reset(); };
  const keyProblem = flagKeyProblem(form.key.trim());
  const descProblem = descriptionProblem(form.description);
  const off = !!keyProblem || !!descProblem || create.status === "running";
  return (
    <Card>
      <CardHead icon="plus" title="New flag" caption="Engineer"/>
      <div style={{padding: "9px 12px 10px", display: "flex", flexDirection: "column", gap: 9}}>
        <TextField id="nf-key" label="Key" value={form.key} onChange={set("key")} placeholder="visit_v2_flow" mono problem={touched && form.key ? keyProblem : null}
          hint="Lower-case letters, digits and underscores. The clinic app reads the flag by this key; it cannot be changed later."/>
        <TextField id="nf-desc" label="What it switches" value={form.description} onChange={set("description")} placeholder="Six-stage visit flow with sign-off" problem={touched && form.description ? descProblem : null}/>
        <div style={{display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 8}}>
          <ChoiceField id="nf-kind" label="Kind" value={form.kind} onChange={set("kind")} options={[{value: "RELEASE", label: "Release"}, {value: "OPS", label: "Ops"}, {value: "KILL_SWITCH", label: "Kill switch"}]}/>
          <ChoiceField id="nf-default" label="Default" value={form.defaultEnabled} onChange={set("defaultEnabled")} options={[{value: "off", label: "Off"}, {value: "on", label: "On"}]}/>
        </div>
        <ChoiceField id="nf-ring" label="Rollout" value={form.rolloutRing} onChange={set("rolloutRing")} options={ROLLOUT_CHOICES}/>
        {create.status === "error" && <ActionProblem error={create.error}/>}
        <div style={{display: "flex", gap: 8, flexWrap: "wrap"}}>
          <button style={{...btnTerra, ...(off ? btnOff : null)}} disabled={off} onClick={() => create.run(toFlagInput(form))}>{create.status === "running" ? "Creating…" : "Create the flag"}</button>
        </div>
        {create.status === "done" && create.result && (
          <DoneLine>{create.result.key} created. It reaches each clinic app at its next sync. <button style={{...btnXs, marginLeft: 4}} onClick={() => { create.reset(); setForm(EMPTY_NEW_FLAG); setTouched(false); }}>Create another</button></DoneLine>
        )}
      </div>
    </Card>
  );
}

export function FlagsLive({page, remote, perms, showArchived, setShowArchived}) {
  const can = perms.can("changeFlag");
  return (
    <React.Fragment>
      <KpiStrip items={liveFlagKpis(page.flags)} min={170}/>
      <div className="fl-cols">
        <div className="fl-main">
          <FlagList page={page} remote={remote} can={can} showArchived={showArchived} setShowArchived={setShowArchived}/>
        </div>
        <div className="fl-rail">
          {perms.can("createFlag") ? <NewFlag remote={remote}/> : <Card pad="10px 12px"><RoleLine>Creating, changing, overriding and archiving flags need the Engineer role. You can read every flag.</RoleLine></Card>}
          <Card>
            <CardHead icon="list" title="How a flag is decided" caption="Per organization, on the server"/>
            <RuleList rules={[
              "An override for the organization wins.",
              "Else the flag is on when the organization's ring is at or before the flag's rollout ring.",
              "Else it follows the flag's default.",
              "The result reaches the clinic app in its session config at the next sync. An archived flag is no longer sent.",
              "Flags are engineering's switch, separate from the subscription. Every change is in Fleet activity.",
            ]}/>
          </Card>
        </div>
      </div>
    </React.Fragment>
  );
}
