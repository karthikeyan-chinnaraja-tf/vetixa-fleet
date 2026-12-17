// approvals.sample.js — sample data for sample mode only: three requests, in the shape the admin API returns.
const sampleList = [
  {id: "s-1", action: "DELETE_ORGANIZATION", status: "PENDING", organizationId: "harborview", organization: "Harborview Pet Care", backupId: null,
    reason: "The owner closed the practice and asked us to stop the account.", requestedBy: "a.menon@ops", requestedAt: "2026-12-10T07:00:00.000Z",
    decidedBy: "", decidedAt: null, note: "", executedAt: null, expiresAt: "2026-12-11T07:00:00.000Z", canDecide: false},
  {id: "s-2", action: "RESTORE_ORGANIZATION", status: "APPROVED", organizationId: "maplevet", organization: "Maple Veterinary", backupId: "dump-0412",
    reason: "A bulk import overwrote 300 patient records.", requestedBy: "r.kulkarni@ops", requestedAt: "2026-12-09T10:00:00.000Z",
    decidedBy: "a.menon@ops", decidedAt: "2026-12-09T11:00:00.000Z", note: "Checked with the owner.", executedAt: null, expiresAt: "2026-12-10T10:00:00.000Z", canDecide: false},
  {id: "s-3", action: "DELETE_ORGANIZATION", status: "REJECTED", organizationId: "sunrise", organization: "Sunrise Animal Clinic", backupId: null,
    reason: "Trial ended without a reply.", requestedBy: "a.menon@ops", requestedAt: "2026-12-02T09:00:00.000Z",
    decidedBy: "r.kulkarni@ops", decidedAt: "2026-12-02T09:30:00.000Z", note: "The owner replied and is staying.", executedAt: null, expiresAt: "2026-12-03T09:00:00.000Z", canDecide: false},
];

export const sampleApprovals = () => ({source: "sample", approvals: sampleList.map(a => ({...a}))});
