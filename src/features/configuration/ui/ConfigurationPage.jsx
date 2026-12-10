// ConfigurationPage.jsx — Configuration: the fleet-wide numbers every other module reads.
import React from "react";
import {alpha} from "../../../shared/ui/index.js";
import {C, FONT_SANS, FONT_MONO, TONE, FI, Pill, Code, Card, CardHead, ColHead, Mono, btnLine, FleetShell, KpiStrip, FilterChips, SearchBox, KvRows, NoteBox, CardFoot, Toggle, OrgCell, btnSm, btnXs} from "../../../shared/ui/index.js";
import {useConfiguration} from "../application/useConfiguration.js";
import {isChanged, SCOPE_LABEL} from "../domain/configuration.rules.js";

const GRID = "minmax(220px,1.7fr) minmax(130px,1fr) minmax(96px,0.7fr) 116px 92px";
const COLS = [{label: "Setting"}, {label: "Value"}, {label: "Default"}, {label: "Applies to"}, {label: "", right: true}];

const withUnit = (value, unit) => (unit ? `${value} ${unit}` : value);

function SettingRow({s, last, cfg}) {
  const open = cfg.editing && cfg.editing.key === s.key;
  const changed = isChanged(s);
  return (
    <div style={{
      borderBottom: last ? "none" : `1px solid ${C.lineSoft}`,
      borderLeft: `3px solid ${open ? C.terra : "transparent"}`,
      background: open ? alpha(C.terraSoft, "18") : "transparent",
    }}>
      <div style={{display: "grid", gridTemplateColumns: GRID, gap: 10, alignItems: "center", padding: "6px 14px 6px 11px"}}>
        <div style={{minWidth: 0}}>
          <div style={{fontSize: 12, fontWeight: 500, color: C.ink, lineHeight: 1.35}}>{s.name}</div>
          {s.hint && <div style={{fontSize: 10.5, color: C.muted, lineHeight: 1.4}}>{s.hint}</div>}
        </div>
        <div style={{minWidth: 0}}>
          {open ? (
            <div style={{display: "flex", alignItems: "center", gap: 6}}>
              <input aria-label={s.name} autoFocus value={cfg.editing.draft} onChange={e => cfg.changeDraft(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") cfg.saveEdit(); if (e.key === "Escape") cfg.cancelEdit(); }}
                style={{
                  width: "100%", minWidth: 0, padding: "4px 8px", borderRadius: 7, background: C.card,
                  border: `1px solid ${cfg.error ? C.red : C.terra}`, fontFamily: FONT_MONO, fontSize: 11.5, color: C.ink,
                }}/>
              {s.unit && <span style={{fontSize: 10.5, color: C.muted, whiteSpace: "nowrap"}}>{s.unit}</span>}
            </div>
          ) : (
            <Mono size={11.5} weight={600} color={changed ? C.terraInk : C.ink}>{withUnit(s.value, s.unit)}</Mono>
          )}
        </div>
        <div className="fl-nw" style={{minWidth: 0}}>
          <Mono size={10.5} color={C.muted}>{changed ? withUnit(s.def, s.unit) : "same"}</Mono>
        </div>
        <div><Pill tone={s.scope === "org" ? "info" : "idle"} dot={false}>{SCOPE_LABEL[s.scope]}</Pill></div>
        <div style={{display: "flex", justifyContent: "flex-end", gap: 5}}>
          {open ? (
            <React.Fragment>
              <button style={btnXs} onClick={cfg.cancelEdit}>Cancel</button>
              <button style={{...btnXs, background: C.terra, color: C.onAccent, border: 0, opacity: cfg.error ? 0.5 : 1}} onClick={cfg.saveEdit}>Save</button>
            </React.Fragment>
          ) : (
            <React.Fragment>
              {changed && <button style={btnXs} title={`Back to ${withUnit(s.def, s.unit)}`} onClick={() => cfg.resetSetting(s)}>Reset</button>}
              <button style={btnXs} aria-label={`Edit: ${s.name}`} onClick={() => cfg.startEdit(s)}>Edit</button>
            </React.Fragment>
          )}
        </div>
      </div>
      {open && (
        <div style={{padding: "0 14px 7px 11px", fontSize: 10.5, color: cfg.error ? C.redInk : C.muted}}>
          {cfg.error || "Saving asks for a reason and writes an audit entry. Services pick the new value up within 5 minutes."}
        </div>
      )}
    </div>
  );
}

export default function ConfigurationPage() {
  const cfg = useConfiguration();
  const {groups, summary, checks, switches, OVERRIDES, CHANGES, RESOLUTION} = cfg;
  const failing = checks.filter(c => !c.ok).length;
  return (
    <FleetShell
      active="configuration"
      title="Configuration"
      caption="Fleet-wide thresholds, schedules and defaults. Each module reads its numbers from here"
      updated="Last changed 9 days ago by a.menon"
      actions={<a href="#audit" style={{...btnLine, textDecoration: "none"}}><FI name="history" size={13} color={C.inkSoft}/>Change history</a>}
    >
      <KpiStrip items={[
        {label: "Settings", value: String(summary.total), sub: `in ${cfg.GROUPS.length} groups`, tone: "ok"},
        {label: "Changed from default", value: String(summary.changed), sub: "shown in colour below", tone: summary.changed ? "warn" : "ok"},
        {label: "Org overrides", value: String(summary.overrides), sub: `on ${summary.orgsWithOverrides} organizations`, tone: "ok"},
        {label: "Consistency checks", value: `${checks.length - failing}/${checks.length}`, sub: failing ? "a pair of values disagree" : "values agree with each other", tone: failing ? "crit" : "ok"},
        {label: "Fleet switches off", value: String(switches.filter(x => x.id !== "banner" && !x.on).length), sub: "provisioning, migrations, messages, imports", tone: switches.some(x => x.id !== "banner" && !x.on) ? "crit" : "ok"},
      ]}/>

      <div className="fl-cols">
        <div className="fl-main">
          <Card>
            <FilterChips value={cfg.filter} onChange={cfg.setFilter} chips={[
              {id: "all", label: "All", n: summary.total},
              {id: "changed", label: "Changed from default", n: summary.changed, accent: true},
              {id: "org", label: "Org can override", n: summary.overridable},
            ]}><SearchBox placeholder="Find a setting…"/></FilterChips>
            <div style={{padding: "7px 12px", display: "flex", gap: 6, flexWrap: "wrap"}}>
              {groups.map(g => (
                <a key={g.id} href={g.href} title={`Used by ${g.usedBy}`} style={{
                  display: "inline-flex", alignItems: "center", gap: 6, padding: "3px 9px", borderRadius: 7, textDecoration: "none",
                  background: C.bg, border: `1px solid ${C.line}`, fontSize: 11, color: C.inkSoft, fontFamily: FONT_SANS,
                }}><FI name={g.icon} size={11} color={C.muted}/>{g.title}<Mono size={10} color={C.muted}>{g.items.length}</Mono></a>
              ))}
            </div>
          </Card>

          {groups.map(g => (
            <Card key={g.id}>
              <CardHead icon={g.icon} title={g.title} caption={`${g.items.length} settings · ${g.items.filter(isChanged).length} changed`}
                right={<a href={g.href} style={btnSm}>Used by {g.usedBy}<FI name="arrowUR" size={11} color={C.inkSoft}/></a>}/>
              <ColHead grid={GRID} gap={10} cols={COLS}/>
              {g.items.map((s, i) => <SettingRow key={s.key} s={s} last={i === g.items.length - 1} cfg={cfg}/>)}
            </Card>
          ))}
        </div>

        <div className="fl-rail">
          <Card>
            <CardHead icon="pause" title="Fleet switches" caption="One flip affects every organization"/>
            <div style={{padding: "4px 0"}}>
              {switches.map(x => (
                <div key={x.id} style={{display: "flex", alignItems: "center", gap: 10, padding: "6px 12px"}}>
                  <div style={{flex: 1, minWidth: 0}}>
                    <div style={{fontSize: 11.5, fontWeight: 500, color: C.ink, lineHeight: 1.35}}>{x.label}</div>
                    {!x.on && <div style={{fontSize: 10.5, color: x.id === "banner" ? C.muted : C.rust}}>{x.off}</div>}
                  </div>
                  <Toggle on={x.on} label={x.label} onChange={() => cfg.toggleSwitch(x.id)}/>
                </div>
              ))}
            </div>
            <NoteBox>Each switch asks for MFA and a reason. Turning one off opens a note on the Fleet overview until it is back on.</NoteBox>
          </Card>

          <Card>
            <CardHead icon="shieldCheck" title="Consistency checks" caption="Values that only make sense together"/>
            <div style={{padding: "5px 0 6px"}}>
              {checks.map(c => (
                <div key={c.label} style={{display: "flex", alignItems: "flex-start", gap: 9, padding: "5px 12px"}}>
                  <span style={{
                    width: 15, height: 15, borderRadius: 99, flexShrink: 0, marginTop: 1, background: c.ok ? C.sageDark : C.red,
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}><FI name={c.ok ? "check" : "x"} size={9} color={C.onAccent} stroke={3}/></span>
                  <span style={{fontSize: 11.5, color: c.ok ? C.inkSoft : C.redInk, lineHeight: 1.45}}>{c.label}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHead icon="layers" title="Which value wins" caption="The first one that is set"/>
            <div style={{padding: "5px 0 6px"}}>
              {RESOLUTION.map((r, i) => (
                <div key={r.label} style={{display: "flex", alignItems: "flex-start", gap: 9, padding: "5px 12px"}}>
                  <span style={{
                    width: 17, height: 17, borderRadius: 99, flexShrink: 0, background: C.bgDeep, color: C.inkSoft,
                    display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_MONO, fontSize: 10, fontWeight: 700,
                  }}>{i + 1}</span>
                  <div style={{minWidth: 0}}>
                    <div style={{fontSize: 11.5, fontWeight: 600}}>{r.label}</div>
                    <div style={{fontSize: 10.5, color: C.muted, lineHeight: 1.4}}>{r.meta}</div>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHead icon="org" title="Org overrides" caption={`${OVERRIDES.length} values differ for one organization`}/>
            {OVERRIDES.map((o, i) => (
              <div key={i} style={{padding: "6px 12px", borderBottom: i === OVERRIDES.length - 1 ? "none" : `1px solid ${C.lineSoft}`}}>
                <OrgCell {...o.org} sub={o.key} size={22}/>
                <div style={{marginTop: 4, paddingLeft: 32}}>
                  <Code tone="info">{o.value}</Code>
                  <div style={{fontSize: 10.5, color: C.muted, marginTop: 3, lineHeight: 1.4}}>{o.why}</div>
                </div>
              </div>
            ))}
            <CardFoot><span>Set on each org's Configuration tab.</span><a href="#org-harborview-config">Open one</a></CardFoot>
          </Card>

          <Card>
            <CardHead icon="history" title="Recent changes" caption="Also in the audit log"/>
            {CHANGES.map((c, i) => (
              <div key={i} style={{padding: "6px 12px", borderBottom: i === CHANGES.length - 1 ? "none" : `1px solid ${C.lineSoft}`}}>
                <div style={{fontSize: 11.5, fontWeight: 600, lineHeight: 1.35}}>{c.what}</div>
                <div style={{marginTop: 2}}><Mono size={10.5} color={C.inkSoft}>{c.from} → {c.to}</Mono></div>
                <div style={{fontSize: 10.5, color: C.muted, marginTop: 1}}>{c.who} · {c.t} · {c.why}</div>
              </div>
            ))}
          </Card>
        </div>
      </div>
    </FleetShell>
  );
}
