// audit.sample.js — sample data for sample mode, shaped like the admin API. Support sessions have no API yet,
// so they are sample data in every mode and the page says so.
import {ORGS, SESSIONS} from "../../../shared/infrastructure/mockAdminApi.js";

const at = (day, time) => `2026-12-${day}T${time}+05:30`;
const act = (id, occurredAt, actorEmail, actorRole, action, target, success, reason = null) =>
  ({id, occurredAt, actorEmail, actorRole, action, target, organizationId: null, reason, success});

export const SAMPLE_ACTIVITY = [
  act("sa-1", at("10", "09:52:14"), "r.kulkarni@ops", "ENGINEER", "migration.rerun", "org_harborview · 0146", false, "Second attempt after repointing 3 visits"),
  act("sa-2", at("10", "09:34:40"), "r.kulkarni@ops", "ENGINEER", "support_session.open", "org_harborview · 30 min · read-only", true, "Investigating rejected sync pushes"),
  act("sa-3", at("10", "08:51:19"), "a.menon@ops", "ENGINEER", "flag.override", "visit_v2_flow = on · org_ridgeline", true, "Pilot agreed with the owner"),
  act("sa-4", at("10", "07:58:33"), "a.menon@ops", "ENGINEER", "support_session.open", "org_maplevet · 30 min · read-only", true, "Owner reported a missing vaccination certificate"),
  act("sa-5", at("09", "17:20:05"), "s.iyer@ops", "OPS", "org.provision", "org_fernhill · Growth", true),
  act("sa-6", at("09", "15:02:48"), "s.iyer@ops", "OPS", "preferences.save", "own console settings", true),
  act("sa-7", at("09", "11:14:27"), "k.thomas@ops", "OPS", "org.suspend", "org_peakside · non-payment", true, "Suspended after a call to the owner"),
];

export const SAMPLE_ORGS = ORGS.map(o => ({id: o.code, code: o.code, name: o.name}));
export const SAMPLE_CLINICS = [{id: "sc-1", name: "Harborview Central"}, {id: "sc-2", name: "Harborview East"}];
export const SAMPLE_SESSIONS = SESSIONS;
