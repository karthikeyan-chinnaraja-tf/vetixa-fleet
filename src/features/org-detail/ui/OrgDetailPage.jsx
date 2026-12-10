// OrgDetailPage.jsx — one organization. The header, Overview, Clinics and Audit read the admin API.
// The other tabs have no API yet: against a real API they say so, and in sample mode they show the design's sample.
import React from "react";
import {C, FONT_SANS, FI, Pill, OrgMark, Mono, btnLine, btnTerra, FleetShell, navigate, Remote, LaterPhase} from "../../../shared/ui/index.js";
import {formatDate} from "../../../shared/domain/time.js";
import {useOrgDetail} from "../application/useOrgDetail.js";
import {ORG_STATE} from "../domain/org-detail.rules.js";
import {LiveOverview, ClinicsCard, OrgAuditCard} from "./OrgLiveTabs.jsx";
import {OrgSampleOverview} from "./OrgSampleOverview.jsx";
import {SampleUsersCard, SampleAddClinic, DevicesSyncTab, OrgFlagsTab, OrgUsageTab, SampleOrgAccess} from "./OrgTabs.jsx";
import {OrgSubscriptionTab} from "./OrgSubscriptionTab.jsx";
import {OrgConfigTab} from "./OrgConfigTab.jsx";

const TABS = [
  {id: "overview", label: "Overview", icon: "grid"},
  {id: "clinics", label: "Clinics", icon: "building"},
  {id: "sync", label: "Devices & sync", icon: "refresh"},
  {id: "subscription", label: "Subscription", icon: "calendar"},
  {id: "config", label: "Configuration", icon: "gear"},
  {id: "flags", label: "Flags", icon: "flag"},
  {id: "usage", label: "Usage", icon: "coin"},
  {id: "audit", label: "Audit", icon: "shieldCheck"},
];

// What each tab without an API will show, and what the backend has to provide first.
const LATER = {
  sync: {icon: "refresh", title: "Devices and sync", body: "Each device's app version, last sync, and pending and failed changes, with the server queues for this organization.", needs: "the device heartbeat, planned for phase 2."},
  subscription: {icon: "calendar", title: "Subscription", body: "Billing is recorded by hand for now. Pricing is one flat price per clinic per month with unlimited staff; the amount is not decided.", needs: "a place to record invoices and payments for an organization."},
  config: {icon: "gear", title: "Configuration", body: "This organization's own settings and any override of a fleet-wide value.", needs: "platform settings and per-organization overrides."},
  flags: {icon: "flag", title: "Feature flags", body: "Which flags are on for this organization and why.", needs: "flags and overrides in the platform schema."},
  usage: {icon: "coin", title: "Usage", body: "Storage, SMS and WhatsApp use. Quotas are soft limits and clinical work is never blocked.", needs: "per-organization message and storage counts."},
};

const SAMPLE_TABS = {sync: DevicesSyncTab, subscription: OrgSubscriptionTab, config: OrgConfigTab, flags: OrgFlagsTab, usage: OrgUsageTab};

const routeOf = (orgKey, tab) => `org-${orgKey}${tab === "overview" ? "" : "-" + tab}`;

function Identity({detail}) {
  const o = detail ? detail.org : null;
  const state = o ? ORG_STATE[o.state] || ORG_STATE.unknown : null;
  const meta = o ? [o.schema, o.id, "created " + formatDate(o.createdAt)].join(" · ") : "";
  return (
    <div style={{display: "flex", alignItems: "center", gap: 10, minWidth: 0, flex: "1 1 320px"}}>
      <a href="#organizations" aria-label="Back to organizations" style={{
        width: 28, height: 28, borderRadius: 8, flexShrink: 0,
        border: `1px solid ${C.line}`, background: C.card, textDecoration: "none",
        display: "flex", alignItems: "center", justifyContent: "center",
      }}><FI name="back" size={14} color={C.inkSoft}/></a>
      {o && <OrgMark code={o.mark} color={o.color} size={30} radius={8}/>}
      <div style={{minWidth: 0}}>
        <div style={{display: "flex", alignItems: "center", gap: 8, minWidth: 0}}>
          <h1 className="fl-nw" style={{margin: 0, fontSize: 18, fontWeight: 700, letterSpacing: -0.3, minWidth: 0}}>{o ? o.name : "Organization"}</h1>
          {state && <Pill tone={state.tone} pulse={o.state === "provisioning"}>{state.label}</Pill>}
        </div>
        {o && <div className="fl-nw" title={meta} style={{minWidth: 0}}><Mono size={10.5} color={C.muted}>{meta}</Mono></div>}
      </div>
    </div>
  );
}

