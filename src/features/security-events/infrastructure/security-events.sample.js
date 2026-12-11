// security-events.sample.js — sample data for sample mode only. The sign-in numbers, lockouts, locations and
// thresholds exist only here: the admin API has what the clinic API refused or flagged, not what the sign-in service saw.
import {withOrg} from "../../../shared/infrastructure/orgLookup.js";

const EVENTS = [
  {id: "se-9041", t: "09:12", code: "RA", user: "t.bhatt@ridgeline…", kind: "new_place", detail: "Signed in from Dubai. Every earlier sign-in was from Coimbatore.", where: "Windows · new device"},
  {id: "se-9040", t: "08:47", code: "IA", user: "frontdesk@ironwood…", kind: "lockout", detail: "10 wrong passwords in 6 minutes. Locked until the password is reset.", where: "Windows · Front desk"},
  {id: "se-9038", t: "08:20", code: "MV", user: "asha@maplevet…", kind: "role_change", detail: "MANAGER to CLINIC_ADMIN, by the owner.", where: "Maple Central", reviewed: true},
  {id: "se-9036", t: "07:55", code: "CP", user: "l.fernandes@cedar…", kind: "role_change", detail: "TECHNICIAN to CLINIC_ADMIN, by a clinic admin, not the owner.", where: "Cedar & Paw"},
  {id: "se-9031", t: "07:10", code: "HP", user: "kiran@harborview…", kind: "new_device", detail: "First sign-in on an Android tablet.", where: "Android 15"},
  {id: "se-9027", t: "06:42", code: "NW", user: "reception@northwind…", kind: "failed_signin", detail: "5 wrong passwords, then a correct one.", where: "Windows · Reception PC"},
  {id: "se-9020", t: "Yesterday", code: "SA", user: "p.varma@sunrise…", kind: "wipe", detail: "5 failed biometric checks. Tokens wiped; signed in again with a password.", where: "iPadOS 18"},
];

const BY_ORG = [
  {code: "IA", n: 64}, {code: "RA", n: 41}, {code: "NW", n: 33}, {code: "HP", n: 28}, {code: "CP", n: 19},
];

const THRESHOLDS = [
  ["5 wrong passwords", "locked for 15 min"], ["10 wrong passwords", "locked until reset"],
  ["New device", "email to the user"], ["New country", "flag for review"], ["Made an admin", "email to the owner"],
];

const SE_KPIS = [
  {label: "Need review", value: "3", sub: "1 lockout · 1 location · 1 role change", tone: "crit", pulse: true},
  {label: "Failed sign-ins 24h", value: "212", sub: "in 9 orgs · usual range", tone: "idle"},
  {label: "Lockouts 24h", value: "4", sub: "3 cleared by a reset", tone: "warn"},
  {label: "New devices 24h", value: "9", sub: "all confirmed by email", tone: "idle"},
];

export const sampleSecurityEvents = () => ({source: "sample", EVENTS: EVENTS.map(withOrg), BY_ORG: BY_ORG.map(withOrg), THRESHOLDS, SE_KPIS});
