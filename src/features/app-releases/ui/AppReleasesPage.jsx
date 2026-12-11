// AppReleasesPage.jsx — App releases: what each channel of the clinic app is serving, read from the release feed.
// Devices on each version come from the fleet overview. Publishing and rollout by ring have no API yet; the design
// for them shows in sample mode only.
import React from "react";
import {alpha, C, FI, Pill, Code, Card, CardHead, Dot, Mono, btnLine, btnTerra, FleetShell, KpiStrip, KvRows, Rows, Two, Txt, StepList, CodeBlock, CardFoot, Remote, LoadingCard, ErrorCard, VersionRows, btnXs, btnOff} from "../../../shared/ui/index.js";
import {formatDate, formatDateTime, timeAgo} from "../../../shared/domain/time.js";
import {num} from "../../../shared/domain/numbers.js";
import {useAppReleases, useDeviceVersions} from "../application/useAppReleases.js";
import {RELEASE_STATE, canPromote, channelLabel, rolloutLabel, sizeLabel, shortHash, versionTag} from "../domain/app-releases.rules.js";

const AR_GRID = "minmax(150px,1.4fr) 64px minmax(110px,1fr) minmax(110px,1fr) 62px 96px";
const CH_GRID = "minmax(130px,1.1fr) minmax(130px,1.3fr) 96px 92px minmax(96px,0.8fr) 84px";

export default function AppReleasesPage() {
  const remote = useAppReleases();
  const live = !!remote.data && remote.data.source === "api";
  return (
    <FleetShell
      active="appreleases"
      wired
      title="App releases"
      caption="What each channel of the clinic app is serving, and the minimum version that may still sync"
      actions={<React.Fragment>
        {live && <button style={btnLine} onClick={remote.reload}><FI name="refresh" size={13} color={C.inkSoft}/>Refresh</button>}
        <a href="#releases" style={{...btnLine, textDecoration: "none"}}>Migrations</a>
        <button style={live ? {...btnTerra, ...btnOff} : btnTerra} disabled={live} title={live ? "Not available yet: publishing from Fleet arrives in a later phase" : undefined}><FI name="upload" size={13} color={live ? C.inkSoft : C.onAccent}/>Publish a build</button>
      </React.Fragment>}
    >
      <Remote remote={remote} what="app releases">{feed => (feed.source === "api" ? <LiveReleases feed={feed}/> : <SampleReleases {...feed}/>)}</Remote>
    </FleetShell>
  );
}

// Devices on each version, from every device's last report. Shown whether or not the feed can be read.
function DeviceVersions({channels}) {
  const remote = useDeviceVersions();
  if (remote.status === "error") return <ErrorCard error={remote.error} what="the devices on each version" onRetry={remote.reload}/>;
  if (!remote.data) return <LoadingCard what="the devices on each version"/>;
  const page = remote.data;
  return (
    <Card>
      <CardHead icon="monitor" title="Devices on each version" caption={`${num(page.devices)} ${page.devices === 1 ? "device has" : "devices have"} reported · counted ${formatDateTime(page.generatedAt)}`}
        right={<button style={btnXs} onClick={remote.reload}><FI name="refresh" size={12} color={C.inkSoft}/>Refresh</button>}/>
      <VersionRows versions={page.versions} tagFor={v => versionTag(channels, v)}/>
      <CardFoot><span>The version each device last reported, across every organization. A device does not report its channel, so Fleet does not count how many are below a channel's minimum.</span></CardFoot>
    </Card>
  );
}

