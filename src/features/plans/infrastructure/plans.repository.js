// plans.repository.js — mock adapter. The catalog is small and changes rarely; it lives in platform.plans and platform.modules.
import {PLAN_LIMITS} from "../../../shared/domain/plans.js";
import {MODULES} from "../../../shared/domain/modules.js";
import {SUBSCRIPTIONS} from "../../../shared/infrastructure/mockSubscriptions.js";

const TERMS = [
  ["Trial", "30 days, no card"], ["Cycles", "monthly or annual"], ["Upgrade", "at once"],
  ["Downgrade", "at period end"], ["Add-on", "add or remove any day"],
];

export const plansRepository = {
  load: () => ({
    plans: PLAN_LIMITS, modules: MODULES, TERMS,
    orgsOn: Object.values(SUBSCRIPTIONS).reduce((a, s) => ({...a, [s.plan]: (a[s.plan] || 0) + 1}), {}),
  }),
};
