// remoteBits.jsx — what a page shows while data is on its way, when it failed, and where data is not real.
import React from "react";
import {FONT_SANS, FONT_MONO} from "./designSystem.jsx";
import {C, Mono} from "./opsBits.jsx";
import {Card, CardHead, FI, Dot} from "./fleetBits.jsx";
import {btnSm} from "./patterns.jsx";

// A button that cannot be used yet. Spread it after the button's own style. It is not dimmed with opacity,
// so its label keeps its contrast; give an icon inside it C.inkSoft.
export const btnOff = {background: C.cardAlt, color: C.inkSoft, border: `1px dashed ${C.mutedSoft}`, boxShadow: "none", cursor: "not-allowed"};

export function LoadingCard({what = "this page"}) {
  return (
    <Card pad="14px 16px">
      <div role="status" style={{display: "flex", alignItems: "center", gap: 10, fontSize: 12, color: C.muted}}>
        <Dot tone="idle" size={7} pulse/> Loading {what}…
      </div>
    </Card>
  );
}

const ERROR_TITLE = {
  NETWORK: "Fleet could not reach the admin API",
  FORBIDDEN: "Your role does not allow this",
  NOT_FOUND: "Not found",
  VALIDATION_FAILED: "The admin API did not accept the request",
};

export function ErrorCard({error, what = "this page", onRetry}) {
  const code = (error && error.code) || "INTERNAL";
  return (
    <Card pad="12px 16px">
      <div role="alert" style={{display: "flex", alignItems: "flex-start", gap: 12, flexWrap: "wrap"}}>
        <FI name="alert" size={16} color={C.redInk}/>
        <div style={{flex: "1 1 240px", minWidth: 0}}>
          <div style={{fontSize: 12.5, fontWeight: 600, color: C.redInk}}>{ERROR_TITLE[code] || `Could not load ${what}`}</div>
          <div style={{fontSize: 12, color: C.inkSoft, marginTop: 3, lineHeight: 1.5, overflowWrap: "anywhere"}}>{(error && error.message) || "Something went wrong."}</div>
          <div style={{marginTop: 4, overflowWrap: "anywhere"}}>
            <Mono size={10.5} color={C.muted}>{code}{error && error.requestId ? ` · request ${error.requestId}` : ""}</Mono>
          </div>
        </div>
        {onRetry && <button style={btnSm} onClick={onRetry}><FI name="refresh" size={12} color={C.inkSoft}/>Try again</button>}
      </div>
    </Card>
  );
}

// Renders `children(data)` once the load is ready; the loading and error states are the same on every page.
export function Remote({remote, what, children}) {
  if (remote.status === "loading") return <LoadingCard what={what}/>;
  if (remote.status === "error") return <ErrorCard error={remote.error} what={what} onRetry={remote.reload}/>;
  return children(remote.data);
}

const tag = {fontFamily: FONT_MONO, fontSize: 9.5, fontWeight: 700, letterSpacing: 0.8, textTransform: "uppercase", padding: "2px 7px", borderRadius: 5, background: C.ink, color: C.card, flexShrink: 0, whiteSpace: "nowrap"};

// A small tag for a card whose content is still sample data on an otherwise real page.
export function SampleTag({children = "Sample data"}) {
  return <span style={tag}>{children}</span>;
}

