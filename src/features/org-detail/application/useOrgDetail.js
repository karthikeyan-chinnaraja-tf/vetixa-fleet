// useOrgDetail.js — the page's use cases.
//   useOrgDetail(orgKey)   the organization, its groups and clinics (admin API, or the sample in sample mode)
//   useOrgAudit(id)        its audit log, paged
//   useOrgSyncSummary(id), useOrgDevices(id, filter), useOrgSyncFailures(id)   its devices and sync; api mode only
//   useOrgStanding(id), useOrgInvoices(id), useOrgUsage(id)   its subscription, invoices and usage; api mode only
//   useOrgSample()         the sample bundle for the tabs in sample mode
import {useRemote, usePaged, useLastReady} from "../../../shared/application/useRemote.js";
import {replaceBy} from "../../../shared/domain/commercial.js";
import {useAction} from "../../../shared/application/useAction.js";
import {usePermissions} from "../../../shared/application/permissions.js";
import {orgDetailRepository} from "../infrastructure/org-detail.repository.js";
import {PLAN_LIMITS} from "../../../shared/domain/plans.js";
import {entitlements, addonsTotal} from "../../../shared/domain/modules.js";

export function useOrgDetail(orgKey) {
  return useRemote(() => orgDetailRepository.load(orgKey), [orgKey]);
}

export function useOrgAudit(organizationId) {
  return usePaged(cursor => orgDetailRepository.auditEvents(organizationId, cursor), [organizationId]);
}

export const useOrgSyncSummary = organizationId => useRemote(() => orgDetailRepository.syncSummary(organizationId), [organizationId]);
export const useOrgDevices = (organizationId, filter) => usePaged(cursor => orgDetailRepository.devices(organizationId, filter, cursor), [organizationId, JSON.stringify(filter)]);
export const useOrgSyncFailures = organizationId => usePaged(cursor => orgDetailRepository.syncFailures(organizationId, cursor), [organizationId]);
export const useOrgSettings = () => useRemote(() => orgDetailRepository.settings(), []);
export const useOrgFlags = () => useRemote(() => orgDetailRepository.flags(), []);
export const useOrgPermissions = usePermissions;
const replaceIn = remote => (key, next) => remote.update(list => list.map(x => (x.key === key ? next : x)));
export const useOrgFlagOverride = remote => useAction((key, organizationId, enabled, reason) => orgDetailRepository.flagOverride(key, organizationId, enabled, reason), f => replaceIn(remote)(f.key, f));
export const useOrgSettingOverride = remote => useAction((key, organizationId, value, reason) => orgDetailRepository.settingOverride(key, organizationId, value, reason), s => replaceIn(remote)(s.key, s));
export const useOrgSupportSessions = organizationId => useRemote(() => orgDetailRepository.supportSessions(organizationId), [organizationId]);

export const useOrgStanding = organizationId => useRemote(() => orgDetailRepository.standing(organizationId), [organizationId]);
export const useOrgInvoices = organizationId => useRemote(() => orgDetailRepository.invoices(organizationId), [organizationId]);
export const useOrgUsage = organizationId => useRemote(() => orgDetailRepository.usage(organizationId), [organizationId]);
export {useLastReady};
const withSub = standing => sub => standing.update(s => (s ? {...s, subscription: sub} : s));
export const useOrgSetSubscription = standing => useAction((organizationId, input) => orgDetailRepository.setSubscription(organizationId, input), withSub(standing));
export const useOrgCancelSubscription = standing => useAction((organizationId, reason) => orgDetailRepository.cancelSubscription(organizationId, reason), withSub(standing));
// An invoice change can open or lift a restriction, so the standing is read again after one.
export const useOrgRecordInvoice = (invoices, standing) => useAction(input => orgDetailRepository.recordInvoice(input), inv => { invoices.update(list => replaceBy("id", list, inv)); standing.reload(); });
export const useOrgInvoiceChange = (invoices, standing) => useAction((kind, id, a, b) => orgDetailRepository.changeInvoice(kind, id, a, b), inv => { invoices.update(list => replaceBy("id", list, inv)); standing.reload(); });

// The repository returns the raw subscription; which modules that gives the org is a domain rule.
export function useOrgSample() {
  const data = orgDetailRepository.sample();
  const sub = data.ORG_SUBSCRIPTION;
  return {
    ...data,
    ORG_SUB: {
      ...sub,
      planNet: PLAN_LIMITS[sub.plan].net,
      addonsNet: addonsTotal(sub.addons),
      modules: entitlements(sub.plan, sub.addons, sub.grants),
    },
  };
}
