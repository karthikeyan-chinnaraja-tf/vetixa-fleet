// syncBits.jsx — devices, the changes a device gave up on, and the app versions in use.
// Shared by Sync and queues, Organization detail, Fleet overview and App releases.
import React from "react";
import {C, Mono} from "./opsBits.jsx";
import {Pill, Code, Card, CardHead, Bar, FI} from "./fleetBits.jsx";
import {Rows, FilterChips, NoteBox, CardFoot, btnSm, btnXs} from "./patterns.jsx";
import {SelectField} from "./remoteBits.jsx";
import {PagedBody} from "./auditBits.jsx";
import {formatDateTime, timeAgo} from "../domain/time.js";
import {num} from "../domain/numbers.js";
import {deviceState, deviceRowTone, deviceStateChips, versionChoices, versionShares, deviceThresholds, THRESHOLDS_NOTE} from "../domain/deviceState.js";

const DEVICE_GRID = "minmax(130px,1.3fr) 80px minmax(120px,1.1fr) 76px 92px 104px 54px 62px";
const FAILURE_GRID = "minmax(140px,1.3fr) minmax(130px,1.1fr) minmax(130px,1.1fr) 64px 118px 96px";

const Quiet = ({children}) => <span className="fl-nw" style={{fontSize: 11, color: C.muted, minWidth: 0}}>{children}</span>;
const Ago = ({iso, none = "Never", prefix = ""}) => (iso
  ? <span className="fl-nw" title={formatDateTime(iso)} style={{minWidth: 0}}><Mono size={10.5} color={C.muted}>{prefix}{timeAgo(iso)}</Mono></span>
  : <Quiet>{prefix}{none}</Quiet>);
const Name = ({main, missing, sub}) => (
  <div style={{minWidth: 0}}>
    <div className="fl-nw" style={{fontSize: 12, fontWeight: 600, color: main ? C.ink : C.muted}}>{main || missing}</div>
    {sub && <div className="fl-nw" title={sub} style={{fontSize: 10.5, color: C.muted}}>{sub}</div>}
  </div>
);
const Count = ({n, hot}) => <Mono size={12} color={n ? hot : C.muted} weight={n ? 600 : 500}>{num(n)}</Mono>;

export function DeviceStatePill({state}) {
  const s = deviceState(state);
  return <Pill tone={s.tone} dot={false}>{s.label}</Pill>;
}

