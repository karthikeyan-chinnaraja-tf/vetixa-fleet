// OrgConfigTab.jsx — Organization detail, Configuration tab: every setting for this org and where its value comes from.
import React from "react";
import {alpha} from "../../../shared/ui/index.js";
import {C, FONT_SANS, FONT_MONO, FI, Pill, Code, Card, CardHead, ColHead, Mono, KpiStrip, FilterChips, KvRows, NoteBox, CardFoot, btnSm, btnXs} from "../../../shared/ui/index.js";
import {useOrgSample} from "../application/useOrgDetail.js";
import {configSource, configCounts} from "../domain/org-detail.rules.js";

const GRID = "minmax(170px,1.2fr) minmax(170px,1.4fr) 112px 96px";
const COLS = [{label: "Setting"}, {label: "Value"}, {label: "Source"}, {label: "", right: true}];

function ConfigRow({row, last, onReset}) {
  const src = configSource(row);
  return (
    <div style={{
      display: "grid", gridTemplateColumns: GRID, gap: 10, alignItems: "center", padding: "6px 14px 6px 11px",
      borderBottom: last ? "none" : `1px solid ${C.lineSoft}`,
      borderLeft: `3px solid ${src.id === "override" ? C.terra : "transparent"}`,
      background: src.id === "override" ? alpha(C.terraSoft, "18") : "transparent",
    }}>
      <div style={{minWidth: 0}}>
        <div style={{fontSize: 12, fontWeight: 500, lineHeight: 1.35}}>{row.name}</div>
        {row.hint && <div style={{fontSize: 10.5, color: C.muted, lineHeight: 1.4}}>{row.hint}</div>}
      </div>
      <div style={{minWidth: 0}}>
        <div className="fl-nw"><Mono size={11.5} weight={600} color={src.id === "override" ? C.terraInk : C.ink}>{row.value}</Mono></div>
        {src.id === "override" && <div className="fl-nw"><Mono size={10.5} color={C.muted}>fleet default {row.def}</Mono></div>}
      </div>
      <div><Pill tone={src.tone} dot={false}>{src.label}</Pill></div>
      <div style={{display: "flex", justifyContent: "flex-end", gap: 5}}>
        {src.id === "override" && <button style={btnXs} onClick={() => onReset(row)}>Reset</button>}
        {src.id === "default" && <button style={btnXs} aria-label={`Override: ${row.name}`}>Override</button>}
        {(src.id === "override" || src.id === "own") && <button style={btnXs} aria-label={`Edit: ${row.name}`}>Edit</button>}
        {src.id === "plan" && <a href="#org-harborview-subscription" style={btnXs}>Plan</a>}
        {src.id === "owner" && <span title="The owner changes this in the clinic app" style={{fontSize: 10.5, color: C.mutedSoft, whiteSpace: "nowrap"}}>Clinic app</span>}
      </div>
    </div>
  );
}

export function OrgConfigTab() {
  const {ORG, ORG_SUB, ORG_CONFIG, ORG_CONFIG_CHANGES} = useOrgSample();
  const [sections, setSections] = React.useState(ORG_CONFIG);
  const [filter, setFilter] = React.useState("all");
  const counts = configCounts(sections);

  const reset = row => setSections(ss => ss.map(s => ({...s, rows: s.rows.map(r => (r === row ? {...r, value: r.def} : r))})));
  const shown = sections
    .map(s => ({...s, rows: s.rows.filter(r => filter === "all" || configSource(r).id === filter)}))
    .filter(s => s.rows.length);

  return (
    <React.Fragment>
      <KpiStrip items={[
        {label: "Settings", value: String(counts.total), sub: `for ${ORG.schema}`, tone: "ok"},
        {label: "Overridden here", value: String(counts.override), sub: "differ from the fleet value", tone: counts.override ? "warn" : "ok"},
        {label: "Fleet default", value: String(counts.default), sub: "follow the Configuration page", tone: "ok"},
        {label: "Set in Fleet", value: String(counts.own), sub: "this org's own details", tone: "ok"},
        {label: "Set by owner", value: String(counts.owner), sub: "changed in the clinic app", tone: "ok"},
        {label: "From plan", value: String(counts.plan), sub: `${ORG_SUB.plan} · change the plan to change these`, tone: "ok"},
      ]}/>
      <div className="fl-cols">
        <div className="fl-main">
          <Card>
            <FilterChips value={filter} onChange={setFilter} chips={[
              {id: "all", label: "All", n: counts.total},
              {id: "override", label: "Overridden", n: counts.override, accent: true},
              {id: "default", label: "Fleet default", n: counts.default},
              {id: "own", label: "Set in Fleet", n: counts.own},
              {id: "owner", label: "Set by owner", n: counts.owner},
              {id: "plan", label: "From plan", n: counts.plan},
            ]}><a href="#configuration" style={btnSm}>Fleet values<FI name="arrowUR" size={11} color={C.inkSoft}/></a></FilterChips>
          </Card>
          {shown.map(s => (
            <Card key={s.id}>
              <CardHead icon={s.icon} title={s.title} caption={s.caption}/>
              <ColHead grid={GRID} gap={10} cols={COLS}/>
              {s.rows.map((r, i) => <ConfigRow key={r.name} row={r} last={i === s.rows.length - 1} onReset={reset}/>)}
            </Card>
          ))}
        </div>
        <div className="fl-rail">
          <Card>
            <CardHead icon="layers" title="Who sets what" caption="Three sources on one screen"/>
            <KvRows rows={[
              ["Fleet", <span key="f" style={{fontSize: 11, color: C.inkSoft, textAlign: "right"}}>Editable here, audit-logged</span>],
              ["Owner", <span key="o" style={{fontSize: 11, color: C.inkSoft, textAlign: "right"}}>Read-only here</span>],
              ["Plan", <span key="p" style={{fontSize: 11, color: C.inkSoft, textAlign: "right"}}>Subscription tab</span>],
            ]}/>
            <NoteBox>To change an owner setting for them, open a support session and ask the owner to confirm. Fleet does not write it directly.</NoteBox>
          </Card>
          <Card>
            <CardHead icon="box" title="Modules" caption="Which parts of the product this org can use"/>
            <NoteBox style={{marginTop: 9}}>Modules follow the subscription: plan, paid add-ons and free grants. They are not settings.</NoteBox>
            <CardFoot><span>{ORG_SUB.modules.filter(m => m.on).length} of {ORG_SUB.modules.length} modules on</span><a href="#org-harborview-subscription">Subscription tab</a></CardFoot>
          </Card>
          <Card>
            <CardHead icon="history" title="Changes to this org's configuration" caption="Fleet changes only"/>
            {ORG_CONFIG_CHANGES.map((c, i) => (
              <div key={i} style={{padding: "6px 12px", borderBottom: i === ORG_CONFIG_CHANGES.length - 1 ? "none" : `1px solid ${C.lineSoft}`}}>
                <div style={{fontSize: 11.5, fontWeight: 600, lineHeight: 1.35}}>{c.what}</div>
                {c.to && <div style={{marginTop: 2}}><Mono size={10.5} color={C.inkSoft}>{c.from} → {c.to}</Mono></div>}
                <div style={{fontSize: 10.5, color: C.muted, marginTop: 1}}>{c.who} · {c.t}</div>
              </div>
            ))}
            <CardFoot><span>Full list on the Audit tab.</span><a href="#org-harborview-audit">Audit</a></CardFoot>
          </Card>
        </div>
      </div>
    </React.Fragment>
  );
}
