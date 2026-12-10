// modules.js — the product modules an org can have, and how it gets them.
// Entitlement is commercial (what the org pays for). A feature flag is engineering (what is rolled out).
// A clinic sees a module only when both say yes.
import {PLAN_NAMES} from "./plans.js";

// `plans`: plans that include the module. `addon`: monthly price in rupees when bought separately.
export const MODULES = [
  {id: "core", name: "Clients, patients, appointments", plans: PLAN_NAMES},
  {id: "clinical", name: "Visits, prescriptions, vaccinations", plans: PLAN_NAMES},
  {id: "billing", name: "Client billing and GST invoices", plans: PLAN_NAMES},
  {id: "messaging", name: "SMS and WhatsApp reminders", plans: PLAN_NAMES, note: "Volume is limited by plan"},
  {id: "inventory", name: "Inventory and pharmacy", plans: ["Growth", "Scale"], addon: 1500},
  {id: "multiclinic", name: "More than one clinic", plans: ["Growth", "Scale"], addon: 2500, unit: "per extra clinic"},
  {id: "reports", name: "Advanced reports and exports", plans: ["Scale"], addon: 1200},
  {id: "ai", name: "AI form drafts", plans: ["Scale"], addon: 2000, flag: "ai_form_drafts"},
];

export const moduleById = id => MODULES.find(m => m.id === id);
export const addonsTotal = (addons = []) => addons.reduce((a, id) => a + (moduleById(id).addon || 0), 0);

// Where each module's access comes from for one org: its plan, a paid add-on, a free grant, or nowhere.
export const entitlements = (plan, addons = [], grants = []) =>
  MODULES.map(m => {
    if (m.plans.includes(plan)) return {...m, on: true, source: "plan"};
    if (addons.includes(m.id)) return {...m, on: true, source: "addon"};
    const grant = grants.find(g => g.id === m.id);
    if (grant) return {...m, on: true, source: "grant", grant};
    return {...m, on: false, source: "none"};
  });
