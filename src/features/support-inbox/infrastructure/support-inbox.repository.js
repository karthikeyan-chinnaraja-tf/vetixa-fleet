// support-inbox.repository.js — mock adapter for a sample page. A helpdesk product could be the real source.
import {withOrg} from "../../../shared/infrastructure/orgLookup.js";

const TICKETS = [
  {id: "T-1182", code: "HP", subject: "Visits saved yesterday are missing on the other PC", who: "Priya · Harborview Central", priority: "high", state: "open", age: "38 min"},
  {id: "T-1181", code: "MV", subject: "Vaccination certificate prints without our logo", who: "Asha · Maple Central", priority: "normal", state: "open", age: "2 hr"},
  {id: "T-1179", code: "CP", subject: "Storage full warning, what do we do?", who: "Dr. Fernandes", priority: "normal", state: "open", age: "5 hr"},
  {id: "T-1176", code: "IA", subject: "Front desk PC keeps asking to sign in", who: "Reception · Ironwood North", priority: "normal", state: "replied", age: "1 day"},
  {id: "T-1170", code: "SA", subject: "Can we add a breed that is not in the list?", who: "Dr. Varma", priority: "low", state: "replied", age: "2 days"},
].map(withOrg);

const CONTEXT = [
  ["Device", "dev_7f3a · Reception PC"], ["App version", "5.2.1"], ["Last sync", "3h 12m ago"],
  ["Unsynced changes", "812"], ["Last error", "ROW_VERSION_STALE"], ["Open incident", "INC-2041"],
];

const SI_KPIS = [
  {label: "Waiting on us", value: "3", sub: "oldest 5 hours", tone: "warn"},
  {label: "Waiting on clinic", value: "2", sub: "oldest 2 days", tone: "idle"},
  {label: "First reply", value: "38", unit: "min", sub: "median · 30 days", tone: "ok"},
  {label: "Linked to an incident", value: "1", sub: "T-1182 · INC-2041", tone: "info"},
];

export const supportInboxRepository = {
  load: () => ({TICKETS, CONTEXT, SI_KPIS}),
};
