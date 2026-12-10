// app-releases.sample.js — sample data for sample mode only: the release list, publishing steps and device counts of the design.
const RELEASES = [
  {v: "5.3.0-beta.2", channel: "Beta", published: "2 days ago", rollout: "Canary · 2 orgs", devices: 12, state: "rolling", notes: "Inventory batches, faster visit list"},
  {v: "5.2.1", channel: "Stable", published: "3 days ago", rollout: "All rings", devices: 318, state: "current", notes: "Fixes prescription print margins"},
  {v: "5.2.0", channel: "Stable", published: "3 weeks ago", rollout: "All rings", devices: 44, state: "superseded", notes: "Vaccination certificates"},
  {v: "5.1.4", channel: "Stable", published: "6 weeks ago", rollout: "All rings", devices: 52, state: "superseded", notes: "Sync retry improvements"},
  {v: "5.1.3", channel: "Stable", published: "7 weeks ago", rollout: "Pulled after 1 day", devices: 0, state: "withdrawn", notes: "Crash when printing a prescription"},
];

const PUBLISH_STEPS = [
  {label: "Installer uploaded", meta: "Vetixa-5.3.0-beta.2-win-x64 · 84 MB · versioned folder, never overwritten", state: "done"},
  {label: "Checksum and signature verified", meta: "sha256 9f2c…e41a", state: "done"},
  {label: "Release notes written", meta: "Shown in the app as What's new", state: "done"},
  {label: "Published to Beta for the canary ring", meta: "2 orgs · 12 devices updated, 0 failures", state: "done"},
  {label: "Promote to Stable", meta: "Allowed after 48h on canary with no update failures · 9h to go", state: "now"},
  {label: "Raise the minimum version", meta: "Optional. Only after a contract migration needs it.", state: "todo"},
];

const MANIFEST = [
  '{ "channel": "stable",',
  '  "version": "5.2.1",',
  '  "minSupported": "5.1.0",',
  '  "url": ".../win/5.2.1/Vetixa-5.2.1-win-x64",',
  '  "sha256": "41be…07c2",',
  '  "notes": "Fixes prescription print margins" }',
];

const POLICY = [
  ["Checks for updates", "on launch, then every 6h"], ["Below minimum", "must update to sync"],
  ["Otherwise", "can defer 3 times"], ["Roll back", "withdraw, manifest points back"],
];

const PLATFORMS = [
  {name: "Windows", how: "Direct download through CloudFront", state: "Live", tone: "ok"},
  {name: "Android", how: "Distribution path not decided", state: "Not set up", tone: "idle"},
  {name: "iOS", how: "Distribution path not decided", state: "Not set up", tone: "idle"},
];

const AR_KPIS = [
  {label: "Stable", value: "5.2.1", sub: "published 3 days ago", tone: "idle"},
  {label: "Beta", value: "5.3.0", sub: "beta.2 · canary ring", tone: "info"},
  {label: "On latest stable", value: "74", unit: "%", sub: "318 of 431 devices", tone: "ok"},
  {label: "Below minimum", value: "17", sub: "devices under 5.1.0", tone: "warn"},
  {label: "Update failures", value: "3", sub: "last 7 days", tone: "warn"},
];

export const sampleAppReleases = () => ({source: "sample", RELEASES, PUBLISH_STEPS, MANIFEST, POLICY, PLATFORMS, AR_KPIS});
