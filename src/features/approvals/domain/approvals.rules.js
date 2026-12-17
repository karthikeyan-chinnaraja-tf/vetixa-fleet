// approvals.rules.js — requests that need a second Engineer. No React, no data access.
import {APPROVAL_STATUS} from "../../../shared/domain/tenancy.js";

const CHIP_ORDER = ["PENDING", "APPROVED", "EXECUTED", "REJECTED", "EXPIRED"];

export function approvalChips(list) {
  const n = status => list.filter(a => a.status === status).length;
  return [
    {id: "all", label: "All", n: list.length},
    ...CHIP_ORDER.map(s => ({id: s, label: APPROVAL_STATUS[s].label, n: n(s), accent: s === "PENDING"})),
  ];
}
export const filterApprovals = (list, status) => (status === "all" ? list : list.filter(a => a.status === status));

// A request waiting for this person is marked; one waiting for someone else is not.
export const approvalRowTone = a => (a.canDecide ? "on" : null);

// How long a pending request has before it expires, in words.
export function timeLeft(iso, now = Date.now()) {
  const t = typeof iso === "string" ? Date.parse(iso) : NaN;
  if (Number.isNaN(t)) return "";
  const minutes = Math.floor((t - now) / 60000);
  if (minutes <= 0) return "expired";
  if (minutes < 60) return `${minutes} min left`;
  return `${Math.floor(minutes / 60)} hr left`;
}

// What happens next, from the request's status and action.
export function nextStep(a, myEmail) {
  if (a.status === "PENDING") {
    if (a.canDecide) return "Waiting for you, or another Engineer, to approve or reject it.";
    if (myEmail && a.requestedBy === myEmail) return "Waiting for another Engineer. The person who asked can never decide.";
    return "Waiting for an Engineer who did not ask.";
  }
  if (a.status === "APPROVED" && a.action === "RESTORE_ORGANIZATION") return "Approved. The restore tool can run it now: npm run org:restore in petcare-backend, within 24 hours of the request.";
  if (a.status === "EXECUTED" && a.action === "DELETE_ORGANIZATION") return "Deleted. Its sign-ins no longer work; the schema and its data are kept.";
  if (a.status === "EXECUTED") return "Carried out.";
  if (a.status === "EXPIRED") return "Nobody decided it, or carried it out, within 24 hours.";
  if (a.status === "REJECTED") return "Rejected. Nothing was changed.";
  return "";
}

// What approving does, said on the button and beside it.
export const approveLabel = a => (a.action === "DELETE_ORGANIZATION" ? "Approve and delete now" : "Approve the restore");
export const approveNote = a => (a.action === "DELETE_ORGANIZATION"
  ? `Approving deletes ${a.organization} at once: its sign-ins stop working. The schema and its data are kept.`
  : "Approving does not restore anything by itself. It lets npm run org:restore in petcare-backend run this restore within 24 hours.");

export const replaceApproval = (list, a) => (list.some(x => x.id === a.id) ? list.map(x => (x.id === a.id ? a : x)) : [a, ...list]);

// Organizations that can still be asked about: not already deleted.
export const deletableOrganizations = orgs => orgs.filter(o => o.status !== "DELETED");
