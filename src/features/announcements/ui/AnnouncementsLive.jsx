// AnnouncementsLive.jsx — api mode: the announcements the admin API holds, and writing, publishing and withdrawing one.
// They reach the clinic app through its session config, for the organizations, ring and staff roles chosen.
import React from "react";
import {C, FONT_SANS, Pill, Code, Card, CardHead, Mono, KpiStrip, FilterChips, RuleList, CardFoot, Rows, Two, Txt, Remote, btnSm, btnXs, btnTerra, btnRed, btnOff,
  TextField, ChoiceField, NoteField, ActionProblem, DoneLine, RoleLine, ChangedLine} from "../../../shared/ui/index.js";
import {formatDateTime} from "../../../shared/domain/time.js";
import {RINGS} from "../../../shared/domain/tenancy.js";
import {useAudienceOrganizations, useCreateAnnouncement, useUpdateAnnouncement, usePublishAnnouncement, useWithdrawAnnouncement} from "../application/useAnnouncements.js";
import {liveKind, liveStatus, LIVE_KIND, statusChips, filterAnnouncements, announcementKpis, STAFF_ROLES, audienceWords, EMPTY_ANNOUNCEMENT, toForm,
  formProblems, toAnnouncementInput, publishProblem, canWithdraw} from "../domain/announcements.rules.js";

const GRID = "minmax(190px,1.8fr) 92px minmax(130px,1.1fr) minmax(130px,1fr) 84px 58px";
const label = {display: "block", fontSize: 10, fontWeight: 700, letterSpacing: 0.6, textTransform: "uppercase", color: C.muted, marginBottom: 5};
const windowWords = a => (a.startsAt || a.endsAt ? `${formatDateTime(a.startsAt) || "No start"} to ${formatDateTime(a.endsAt) || "no end"}` : "No times set");

function Ticks({id, title, hint, options, value, onChange}) {
  const flip = v => onChange(value.includes(v) ? value.filter(x => x !== v) : [...value, v]);
  return (
    <fieldset style={{border: 0, padding: 0, margin: 0, minWidth: 0}}>
      <legend style={label}>{title}</legend>
      <div style={{display: "flex", flexWrap: "wrap", gap: "4px 12px"}}>
        {options.map(o => (
          <label key={o.value} htmlFor={`${id}-${o.value}`} style={{display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11.5, color: C.inkSoft, fontFamily: FONT_SANS, cursor: "pointer"}}>
            <input id={`${id}-${o.value}`} type="checkbox" checked={value.includes(o.value)} onChange={() => flip(o.value)} style={{accentColor: C.terra, margin: 0}}/>
            {o.label}
          </label>
        ))}
      </div>
      {hint && <div style={{fontSize: 10.5, color: C.muted, marginTop: 4, lineHeight: 1.4}}>{hint}</div>}
    </fieldset>
  );
}

// One form for a new draft and for changing a draft. onSave(input) sends it.
function AnnouncementForm({id, initial, orgs, action, saveLabel, onSave, onCancel}) {
  const [form, setForm] = React.useState(initial);
  const [touched, setTouched] = React.useState(false);
  const set = key => value => { setTouched(true); setForm(f => ({...f, [key]: value})); if (action.status === "error") action.reset(); };
  const problems = formProblems(form);
  const off = Object.keys(problems).length > 0 || action.status === "running";
  const shown = key => (touched && form[key] !== "" ? problems[key] : null);
  const choices = orgs.filter(o => o.status !== "DELETED");
  return (
    <div style={{display: "flex", flexDirection: "column", gap: 9}}>
      <ChoiceField id={`${id}-kind`} label="Kind" value={form.kind} onChange={set("kind")} options={Object.entries(LIVE_KIND).map(([value, k]) => ({value, label: k.label}))}/>
      <TextField id={`${id}-title`} label="Title" value={form.title} onChange={set("title")} placeholder="Short and specific" problem={shown("title")}/>
      <NoteField id={`${id}-body`} label="Message" value={form.body} onChange={set("body")} rows={3} placeholder="What changes for the clinic, and when" hint={shown("body") || "Shown in the clinic app as written."}/>
      <Ticks id={`${id}-orgs`} title="Organizations" value={form.organizationIds} onChange={set("organizationIds")} options={choices.map(o => ({value: o.id, label: o.name}))}
        hint="None ticked: every organization."/>
      <ChoiceField id={`${id}-ring`} label="Ring" value={form.ring} onChange={set("ring")} options={[{value: "", label: "Every ring"}, ...RINGS.map(r => ({value: String(r), label: `Ring ${r}`}))]}/>
      <Ticks id={`${id}-roles`} title="Staff roles" value={form.roles} onChange={set("roles")} options={STAFF_ROLES}
        hint="None ticked: every staff role. A role also reaches the roles above it. Clients never see an announcement."/>
      <div style={{display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 8}}>
        <TextField id={`${id}-start`} type="datetime-local" label="Shown from" value={form.startsAt} onChange={set("startsAt")} problem={shown("startsAt")}/>
        <TextField id={`${id}-end`} type="datetime-local" label="Until" value={form.endsAt} onChange={set("endsAt")} problem={shown("endsAt")}/>
      </div>
      <div style={{fontSize: 10.5, color: C.muted, lineHeight: 1.45}}>Times are in your time zone. A draft may leave them empty; publishing needs both, with the end still ahead.</div>
      {action.status === "error" && <ActionProblem error={action.error}/>}
      <div style={{display: "flex", gap: 8, flexWrap: "wrap"}}>
        <button style={{...btnTerra, ...(off ? btnOff : null)}} disabled={off} onClick={() => onSave(toAnnouncementInput(form))}>{action.status === "running" ? "Saving…" : saveLabel}</button>
        {onCancel && <button style={btnSm} onClick={onCancel}>Cancel</button>}
      </div>
    </div>
  );
}

