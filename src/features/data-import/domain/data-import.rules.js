// data-import.rules.js — import states and validation totals. No React, no data access.
export const IMPORT_STATE = {
  review: {label: "Review", tone: "warn"},
  importing: {label: "Importing", tone: "info"},
  done: {label: "Done", tone: "ok"},
  failed: {label: "Failed", tone: "crit"},
  rolledback: {label: "Rolled back", tone: "idle"},
};

export const DATASETS = ["Clients", "Patients", "Price list", "Medicines", "Vaccinations"];
export const errorTotal = errors => errors.reduce((a, e) => a + e.n, 0);
export const canImport = run => run.state === "review";
