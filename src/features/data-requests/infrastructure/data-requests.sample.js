// data-requests.sample.js — sample data for sample mode only: the design's requests, with planned steps and retention
// periods the admin API does not have.
import {withOrg} from "../../../shared/infrastructure/orgLookup.js";

const REQUESTS = [
  {id: "DR-0031", kind: "delete", code: "MV", subject: "Pet owner · client 4f2a…", from: "Clinic admin, for the owner", received: "2 days ago", due: "in 5 days", state: "working"},
  {id: "DR-0032", kind: "export", code: "NW", subject: "Pet owner · client 91bc…", from: "Clinic admin, for the owner", received: "yesterday", due: "in 13 days", state: "verifying"},
  {id: "DR-0030", kind: "offboard", code: "PV", subject: "Whole organization", from: "Owner, by email", received: "6 days ago", due: "in 24 days", state: "waiting"},
  {id: "DR-0029", kind: "correct", code: "SA", subject: "Pet owner · wrong phone on 2 records", from: "Clinic admin", received: "8 days ago", due: "—", state: "done"},
  {id: "DR-0027", kind: "export", code: "LV", subject: "Pet owner · client 0c7e…", from: "Clinic admin, for the owner", received: "3 weeks ago", due: "—", state: "done"},
].map(withOrg);

const DETAIL = {
  id: "DR-0031",
  steps: [
    {label: "Identity confirmed by the clinic", meta: "Vikram at Maple Central checked the owner's ID · 2 days ago", state: "done"},
    {label: "Scope found", meta: "1 client · 2 patients · 14 visits · 9 messages · 3 files", state: "done"},
    {label: "Retention checked", meta: "14 visits and 6 prescriptions must be kept. They will be detached from the owner's contact details.", state: "done"},
    {label: "Contact details and messages deleted", meta: "Soft-deleted now · purged after the 30-day hold", state: "now"},
    {label: "Devices told to drop their copies", meta: "On their next sync", state: "todo"},
    {label: "Confirmation sent to the clinic", meta: "The clinic tells the owner", state: "todo"},
  ],
};

const RETENTION = [
  ["Clinical records", "keep 5 years"], ["Prescriptions", "keep 5 years"], ["Invoices", "keep 8 years"],
  ["Messages", "keep 1 year"], ["Audio for AI drafts", "keep 30 days"],
];

const DR_KPIS = [
  {label: "Open requests", value: "3", sub: "1 delete · 1 export · 1 offboarding", tone: "warn"},
  {label: "Due within 7 days", value: "1", sub: "DR-0031", tone: "warn"},
  {label: "Completed 30d", value: "5", sub: "median 4 days", tone: "ok"},
  {label: "Refused 30d", value: "0", sub: "identity not confirmed", tone: "idle"},
];

export const sampleDataRequests = () => ({source: "sample", REQUESTS, DETAIL, RETENTION, DR_KPIS});
