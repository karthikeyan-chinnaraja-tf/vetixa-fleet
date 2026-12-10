// app-releases.repository.js — the clinic app's release feed, per platform and channel.
// The admin API in api mode; app-releases.sample.js in sample mode.
import {adminApi, isSampleMode} from "../../../shared/infrastructure/adminApi.js";
import {sampleAppReleases} from "./app-releases.sample.js";

export const APP_RELEASES_QUERY = `query FleetAppReleases {
  appReleases {
    available unavailableReason
    channels {
      platform channel
      latest { version releasedAt mandatory minSupportedVersion rolloutPercentage notes releaseNotesUrl fileName sizeBytes sha256 signed gitCommit }
      revoked { version revokedAt reason }
    }
  }
}`;

const mapRelease = r => (r ? {
  version: r.version, releasedAt: r.releasedAt || null, mandatory: r.mandatory, minSupported: r.minSupportedVersion || "",
  rollout: typeof r.rolloutPercentage === "number" ? r.rolloutPercentage : null, notes: r.notes || "", notesUrl: r.releaseNotesUrl || "",
  fileName: r.fileName || "", sizeBytes: typeof r.sizeBytes === "number" ? r.sizeBytes : null, sha256: r.sha256 || "",
  signed: typeof r.signed === "boolean" ? r.signed : null, gitCommit: r.gitCommit || "",
} : null);

export function mapAppReleases(feed) {
  return {
    source: "api",
    available: feed.available,
    unavailableReason: feed.unavailableReason || "",
    channels: feed.channels.map(c => ({
      key: `${c.platform}/${c.channel}`, platform: c.platform, channel: c.channel, latest: mapRelease(c.latest),
      revoked: c.revoked.map(v => ({version: v.version, revokedAt: v.revokedAt || null, reason: v.reason || ""})),
    })),
  };
}

export const appReleasesRepository = {
  load: async () => (isSampleMode() ? sampleAppReleases() : mapAppReleases((await adminApi.query(APP_RELEASES_QUERY)).appReleases)),
};
