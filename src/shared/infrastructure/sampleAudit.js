// sampleAudit.js — sample rows for sample mode only, shaped exactly like the admin API's audit types.
const at = (day, time) => `2026-12-${day}T${time}+05:30`;

export const SAMPLE_AUDIT_EVENTS = [
  {id: "sae-1", occurredAt: at("10", "09:48:12"), clinicId: "sc-1", clinicName: "Harborview Central", actorName: "Dr. Anita Rao", actorRoles: ["CLINIC_ADMIN", "VET"], action: "UPDATE", entityTable: "visits", changedFieldNames: ["status", "discharge_notes"], apiName: "updateVisit", success: true, requestId: "req_9a41c0"},
  {id: "sae-2", occurredAt: at("10", "09:41:55"), clinicId: "sc-1", clinicName: "Harborview Central", actorName: "Vikram Shetty", actorRoles: ["CLINIC_ADMIN"], action: "CREATE", entityTable: "clinic_invitations", changedFieldNames: [], apiName: "inviteStaff", success: true, requestId: "req_9a3f72"},
  {id: "sae-3", occurredAt: at("10", "09:30:02"), clinicId: "sc-2", clinicName: "Harborview East", actorName: "Dr. Kiran Bhat", actorRoles: ["VET"], action: "UPDATE", entityTable: "prescriptions", changedFieldNames: ["dosage", "duration_days"], apiName: "updatePrescription", success: false, requestId: "req_9a3b18"},
  {id: "sae-4", occurredAt: at("10", "08:57:40"), clinicId: "sc-1", clinicName: "Harborview Central", actorName: "Priya Nair", actorRoles: ["MANAGER"], action: "EXPORT", entityTable: "invoices", changedFieldNames: [], apiName: "exportInvoices", success: true, requestId: "req_9a2e05"},
  {id: "sae-5", occurredAt: at("09", "18:12:09"), clinicId: null, clinicName: null, actorName: "Dr. Anita Rao", actorRoles: ["PLATFORM_ADMIN"], action: "ROLE_GRANTED", entityTable: "clinic_members", changedFieldNames: ["role"], apiName: "updateStaffRole", success: true, requestId: "req_99f1d4"},
  {id: "sae-6", occurredAt: at("09", "11:03:31"), clinicId: "sc-2", clinicName: "Harborview East", actorName: null, actorRoles: [], action: "LOGIN", entityTable: "users", changedFieldNames: [], apiName: null, success: false, requestId: null},
];

export const SAMPLE_DATA_ACCESS = [
  {id: "sda-1", occurredAt: at("10", "09:36:20"), clinicId: "sc-1", clinicName: "Harborview Central", actorName: "Dr. Anita Rao", entityType: "patient", accessType: "VIEW", purpose: "Treatment", success: true, requestId: "req_9a3c44"},
  {id: "sda-2", occurredAt: at("10", "09:12:47"), clinicId: "sc-2", clinicName: "Harborview East", actorName: "Dr. Kiran Bhat", entityType: "visit", accessType: "VIEW", purpose: "Treatment", success: true, requestId: "req_9a31b9"},
  {id: "sda-3", occurredAt: at("09", "17:44:03"), clinicId: "sc-1", clinicName: "Harborview Central", actorName: "Priya Nair", entityType: "client", accessType: "EXPORT", purpose: "Billing follow-up", success: true, requestId: "req_99e870"},
  {id: "sda-4", occurredAt: at("09", "10:20:15"), clinicId: "sc-1", clinicName: "Harborview Central", actorName: "Sahana Pai", entityType: "prescription", accessType: "PRINT", purpose: null, success: false, requestId: "req_99b2aa"},
];
