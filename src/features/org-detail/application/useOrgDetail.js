// useOrgDetail.js — the page's use case: everything the screen needs, in one call.
// The repository returns the raw subscription; which modules that gives the org is a domain rule.
import {orgDetailRepository} from "../infrastructure/org-detail.repository.js";
import {PLAN_LIMITS} from "../../../shared/domain/plans.js";
import {entitlements, addonsTotal} from "../../../shared/domain/modules.js";

export function useOrgDetail() {
  const data = orgDetailRepository.load();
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
