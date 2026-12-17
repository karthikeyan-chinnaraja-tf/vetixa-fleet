// app-releases.rules.js — states of a clinic app release. No React, no data access.
export const RELEASE_STATE = {
  current: {label: "Current", tone: "ok"},
  rolling: {label: "Rolling out", tone: "info"},
  superseded: {label: "Superseded", tone: "idle"},
  withdrawn: {label: "Withdrawn", tone: "crit"},
};

export const canPromote = release => release.channel === "Beta" && release.state === "rolling";

// ---- The release feed as the admin API returns it ----
export const channelLabel = c => `${c.platform} · ${c.channel}`;
export const rolloutLabel = pct => (pct == null ? "Not set" : pct >= 100 ? "Everyone" : `${pct}% of devices`);
export function sizeLabel(bytes) {
  if (bytes == null) return "";
  return bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
export const shortHash = hash => (hash && hash.length > 16 ? `${hash.slice(0, 8)}…${hash.slice(-6)}` : hash || "");

// How a version that devices report relates to the feed: an exact match on platform and version, nothing inferred.
// Platform names are compared without case because the feed and the devices may spell them differently.
export function versionTag(channels, v) {
  const same = c => String(c.platform).toLowerCase() === String(v.platform).toLowerCase();
  const revokedOn = channels.filter(c => same(c) && c.revoked.some(r => r.version === v.version));
  if (revokedOn.length) return {label: `Revoked on ${revokedOn.map(c => c.channel).join(", ")}`, tone: "crit"};
  const latestOn = channels.filter(c => same(c) && c.latest && c.latest.version === v.version);
  return latestOn.length ? {label: `Latest on ${latestOn.map(c => c.channel).join(", ")}`, tone: "ok"} : null;
}