// A strip across a page (or part of one) that is not connected to the admin API.
export function DataNote({label = "Sample data", children}) {
  return (
    <div style={{display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", padding: "6px 12px", background: C.cardAlt, border: `1px dashed ${C.mutedSoft}`, borderRadius: 10}}>
      <span style={tag}>{label}</span>
      <span style={{flex: "1 1 200px", minWidth: 0, fontSize: 11.5, color: C.inkSoft, lineHeight: 1.4}}>{children}</span>
    </div>
  );
}

// The decided pricing, for the pages that still show the earlier plan-and-module design.
export function PricingNote({children}) {
  return (
    <DataNote label="Future scope">
      Decided pricing is one flat price per clinic per month, with unlimited staff and no module gating. The amount is not decided. {children}
    </DataNote>
  );
}

// Stands in for a part of a real page that the admin API cannot fill yet.
export function LaterPhase({icon = "clock", title, children, needs}) {
  return (
    <Card pad="14px 16px">
      <div style={{display: "flex", alignItems: "flex-start", gap: 12}}>
        <FI name={icon} size={16} color={C.muted}/>
        <div style={{minWidth: 0}}>
          <div style={{display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap"}}>
            <span style={{fontSize: 12.5, fontWeight: 600}}>{title}</span>
            <SampleTag>Arrives in a later phase</SampleTag>
          </div>
          <div style={{fontSize: 12, color: C.inkSoft, marginTop: 4, lineHeight: 1.5}}>{children}</div>
          {needs && <div style={{fontSize: 11, color: C.muted, marginTop: 4, lineHeight: 1.5}}>Needs: {needs}</div>}
        </div>
      </div>
    </Card>
  );
}

// On a real page: what it leaves out because the admin API does not have it, and where that lives instead.
export function Elsewhere({title = "Not on this page", children}) {
  return (
    <Card>
      <CardHead icon="external" title={title} caption="What the admin API does not have"/>
      <div style={{padding: "8px 12px 10px", fontSize: 11.5, color: C.inkSoft, lineHeight: 1.5}}>{children}</div>
    </Card>
  );
}

export function NotMeasured({children = "Not measured yet"}) {
  return <span style={{fontSize: 11, color: C.muted}}>{children}</span>;
}

const control = {
  fontFamily: FONT_SANS, fontSize: 11.5, color: C.ink, background: C.card, border: `1px solid ${C.line}`,
  borderRadius: 8, padding: "4px 8px", minWidth: 0, maxWidth: "100%", height: 28,
};
const controlLabel = {fontSize: 9.5, fontWeight: 700, letterSpacing: 0.6, textTransform: "uppercase", color: C.muted, whiteSpace: "nowrap"};

// A labelled native select. options: [{value, label}].
export function SelectField({id, label, value, options, onChange}) {
  return (
    <label htmlFor={id} style={{display: "inline-flex", alignItems: "center", gap: 6, minWidth: 0}}>
      <span style={controlLabel}>{label}</span>
      <select id={id} value={value} onChange={e => onChange(e.target.value)} style={control}>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

// The organization a per-organization page is showing, with room beside it for a line about that organization.
export function OrgPickerBar({id, orgs, value, onChange, children}) {
  return (
    <Card pad="7px 12px">
      <div style={{display: "flex", alignItems: "center", gap: "6px 14px", flexWrap: "wrap", fontSize: 11.5, color: C.inkSoft}}>
        <SelectField id={id} label="Organization" value={value} onChange={onChange} options={orgs.map(o => ({value: o.id, label: o.name}))}/>
        {children}
      </div>
    </Card>
  );
}

// A labelled native input (text or date). It is controlled: the page owns the value.
export function InputField({id, label, value, onChange, type = "text", placeholder, width = 120}) {
  return (
    <label htmlFor={id} style={{display: "inline-flex", alignItems: "center", gap: 6, minWidth: 0}}>
      <span style={controlLabel}>{label}</span>
      <input id={id} type={type} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} style={{...control, width}}/>
    </label>
  );
}

export function LoadMore({paged, shown}) {
  return (
    <div style={{padding: "6px 14px", background: C.cardAlt, borderTop: `1px solid ${C.line}`, display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", fontSize: 11, color: C.muted}}>
      <span>Showing {shown} {shown === 1 ? "entry" : "entries"}{paged.hasMore ? "" : " · end of the list"}</span>
      {paged.moreError && <span role="alert" style={{color: C.redInk}}>Could not load more: {paged.moreError.message}</span>}
      {paged.hasMore && <button style={{...btnSm, marginLeft: "auto"}} disabled={paged.loadingMore} onClick={paged.loadMore}>{paged.loadingMore ? "Loading…" : "Load more"}</button>}
    </div>
  );
}
