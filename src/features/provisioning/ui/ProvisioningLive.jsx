// ProvisioningLive.jsx — api mode: start a new organization, follow its build, invite its owner and mark it live.
import React from "react";
import {C, FI, Pill, Code, Card, CardHead, Mono, btnTerra, btnSm, KvRows, RuleList, NoteBox, OrgPickerBar, SelectField, Remote, ErrorCard, LoadingCard,
  TextField, ChoiceField, ActionProblem, DoneLine, RoleLine, OnceSecret, OperationRows, btnOff} from "../../../shared/ui/index.js";
import {formatDateTime, timeAgo} from "../../../shared/domain/time.js";
import {orgStatus, RINGS, RING_NOTE, RUNNER_NOTE} from "../../../shared/domain/tenancy.js";
import {useOrganizationBuild, useBuildOperations, useProvisioningPermissions, useProvisioningChange} from "../application/useProvisioning.js";
import {EMPTY_FORM, formProblems, formReady, schemaNameFor, defaultOrganization, splitGates, buildSummary, provisioningActions, orgChoiceLabel} from "../domain/provisioning.rules.js";

function NewOrganization({onCreated}) {
  const [form, setForm] = React.useState(EMPTY_FORM);
  const [created, setCreated] = React.useState(null);
  const change = useProvisioningChange("provision", p => { setCreated(p.organization.name); setForm(EMPTY_FORM); onCreated(p); });
  const set = key => value => { setForm(f => ({...f, [key]: value})); if (change.status !== "running") change.reset(); };
  const problems = formProblems(form);
  // A field says what is wrong only once something is typed in it.
  const shown = key => (form[key] ? problems[key] : undefined);
  const off = !formReady(form) || change.status === "running";
  const schema = schemaNameFor(form.code);
  return (
    <Card>
      <CardHead icon="wand" title="New organization" caption="Lists it and queues the build of its schema"/>
      <div style={{padding: "10px 12px", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12}}>
        <TextField id="np-name" label="Organization name" value={form.name} onChange={set("name")} placeholder="Brightwater Veterinary" problem={shown("name")}/>
        <TextField id="np-code" label="Code" value={form.code} onChange={v => set("code")(v.toLowerCase())} placeholder="brightwater" mono problem={shown("code")}
          hint={schema ? `Schema ${schema}. Fixed for life: it names the schema and the file storage prefix.` : "3 to 30 lower-case letters and digits, starting with a letter. Fixed for life."}/>
        <TextField id="np-owner" label="Owner's name" value={form.ownerName} onChange={set("ownerName")} placeholder="Dr. Sneha Iyer" problem={shown("ownerName")}/>
        <TextField id="np-email" label="Owner's email" type="email" value={form.ownerEmail} onChange={set("ownerEmail")} placeholder="sneha@brightwater.in" problem={shown("ownerEmail")}
          hint="Becomes the owner's sign-in to the clinic app."/>
        <ChoiceField id="np-ring" label="Migration ring" value={form.ring} onChange={set("ring")} options={RINGS.map(r => ({value: String(r), label: `Ring ${r} (${RING_NOTE[r]})`}))}/>
      </div>
      <div style={{padding: "0 12px 10px", display: "flex", flexDirection: "column", gap: 8}}>
        {change.status === "error" && <ActionProblem error={change.error}/>}
        {created && change.status === "done" && <DoneLine>{created} is listed and the build of its schema is queued. {RUNNER_NOTE}</DoneLine>}
        <div style={{display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap"}}>
          <button style={{...btnTerra, ...(off ? btnOff : null)}} disabled={off} onClick={() => change.run(form)}>
            <FI name="rocket" size={13} color={off ? C.inkSoft : C.onAccent}/>{change.status === "running" ? "Sending…" : "Provision"}
          </button>
          <span style={{fontSize: 11, color: C.muted, lineHeight: 1.45, flex: "1 1 240px"}}>The owner creates the first clinic themselves, in the clinic app, after signing in.</span>
        </div>
      </div>
    </Card>
  );
}

function GateRow({g}) {
  return (
    <div style={{display: "flex", alignItems: "flex-start", gap: 9, padding: "5px 12px"}}>
      <span style={{
        width: 15, height: 15, borderRadius: 99, flexShrink: 0, marginTop: 1,
        background: g.passed ? C.sageDark : "transparent", border: g.passed ? 0 : `1.5px solid ${g.required ? C.terra : C.line}`,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>{g.passed && <FI name="check" size={9} color={C.onAccent} stroke={3}/>}</span>
      <div style={{minWidth: 0, flex: 1}}>
        <div style={{fontSize: 11.5, color: C.ink, lineHeight: 1.4}}>{g.label}<span style={{fontSize: 10.5, color: C.muted}}>{g.passed ? " · passed" : " · not yet"}</span></div>
        {g.detail && <div style={{fontSize: 10.5, color: C.muted, marginTop: 1, overflowWrap: "anywhere"}}>{g.detail}</div>}
      </div>
    </div>
  );
}

function Build({p, can, onRetried}) {
  const o = p.organization;
  const st = orgStatus(o.status);
  const b = buildSummary(p);
  const actions = provisioningActions(p, can);
  const retry = useProvisioningChange("retry", onRetried);
  const op = p.operation;
  return (
    <Card>
      <CardHead icon="database" title="Build" caption={`${o.schema} · ring ${o.ring == null ? "unknown" : o.ring}`} right={<Pill tone={st.tone}>{st.label}</Pill>}/>
      <div style={{padding: "8px 12px 4px", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap"}}>
        <Pill tone={b.tone} pulse={op && op.status === "RUNNING"}>{b.label}</Pill>
        <span style={{fontSize: 11.5, color: C.inkSoft, minWidth: 0}}>{b.text}</span>
      </div>
      {op && op.error && <div style={{margin: "4px 12px", overflowWrap: "anywhere"}}><Mono size={10.5} color={C.redInk}>{op.error}</Mono></div>}
      {op && <KvRows rows={[
        ["Requested", `${timeAgo(op.requestedAt)}${op.requestedBy ? ` by ${op.requestedBy}` : ""}`],
        ["Started", op.startedAt ? formatDateTime(op.startedAt) : "Not yet"],
        ["Finished", op.finishedAt ? formatDateTime(op.finishedAt) : op.startedAt ? "Still running" : "Not yet"],
      ]}/>}
      <div style={{padding: "2px 12px 10px", display: "flex", flexDirection: "column", gap: 8}}>
        {actions.retry && (
          <div style={{display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap"}}>
            <button style={{...btnSm, ...(retry.status === "running" ? btnOff : null)}} disabled={retry.status === "running"} onClick={() => retry.run(o.id)}>
              <FI name="refresh" size={12} color={C.inkSoft}/>{retry.status === "running" ? "Queueing…" : "Retry the build"}
            </button>
            <span style={{fontSize: 11, color: C.muted, flex: "1 1 200px"}}>The half-built schema is dropped and built again.</span>
          </div>
        )}
        {retry.status === "error" && <ActionProblem error={retry.error}/>}
        {op && (op.status === "QUEUED" || op.status === "RUNNING") && <div style={{fontSize: 11, color: C.muted, lineHeight: 1.45}}>{RUNNER_NOTE}</div>}
      </div>
    </Card>
  );
}

function Gates({p, can, onInvited, onLive}) {
  const o = p.organization;
  const {required, advice, requiredPassed, advicePassed} = splitGates(p.gates);
  const actions = provisioningActions(p, can);
  const invite = useProvisioningChange("invite", onInvited);
  const live = useProvisioningChange("markLive", onLive);
  const invited = p.gates.some(g => g.id === "owner-invited" && g.passed);
  const running = invite.status === "running" || live.status === "running";
  return (
    <Card>
      <CardHead icon="flag" title="Go-live gates" caption="The four required gates block going live; the others are advice"
        right={<Mono size={10.5} color={C.muted}>{requiredPassed}/{required.length} required</Mono>}/>
      <div style={{padding: "6px 12px 0", fontSize: 10, fontWeight: 700, letterSpacing: 0.6, textTransform: "uppercase", color: C.muted}}>Required</div>
      {required.map(g => <GateRow key={g.id} g={g}/>)}
      <div style={{padding: "8px 12px 0", fontSize: 10, fontWeight: 700, letterSpacing: 0.6, textTransform: "uppercase", color: C.muted}}>Advice only · {advicePassed}/{advice.length}</div>
      {advice.map(g => <GateRow key={g.id} g={g}/>)}
      <div style={{padding: "8px 12px 10px", display: "flex", flexDirection: "column", gap: 8, borderTop: `1px solid ${C.lineSoft}`, marginTop: 6}}>
        <div style={{display: "flex", gap: 8, flexWrap: "wrap"}}>
          {actions.invite && (
            <button style={{...btnSm, ...(running ? btnOff : null)}} disabled={running} onClick={() => invite.run(o.id)}>
              <FI name="mail" size={12} color={C.inkSoft}/>{invite.status === "running" ? "Inviting…" : invited ? "Issue a new temporary password" : "Invite the owner"}
            </button>
          )}
          {!actions.readOnly && o.status === "PROVISIONING" && (
            <button style={{...btnTerra, ...(!actions.markLive || running ? btnOff : null)}} disabled={!actions.markLive || running} onClick={() => live.run(o.id)}>
              <FI name="flag" size={13} color={!actions.markLive || running ? C.inkSoft : C.onAccent}/>{live.status === "running" ? "Sending…" : "Mark live"}
            </button>
          )}
        </div>
        {!actions.readOnly && o.status === "PROVISIONING" && !p.canGoLive && <div style={{fontSize: 11, color: C.muted}}>Mark live opens once every required gate has passed.</div>}
        {!actions.readOnly && !o.owner && o.status !== "DELETED" && <div style={{fontSize: 11, color: C.muted}}>There is no owner email on record, so Fleet cannot invite an owner.</div>}
        {!actions.readOnly && o.owner && !o.schemaReady && <div style={{fontSize: 11, color: C.muted}}>The owner can be invited once the schema is built.</div>}
        {!actions.readOnly && o.status === "LIVE" && <div style={{fontSize: 11, color: C.muted}}>The owner of a live organization resets their own password from the sign-in page.</div>}
        {actions.invite && <div style={{fontSize: 11, color: C.muted, lineHeight: 1.45}}>Inviting creates the owner's sign-in for {o.owner} with a temporary password. Nobody emails it: pass it to the owner yourself.</div>}
        {invite.status === "error" && <ActionProblem error={invite.error}/>}
        {live.status === "error" && <ActionProblem error={live.error}/>}
        {actions.readOnly && <RoleLine>Inviting the owner and marking live need the Ops or Engineer role.</RoleLine>}
      </div>
    </Card>
  );
}

function HowItGoesLive() {
  return (
    <Card>
      <CardHead icon="list" title="How an organization goes live" caption="From Provision to Live"/>
      <RuleList rules={[
        "Provision lists the organization and queues the build of its schema.",
        "The background runner builds the schema: every 5 minutes on a deployed stage, every 3 seconds on a local API.",
        "Invite the owner. Fleet shows a temporary password once; pass it on yourself.",
        "The owner signs in and creates the first clinic in the clinic app.",
        "Mark live once the four required gates have passed.",
      ]}/>
      <NoteBox>A device reporting in, a backup and a medicines catalog are advice: they do not block going live. Backups are taken with npm run org:backup in petcare-backend.</NoteBox>
    </Card>
  );
}

export function ProvisioningLive({page, remote}) {
  const can = useProvisioningPermissions();
  const [selected, setSelected] = React.useState(() => defaultOrganization(page.orgs));
  const [kind, setKind] = React.useState("PROVISION");
  const [secret, setSecret] = React.useState(null);
  const [notice, setNotice] = React.useState(null);
  const build = useOrganizationBuild(selected);
  const ops = useBuildOperations({kind});
  const current = page.orgs.find(o => o.id === selected) || null;
  const choose = id => { setSelected(id); setSecret(null); setNotice(null); };
  const replaceOrg = org => remote.update(p => ({...p, orgs: p.orgs.some(o => o.id === org.id) ? p.orgs.map(o => (o.id === org.id ? org : o)) : [...p.orgs, org]}));

  const onCreated = p => { replaceOrg(p.organization); choose(p.organization.id); ops.reload(); };
  const onRetried = () => { build.reload(); ops.reload(); };
  const onInvited = invite => { setSecret(invite); build.reload(); };
  const onLive = org => { replaceOrg(org); setNotice(`${org.name} is live.`); build.reload(); };

  return (
    <div className="fl-cols">
      <div className="fl-main">
        {can("provision") ? <NewOrganization onCreated={onCreated}/> : <Card pad="10px 12px"><RoleLine>Starting a new organization needs the Ops or Engineer role. You can read everything on this page.</RoleLine></Card>}
        {page.orgs.length === 0
          ? <Card pad="12px 14px"><div style={{fontSize: 12, color: C.muted}}>There are no organizations yet.</div></Card>
          : (
            <React.Fragment>
              <OrgPickerBar id="pv-org" orgs={page.orgs.map(o => ({id: o.id, name: orgChoiceLabel(o, orgStatus)}))} value={selected} onChange={choose}>
                {current && <span style={{minWidth: 0}}>Owner <Code>{current.owner || "none on record"}</Code></span>}
              </OrgPickerBar>
              {secret && secret.organizationId === selected && (
                <OnceSecret title="Temporary password for the owner" who={`The owner signs in to the clinic app as ${secret.email} with this password and then sets their own.`}
                  secret={secret.password} onDismiss={() => setSecret(null)}/>
              )}
              {notice && <Card pad="8px 12px"><DoneLine>{notice}</DoneLine></Card>}
              <Remote remote={build} what="the build">{p => (p ? (
                <div style={{display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 12, alignItems: "start"}}>
                  <Build p={p} can={can} onRetried={onRetried}/>
                  <Gates p={p} can={can} onInvited={onInvited} onLive={onLive}/>
                </div>
              ) : null)}</Remote>
            </React.Fragment>
          )}
        <Card>
          <CardHead icon="history" title="Operations" caption="Queued work, most recently requested first"
            right={<SelectField id="pv-kind" label="Kind" value={kind} onChange={setKind} options={[{value: "PROVISION", label: "Build schema"}, {value: "MIGRATE", label: "Migrate"}, {value: "", label: "All"}]}/>}/>
          <OperationRows paged={ops}/>
        </Card>
      </div>
      <div className="fl-rail">
        <HowItGoesLive/>
      </div>
    </div>
  );
}