function Detail({a, can, remote, orgs, audience}) {
  const [mode, setMode] = React.useState(null);
  const update = useUpdateAnnouncement(remote);
  const publish = usePublishAnnouncement(remote);
  const withdraw = useWithdrawAnnouncement(remote);
  React.useEffect(() => { if (update.status === "done") setMode(null); }, [update.status]);
  const blocked = a.status === "DRAFT" ? publishProblem(a) : null;
  const st = liveStatus(a.status);
  return (
    <div style={{display: "flex", flexDirection: "column", gap: 8, padding: "4px 0 6px"}}>
      <div style={{fontSize: 12, color: C.ink, lineHeight: 1.5, whiteSpace: "pre-wrap", overflowWrap: "anywhere"}}>{a.body}</div>
      <div style={{fontSize: 11.5, color: C.inkSoft, lineHeight: 1.5}}>Reaches {audience.who}, in {audience.ring}, for {audience.roles}. {st.meaning}</div>
      <ChangedLine prefix="Written by" by={a.createdBy} at={a.createdAt}/>
      {a.publishedAt && <ChangedLine prefix="Published by" by={a.publishedBy} at={a.publishedAt}/>}
      {can && mode === null && (
        <div style={{display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center"}}>
          {a.status === "DRAFT" && <button style={btnXs} onClick={() => { update.reset(); setMode("edit"); }}>Change the draft</button>}
          {a.status === "DRAFT" && <button style={{...btnXs, ...(blocked || publish.status === "running" ? btnOff : {background: C.terra, color: C.onAccent, border: 0})}} disabled={!!blocked || publish.status === "running"} onClick={() => publish.run(a.id)}>{publish.status === "running" ? "Publishing…" : "Publish"}</button>}
          {canWithdraw(a) && <button style={btnXs} onClick={() => { withdraw.reset(); setMode("withdraw"); }}>Withdraw…</button>}
          {blocked && <span style={{fontSize: 11, color: C.muted}}>{blocked}</span>}
        </div>
      )}
      {publish.status === "error" && <ActionProblem error={publish.error}/>}
      {publish.status === "done" && publish.result && <DoneLine>Published. {liveStatus(publish.result.status).label}: {liveStatus(publish.result.status).meaning}</DoneLine>}
      {mode === "edit" && (
        <div style={{padding: "9px 12px", background: C.cardAlt, border: `1px solid ${C.line}`, borderRadius: 10}}>
          <AnnouncementForm id={`an-${a.id}`} initial={toForm(a)} orgs={orgs} action={update} saveLabel="Save the draft" onSave={input => update.run(a.id, input)} onCancel={() => setMode(null)}/>
        </div>
      )}
      {update.status === "done" && <DoneLine>Draft saved.</DoneLine>}
      {mode === "withdraw" && (
        <div style={{display: "flex", flexDirection: "column", gap: 8, padding: "9px 12px", background: C.cardAlt, border: `1px solid ${C.line}`, borderRadius: 10}}>
          <div style={{fontSize: 11.5, color: C.inkSoft, lineHeight: 1.5}}>Withdrawing takes it down from every clinic app at their next sync. It cannot be published again; write a new one instead.</div>
          {withdraw.status === "error" && <ActionProblem error={withdraw.error}/>}
          <div style={{display: "flex", gap: 8, flexWrap: "wrap"}}>
            <button style={{...btnRed, ...(withdraw.status === "running" ? btnOff : null)}} disabled={withdraw.status === "running"} onClick={() => withdraw.run(a.id)}>{withdraw.status === "running" ? "Sending…" : "Withdraw it"}</button>
            <button style={btnSm} onClick={() => setMode(null)}>Cancel</button>
          </div>
        </div>
      )}
      {withdraw.status === "done" && <DoneLine>Withdrawn. It is no longer shown.</DoneLine>}
    </div>
  );
}

function AnnouncementList({page, remote, can, orgs}) {
  const [filter, setFilter] = React.useState("all");
  const [open, setOpen] = React.useState(null);
  const rows = filterAnnouncements(page.announcements, filter);
  const orgList = orgs.status === "ready" ? orgs.data : null;
  return (
    <Card>
      <CardHead icon="bell" title="Announcements" caption="Newest first, at most 200"/>
      <div style={{background: C.cardAlt}}><FilterChips chips={statusChips(page.announcements)} value={filter} onChange={setFilter}/></div>
      {rows.length === 0
        ? <div style={{padding: "12px 14px", fontSize: 12, color: C.muted}}>{page.announcements.length ? "No announcement has this status." : "Nobody has written an announcement yet."}</div>
        : <Rows grid={GRID} gap={10} items={rows} keyOf={a => a.id}
          cols={[{label: "Title"}, {label: "Kind"}, {label: "Audience"}, {label: "Shown"}, {label: "Status", right: true}, {label: "", right: true}]}
          tone={a => (open === a.id ? "on" : a.status === "LIVE" && a.kind === "MAINTENANCE" ? "warn" : null)}
          cells={a => {
            const kind = liveKind(a.kind);
            const st = liveStatus(a.status);
            return [
              <Two a={a.title} b={a.body}/>,
              <Code tone={kind.tone === "idle" ? undefined : kind.tone}>{kind.label}</Code>,
              <Txt>{audienceWords(a, orgList).line}</Txt>,
              <Mono size={10.5} color={C.muted}>{windowWords(a)}</Mono>,
              <Pill tone={st.tone} dot={false}>{st.label}</Pill>,
              <button style={btnXs} aria-expanded={open === a.id} onClick={() => setOpen(o => (o === a.id ? null : a.id))}>{open === a.id ? "Close" : "Open"}</button>,
            ];
          }}
          sub={a => (open === a.id ? <Detail a={a} can={can} remote={remote} orgs={orgList || []} audience={audienceWords(a, orgList)}/> : null)}
        />}
      <CardFoot><span>A clinic app gets its announcements in its session config at its next sync, so an offline device sees one late.</span></CardFoot>
    </Card>
  );
}

function NewAnnouncement({remote, orgs}) {
  const create = useCreateAnnouncement(remote);
  const [key, setKey] = React.useState(0);
  return (
    <Card>
      <CardHead icon="edit" title="New announcement" caption="Saved as a draft"/>
      <div style={{padding: "9px 12px 10px", display: "flex", flexDirection: "column", gap: 9}}>
        <Remote remote={orgs} what="organizations">{list => (
          <AnnouncementForm key={key} id="an-new" initial={EMPTY_ANNOUNCEMENT} orgs={list} action={create} saveLabel="Save as a draft" onSave={input => create.run(input)}/>
        )}</Remote>
        {create.status === "done" && create.result && (
          <DoneLine>"{create.result.title}" saved as a draft. Open it in the list to publish it. <button style={{...btnXs, marginLeft: 4}} onClick={() => { create.reset(); setKey(k => k + 1); }}>Write another</button></DoneLine>
        )}
      </div>
    </Card>
  );
}

export function AnnouncementsLive({page, remote, perms}) {
  const orgs = useAudienceOrganizations();
  const can = perms.can("announce");
  return (
    <React.Fragment>
      <KpiStrip items={announcementKpis(page.announcements)} min={170}/>
      <div className="fl-cols">
        <div className="fl-main">
          <AnnouncementList page={page} remote={remote} can={can} orgs={orgs}/>
        </div>
        <div className="fl-rail">
          {can ? <NewAnnouncement remote={remote} orgs={orgs}/> : <Card pad="10px 12px"><RoleLine>Writing, publishing and withdrawing announcements need the Ops or Engineer role. You can read every one.</RoleLine></Card>}
          <Card>
            <CardHead icon="list" title="Rules" caption="As the admin API applies them"/>
            <RuleList rules={[
              "An announcement starts as a draft. Only a draft can be changed.",
              "Publishing needs a start and an end, with the end still ahead. It is Scheduled until its start, Live until its end, then Ended.",
              "Withdrawing takes it down for good. Write a new one to show it again.",
              "It reaches the chosen organizations, ring and staff roles. Empty means all of them.",
            ]}/>
          </Card>
        </div>
      </div>
    </React.Fragment>
  );
}