function LiveReleases({feed}) {
  const [selected, setSelected] = React.useState(feed.channels.length ? feed.channels[0].key : "");
  if (!feed.available) {
    return (
      <React.Fragment>
      <Card pad="14px 16px">
        <div style={{display: "flex", alignItems: "flex-start", gap: 12}}>
          <FI name="alert" size={16} color={C.rust}/>
          <div style={{minWidth: 0}}>
            <div style={{fontSize: 12.5, fontWeight: 600}}>The release feed cannot be read from here</div>
            <div style={{fontSize: 12, color: C.inkSoft, marginTop: 4, lineHeight: 1.5, overflowWrap: "anywhere"}}>{feed.unavailableReason || "The admin API gave no reason."}</div>
            <div style={{fontSize: 11, color: C.muted, marginTop: 4, lineHeight: 1.5}}>The admin API reports that it cannot read the feed from where it runs, so there are no versions to show. This says nothing about the clinic app itself.</div>
          </div>
        </div>
      </Card>
      <DeviceVersions channels={[]}/>
      </React.Fragment>
    );
  }
  const current = feed.channels.find(c => c.key === selected) || feed.channels[0] || null;
  const kpis = [
    {label: "Channels", value: String(feed.channels.length), sub: `${feed.channels.filter(c => c.latest).length} with a release`, tone: "idle"},
    ...feed.channels.filter(c => c.latest).slice(0, 4).map(c => ({label: channelLabel(c), value: c.latest.version, sub: c.latest.releasedAt ? `released ${formatDate(c.latest.releasedAt)}` : "release date not recorded", tone: "idle"})),
  ];
  return (
    <React.Fragment>
      <KpiStrip items={kpis} min={170}/>
      <div className="fl-cols">
        <div className="fl-main">
          <Card>
            <CardHead icon="rocket" title="Channels" caption="The latest release on each channel · select one for its details"/>
            {feed.channels.length === 0 && <div style={{padding: "12px 14px", fontSize: 12, color: C.muted}}>The feed has no channels.</div>}
            {feed.channels.length > 0 && (
              <Rows grid={CH_GRID} items={feed.channels} keyOf={c => c.key} tone={c => (current && c.key === current.key ? "on" : null)}
                cols={[{label: "Channel"}, {label: "Latest version"}, {label: "Released"}, {label: "Minimum"}, {label: "Rollout"}, {label: "", right: true}]}
                cells={c => [
                  <button onClick={() => setSelected(c.key)} aria-pressed={!!current && c.key === current.key} style={{...btnXs, maxWidth: "100%"}}><span className="fl-nw">{channelLabel(c)}</span></button>,
                  c.latest ? <Two a={c.latest.version} b={c.latest.notes} mono/> : <Txt soft>Nothing published</Txt>,
                  <Mono size={10.5} color={C.muted}>{c.latest && c.latest.releasedAt ? formatDate(c.latest.releasedAt) : ""}</Mono>,
                  c.latest ? (c.latest.minSupported ? <Code>{c.latest.minSupported}</Code> : <Txt soft>Not set</Txt>) : null,
                  c.latest ? <Txt>{rolloutLabel(c.latest.rollout)}</Txt> : null,
                  c.latest && c.latest.mandatory ? <Pill tone="warn" dot={false}>Mandatory</Pill> : c.latest ? <Pill tone="idle" dot={false}>Optional</Pill> : null,
                ]}
                sub={c => c.revoked.length > 0 && (
                  <div style={{display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap"}}>
                    <span style={{fontSize: 10.5, color: C.rust, fontWeight: 600}}>Revoked</span>
                    {c.revoked.map(v => (
                      <span key={v.version} title={v.reason} style={{fontSize: 10.5, color: C.muted}}>
                        <Code tone="crit">{v.version}</Code> {[v.revokedAt ? formatDate(v.revokedAt) : "", v.reason].filter(Boolean).join(" · ")}
                      </span>
                    ))}
                  </div>
                )}/>
            )}
            <CardFoot><span>Read from the release feed the clinic app checks for updates. A device below the minimum must update before it syncs.</span></CardFoot>
          </Card>
          <DeviceVersions channels={feed.channels}/>
        </div>

        <div className="fl-rail">
          {current && current.latest && (
            <Card>
              <CardHead icon="terminal" title={`Build · ${channelLabel(current)}`} caption={`Version ${current.latest.version}`}/>
              <KvRows rows={[
                ["Released", current.latest.releasedAt ? `${formatDate(current.latest.releasedAt)} · ${timeAgo(current.latest.releasedAt)}` : "Not recorded"],
                ["File", current.latest.fileName || "Not recorded"],
                ["Size", sizeLabel(current.latest.sizeBytes) || "Not recorded"],
                ["SHA-256", shortHash(current.latest.sha256) || "Not recorded"],
                ["Signed", current.latest.signed == null ? "Not recorded" : current.latest.signed ? "Yes" : "No", current.latest.signed === false ? "crit" : undefined],
                ["Commit", current.latest.gitCommit ? current.latest.gitCommit.slice(0, 10) : "Not recorded"],
              ]}/>
              {current.latest.notesUrl && <div style={{padding: "0 12px 9px", fontSize: 11.5}}><a href={current.latest.notesUrl} target="_blank" rel="noopener">Release notes</a></div>}
            </Card>
          )}
          {current && (
            <Card>
              <CardHead icon="alert" title="Revoked versions" caption={channelLabel(current)}/>
              <div style={{padding: "4px 0"}}>
                {current.revoked.length === 0 && <div style={{padding: "6px 12px", fontSize: 12, color: C.muted}}>None on this channel.</div>}
                {current.revoked.map(v => (
                  <div key={v.version} style={{padding: "5px 12px"}}>
                    <div style={{display: "flex", alignItems: "center", gap: 8}}>
                      <Code tone="crit">{v.version}</Code>
                      <Mono size={10.5} color={C.muted}>{v.revokedAt ? formatDate(v.revokedAt) : "date not recorded"}</Mono>
                    </div>
                    {v.reason && <div style={{fontSize: 11, color: C.inkSoft, marginTop: 3, lineHeight: 1.4, overflowWrap: "anywhere"}}>{v.reason}</div>}
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </React.Fragment>
  );
}

function SampleReleases({RELEASES, PUBLISH_STEPS, MANIFEST, POLICY, PLATFORMS, AR_KPIS}) {
  return (
    <React.Fragment>
      <KpiStrip items={AR_KPIS}/>
      <div className="fl-cols">
        <div className="fl-main">
          <Card>
            <CardHead icon="rocket" title="Releases" caption="Windows · newest first"/>
            <Rows grid={AR_GRID} items={RELEASES} keyOf={r => r.v}
              cols={[{label: "Version"}, {label: "Channel"}, {label: "Published"}, {label: "Rollout"}, {label: "Devices", right: true}, {label: "State", right: true}]}
              tone={r => (r.state === "withdrawn" ? "crit" : r.state === "rolling" ? "on" : null)}
              cells={r => [
                <Two a={r.v} b={r.notes} mono/>,
                <Code tone={r.channel === "Beta" ? "info" : undefined}>{r.channel}</Code>,
                <Mono size={10.5} color={C.muted}>{r.published}</Mono>,
                <Txt>{r.rollout}</Txt>,
                <Mono size={11.5} color={C.inkSoft} weight={600}>{r.devices}</Mono>,
                <Pill tone={RELEASE_STATE[r.state].tone} dot={false}>{RELEASE_STATE[r.state].label}</Pill>,
              ]}
              sub={r => (canPromote(r) || r.state === "current") && (
                <div style={{display: "flex", justifyContent: "flex-end", gap: 7}}>
                  {canPromote(r) && <button style={btnXs}>Widen to Early ring</button>}
                  {canPromote(r) && <button style={btnXs}>Promote to Stable</button>}
                  <button style={{...btnXs, color: C.rust, border: `1px solid ${alpha(C.red, "55")}`}}>Withdraw</button>
                </div>
              )}/>
          </Card>

          <Card>
            <CardHead icon="upload" title="Publishing 5.3.0-beta.2" caption="Each step is recorded; a release is never edited in place"
              right={<Pill tone="info" dot={false}>Step 5 of 6</Pill>}/>
            <StepList steps={PUBLISH_STEPS}/>
          </Card>
        </div>

        <div className="fl-rail">
          <Card>
            <CardHead icon="terminal" title="Manifest · stable" caption="What the app reads to find an update"/>
            <div style={{padding: 12}}><CodeBlock lines={MANIFEST}/></div>
          </Card>
          <Card>
            <CardHead icon="sliders" title="Update policy" caption="Applies to every device"
              right={<button style={btnXs}>Edit</button>}/>
            <KvRows rows={POLICY}/>
          </Card>
          <Card>
            <CardHead icon="monitor" title="Platforms" caption="Where builds are distributed"/>
            <div style={{padding: "4px 0"}}>
              {PLATFORMS.map(p => (
                <div key={p.name} style={{display: "flex", alignItems: "center", gap: 10, padding: "5px 12px"}}>
                  <Dot tone={p.tone} size={7}/>
                  <div style={{flex: 1, minWidth: 0}}>
                    <div style={{fontSize: 12, fontWeight: 600}}>{p.name}</div>
                    <div className="fl-nw" style={{fontSize: 10.5, color: C.muted}}>{p.how}</div>
                  </div>
                  <Pill tone={p.tone} dot={false}>{p.state}</Pill>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </React.Fragment>
  );
}
