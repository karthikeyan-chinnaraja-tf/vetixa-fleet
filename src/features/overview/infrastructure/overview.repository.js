// overview.repository.js — the fleet in one answer: counts, one row per organization, versions in use.
// The admin API in api mode; overview.sample.js in sample mode.
import {adminApi, isSampleMode} from "../../../shared/infrastructure/adminApi.js";
import {VERSION_FIELDS, mapVersionCount} from "../../../shared/infrastructure/deviceSync.js";
import {loadSettings} from "../../../shared/infrastructure/fleetSettings.js";
import {orgSlug, orgInitials, orgColor} from "../../../shared/domain/orgIdentity.js";
import {sampleOverview} from "./overview.sample.js";

export const OVERVIEW_QUERY = `query FleetOverview {
  overview {
    generatedAt organizationCount clinicCount staffCount deviceCount failingDeviceCount silentDeviceCount pendingChanges failedChanges
    jobCount unhealthyJobCount securityWarningsLast24h deadLetterMessages
    versions { ${VERSION_FIELDS} }
    organizations { id name code clinicCount staffCount deviceCount failingDeviceCount silentDeviceCount pendingChanges failedChanges securityWarningsLast24h lastActivityAt }
  }
}`;

const mapOrg = o => ({
  id: o.id, name: o.name, code: o.code, route: `org-${orgSlug(o)}`, mark: orgInitials(o.name), color: orgColor(o.code || o.id),
  clinics: o.clinicCount, staff: o.staffCount, devices: o.deviceCount, failing: o.failingDeviceCount, silent: o.silentDeviceCount,
  pending: o.pendingChanges, failed: o.failedChanges, warnings: o.securityWarningsLast24h, lastActivityAt: o.lastActivityAt || null,
});

// deadLetters is null when the queues could not be read. It is never turned into a zero.
export function mapOverview(o) {
  return {
    source: "api",
    generatedAt: o.generatedAt,
    totals: {
      organizations: o.organizationCount, clinics: o.clinicCount, staff: o.staffCount, devices: o.deviceCount, failing: o.failingDeviceCount, silent: o.silentDeviceCount,
      pending: o.pendingChanges, failed: o.failedChanges, jobs: o.jobCount, unhealthyJobs: o.unhealthyJobCount, warnings: o.securityWarningsLast24h,
    },
    deadLetters: typeof o.deadLetterMessages === "number" ? o.deadLetterMessages : null,
    versions: o.versions.map(mapVersionCount),
    orgs: o.organizations.map(mapOrg),
  };
}

export const overviewRepository = {
  load: async () => (isSampleMode() ? sampleOverview() : mapOverview((await adminApi.query(OVERVIEW_QUERY)).overview)),
  // Silent counts follow a setting; the page says which value.
  settings: () => loadSettings(),
};