export function DeviceRows({paged, filtered}) {
  return (
    <PagedBody paged={paged} what="devices" empty={filtered ? "No devices match these filters." : "No device in this organization has reported yet."}>
      {items => (
        <Rows grid={DEVICE_GRID} items={items} keyOf={d => d.id} tone={d => deviceRowTone(d.state)}
          cols={[{label: "Device"}, {label: "State"}, {label: "Clinic · user"}, {label: "App"}, {label: "Last report"}, {label: "Last push · pull"}, {label: "Unsent", right: true}, {label: "Given up", right: true}]}
          cells={d => [
            <Name main={d.name} missing="Unnamed device" sub={[d.platform, d.os].filter(Boolean).join(" · ")}/>,
            <DeviceStatePill state={d.state}/>,
            <Name main={d.clinic} missing="No clinic recorded" sub={d.user}/>,
            <Code>{d.version}</Code>,
            <Ago iso={d.lastSeenAt}/>,
            <div style={{minWidth: 0, display: "flex", flexDirection: "column"}}>
              <Ago iso={d.lastPushAt} prefix="push " none="never"/>
              <Ago iso={d.lastPullAt} prefix="pull " none="never"/>
            </div>,
            <Count n={d.pending} hot={C.rust}/>,
            <Count n={d.failed} hot={C.redInk}/>,
          ]}
          sub={d => d.errorCode && (
            <div style={{display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", fontSize: 10.5, color: C.muted}}>
              <span>Last error</span><Code tone={d.state === "FAILING" ? "crit" : "warn"}>{d.errorCode}</Code>
              {d.errorAt && <span title={formatDateTime(d.errorAt)}>{timeAgo(d.errorAt)}</span>}
            </div>
          )}/>
      )}
    </PagedBody>
  );
}

// The device list with its filters. `summary` (may be null) gives the chip counts and the versions to pick from.
// `clinicsRemote` is passed where the clinic list is loaded for this card; a failure to load it shows here with a retry.
export function DevicesCard({idPrefix, summary, clinics, clinicsRemote, filter, onFilter, paged, caption = "One row per device, from its last report"}) {
  const clinicsLoading = !!clinicsRemote && clinicsRemote.status === "loading";
  const clinicsError = clinicsRemote && clinicsRemote.status === "error" ? clinicsRemote.error : null;
  const set = key => value => onFilter({...filter, [key]: value});
  const versions = versionChoices(summary ? summary.versions : []);
  if (filter.appVersion && !versions.includes(filter.appVersion)) versions.unshift(filter.appVersion);
  return (
    <Card>
      <CardHead icon="monitor" title="Devices" caption={caption}
        right={<button style={btnSm} onClick={paged.reload}><FI name="refresh" size={12} color={C.inkSoft}/>Refresh</button>}/>
      <FilterChips chips={deviceStateChips(summary, filter)} value={filter.state} onChange={set("state")}>
        <div style={{display: "flex", gap: "6px 12px", flexWrap: "wrap", justifyContent: "flex-end"}}>
          <SelectField id={`${idPrefix}-clinic`} label="Clinic" value={filter.clinicId} onChange={set("clinicId")}
            options={[{value: "", label: clinicsLoading ? "Loading…" : "All clinics"}, ...((clinicsRemote ? clinicsRemote.data : clinics) || []).map(c => ({value: c.id, label: c.name}))]}/>
          <SelectField id={`${idPrefix}-version`} label="App version" value={filter.appVersion} onChange={set("appVersion")}
            options={[{value: "", label: "All versions"}, ...versions.map(v => ({value: v, label: v}))]}/>
        </div>
      </FilterChips>
      {clinicsError && (
        <div role="alert" style={{padding: "6px 14px", borderBottom: `1px solid ${C.line}`, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", fontSize: 11.5, color: C.redInk}}>
          <span style={{flex: "1 1 200px", minWidth: 0, overflowWrap: "anywhere"}}>Could not load the clinics to filter by: {clinicsError.message}</span>
          <button style={btnSm} onClick={clinicsRemote.reload}>Try again</button>
        </div>
      )}
      <DeviceRows paged={paged} filtered={!!(filter.state || filter.clinicId || filter.appVersion)}/>
    </Card>
  );
}

// What a device gave up on. There is no record column on purpose: the API never says which record, or its values.
export function SyncFailuresCard({paged}) {
  return (
    <Card>
      <CardHead icon="alert" title="Changes a device gave up on" caption="For support to follow up · the kind of change and why, never which record or its values"
        right={<button style={btnSm} onClick={paged.reload}><FI name="refresh" size={12} color={C.inkSoft}/>Refresh</button>}/>
      <PagedBody paged={paged} what="the changes devices gave up on" empty="No device has given up on a change.">
        {items => (
          <Rows grid={FAILURE_GRID} items={items} keyOf={f => f.id}
            cols={[{label: "Device"}, {label: "Kind of change"}, {label: "Why"}, {label: "Attempts", right: true}, {label: "First failed"}, {label: "Last failed"}]}
            cells={f => [
              <Name main={f.device} missing="Unnamed device" sub={[f.clinic, f.user].filter(Boolean).join(" · ")}/>,
              <div className="fl-nw" style={{minWidth: 0}}><Code>{f.operation}</Code> <Mono size={11} color={C.inkSoft}>{f.entity}</Mono></div>,
              <span className="fl-nw" title={f.errorCode} style={{minWidth: 0}}><Code tone="crit">{f.errorCode}</Code></span>,
              <Mono size={12} color={C.inkSoft}>{num(f.attempts)}</Mono>,
              <span className="fl-nw"><Mono size={10.5} color={C.muted}>{formatDateTime(f.firstFailedAt)}</Mono></span>,
              <Ago iso={f.lastFailedAt}/>,
            ]}/>
        )}
      </PagedBody>
    </Card>
  );
}

// `settings` is a load of the settings query: silent and behind are worded from it, for `organizationId` when given
// (its own value, else the fleet value). While it loads, or if it fails, the states name the settings instead.
export function DeviceStateLegend({settings, organizationId}) {
  const t = settings && settings.status === "ready" ? deviceThresholds(settings.data, organizationId) : null;
  const rows = [...["FAILING", "SILENT", "BEHIND"].map(k => ({key: k, ...deviceState(k, t)})), {key: "HEALTHY", ...deviceState("HEALTHY"), meaning: "None of the above."}];
  const own = t && (t.silentOwn || t.behindOwn);
  return (
    <Card>
      <CardHead icon="list" title="What the states mean" caption="From each device's last report"/>
      <div style={{padding: "7px 12px 3px"}}>
        {rows.map(s => (
          <div key={s.key} style={{display: "flex", alignItems: "flex-start", gap: 9, padding: "3px 0"}}>
            <span style={{flexShrink: 0, width: 70}}><Pill tone={s.tone} dot={false}>{s.label}</Pill></span>
            <span style={{fontSize: 11.5, color: C.inkSoft, lineHeight: 1.45}}>{s.meaning}</span>
          </div>
        ))}
      </div>
      {settings && settings.status === "error" && (
        <div role="alert" style={{display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", padding: "4px 12px", fontSize: 11, color: C.redInk}}>
          <span style={{flex: "1 1 160px", minWidth: 0, overflowWrap: "anywhere"}}>Could not read the settings: {settings.error && settings.error.message}</span>
          <button style={btnXs} onClick={settings.reload}>Try again</button>
        </div>
      )}
      <NoteBox style={{marginTop: 5}}>
        {THRESHOLDS_NOTE}
        {own ? " This organization has its own value." : ""}
        {t && !organizationId && t.overrides ? ` ${t.overrides} ${t.overrides === 1 ? "organization has its" : "organizations have their"} own value; the meanings above are the fleet values.` : ""}
      </NoteBox>
      <CardFoot><a href="#configuration">Configuration</a></CardFoot>
    </Card>
  );
}

// Devices per platform and version, biggest group first. `tagFor(version)` may return {label, tone} to note a row.
export function VersionRows({versions, tagFor, empty = "No device has reported a version yet."}) {
  const rows = versionShares(versions);
  if (!rows.length) return <div style={{padding: "8px 12px", fontSize: 12, color: C.muted}}>{empty}</div>;
  return (
    <div style={{padding: "6px 12px 9px", display: "flex", flexDirection: "column", gap: 8}}>
      {rows.map(v => {
        const tag = tagFor ? tagFor(v) : null;
        return (
          <div key={`${v.platform}/${v.version}`}>
            <div style={{display: "flex", alignItems: "center", gap: "2px 8px", marginBottom: 4, flexWrap: "wrap"}}>
              <Code>{v.version}</Code>
              <span style={{fontSize: 11, color: C.muted}}>{v.platform}</span>
              {tag && <span style={{fontSize: 10.5, fontWeight: 600, color: tag.tone === "crit" ? C.redInk : C.sageDark}}>{tag.label}</span>}
              <span style={{marginLeft: "auto"}}><Mono size={11.5} color={C.ink} weight={600}>{num(v.devices)}</Mono></span>
            </div>
            <Bar pct={v.share} tone="idle"/>
          </div>
        );
      })}
    </div>
  );
}
