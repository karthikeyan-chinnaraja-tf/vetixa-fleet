// adoption.rules.js — when an org counts as going quiet. No React, no data access.
export const FEATURES = ["Appointments", "Visits", "Prescriptions", "Vaccinations", "Billing", "Inventory", "Reminders", "AI drafts"];

export const activeShare = org => Math.round((org.wau / org.seats) * 100);

export const adoptionState = org => {
  const share = activeShare(org);
  if (org.trend <= -30 || share < 35) return {tone: "crit", label: "At risk"};
  if (org.trend <= -10 || share < 60) return {tone: "warn", label: "Going quiet"};
  return {tone: "ok", label: "Healthy"};
};
