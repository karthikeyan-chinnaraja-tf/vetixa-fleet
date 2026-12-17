// subscriptions.rules.js — what a subscription is worth and which ones need a person. No React, no data access.
import {PLAN_LIMITS} from "../../../shared/domain/plans.js";
import {addonsTotal} from "../../../shared/domain/modules.js";

// Monthly recurring revenue before GST. A trial or a suspended org earns nothing.
export const monthlyNet = sub => (["trial", "suspended", "cancelled"].includes(sub.status) ? 0 : PLAN_LIMITS[sub.plan].net + addonsTotal(sub.addons));
export const listPrice = sub => PLAN_LIMITS[sub.plan].net + addonsTotal(sub.addons);
export const needsAttention = sub => ["past_due", "restricted", "suspended"].includes(sub.status);

export const subscriptionFilters = subs => ({
  all: subs,
  active: subs.filter(s => s.status === "active"),
  trial: subs.filter(s => s.status === "trial"),
  attention: subs.filter(needsAttention),
});