function TabStrip({tab, setTab}) {
  return (
    <div className="fl-railscroll" style={{
      display: "inline-flex", gap: 3, padding: 4, alignSelf: "flex-start", flexWrap: "nowrap", maxWidth: "100%", overflowX: "auto", overflowY: "hidden", flexShrink: 0,
      background: C.card, border: `1px solid ${C.line}`, borderRadius: 12,
    }}>
      {TABS.map(t => {
        const on = t.id === tab;
        return <button key={t.id} onClick={() => setTab(t.id)} aria-pressed={on} style={{
          display: "inline-flex", alignItems: "center", gap: 6, padding: "5px 11px", borderRadius: 8,
          background: on ? C.cardAlt : "transparent", border: `1px solid ${on ? C.line : "transparent"}`,
          boxShadow: on ? C.shadow : "none",
          fontSize: 12, fontWeight: on ? 600 : 500, fontFamily: FONT_SANS, whiteSpace: "nowrap", flexShrink: 0,
          color: on ? C.ink : C.muted, cursor: "pointer",
        }}>
          <FI name={t.icon} size={13} color={on ? C.terra : C.muted}/>{t.label}
        </button>;
      })}
    </div>
  );
}

function TabBody({detail, tab, orgKey}) {
  const sample = detail.source === "sample";
  if (tab === "overview") return sample ? <OrgSampleOverview/> : <LiveOverview detail={detail} clinicsHref={`#${routeOf(orgKey, "clinics")}`}/>;
  if (tab === "clinics") {
    if (!sample) return <ClinicsCard detail={detail}/>;
    return (
      <div className="fl-cols">
        <div className="fl-main"><ClinicsCard detail={detail}/><SampleUsersCard/></div>
        <div className="fl-rail"><SampleAddClinic/></div>
      </div>
    );
  }
  if (tab === "audit") {
    return (
      <React.Fragment>
        <OrgAuditCard detail={detail}/>
        {sample ? <SampleOrgAccess/> : (
          <LaterPhase icon="key" title="Support sessions" needs="support-session grants that write to this organization's data-access log.">
            Read-only, time-boxed access to this organization, with a reason the owner can see. Its data-access log is on the <a href="#audit">Audit and access</a> page.
          </LaterPhase>
        )}
      </React.Fragment>
    );
  }
  if (sample) {
    const Tab = SAMPLE_TABS[tab];
    return <Tab/>;
  }
  const later = LATER[tab];
  return <LaterPhase icon={later.icon} title={later.title} needs={later.needs}>{later.body}</LaterPhase>;
}

export default function OrgDetailPage({orgKey, tab = "overview"}) {
  const remote = useOrgDetail(orgKey);
  const detail = remote.data;
  const sample = !!detail && detail.source === "sample";
  return (
    <FleetShell
      active="orgdetail"
      wired
      identity={<Identity detail={detail}/>}
      tabs={<TabStrip tab={tab} setTab={t => navigate(routeOf(orgKey, t))}/>}
      actions={sample ? (
        <React.Fragment>
          <button style={btnLine}><FI name="external" size={13} color={C.inkSoft}/>Open as tenant · read-only</button>
          <button style={btnLine}><FI name="refresh" size={13} color={C.inkSoft}/>Request device sync</button>
          <a href="#audit" style={{...btnTerra, textDecoration: "none"}}><FI name="key" size={13} color={C.onAccent}/>Support session</a>
        </React.Fragment>
      ) : <button style={btnLine} onClick={remote.reload}><FI name="refresh" size={13} color={C.inkSoft}/>Refresh</button>}
    >
      <Remote remote={remote} what="this organization">{d => <TabBody detail={d} tab={tab} orgKey={orgKey}/>}</Remote>
    </FleetShell>
  );
}
