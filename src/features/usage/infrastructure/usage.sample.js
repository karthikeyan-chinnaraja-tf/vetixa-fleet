// usage.sample.js — sample data for sample mode only: usage measured against the earlier plan design, with limits,
// message counts and top-ups the admin API does not have.
import {ORGS} from "../../../shared/infrastructure/mockAdminApi.js";

const MESSAGES = {
  NW: {sms: 12400, wa: 9800}, MV: {sms: 21800, wa: 31200}, HP: {sms: 2840, wa: 1180}, SA: {sms: 4100, wa: 5200},
  CP: {sms: 900, wa: 640}, BV: {sms: 3600, wa: 4900}, RA: {sms: 28900, wa: 22400}, WV: {sms: 2200, wa: 1900},
  CC: {sms: 700, wa: 1100}, IA: {sms: 5100, wa: 3300}, LV: {sms: 14200, wa: 12700},
};

const TOPUPS = [
  {org: "Harborview Pet Care", what: "+1,000 SMS", by: "s.iyer", until: "31 Dec"},
  {org: "Cedar & Paw", what: "+10 GB storage", by: "s.iyer", until: "15 Jan"},
  {org: "Maple Vet Group", what: "WhatsApp limit lifted", by: "a.menon", until: "plan review on 20 Dec"},
];

export const sampleUsage = () => ({
  source: "sample",
  rows: ORGS.filter(o => o.plan !== "Provisioning").map(o => ({
    code: o.code, name: o.name, color: o.color, plan: o.plan,
    used: {seats: o.seats, storage: o.storage, ...MESSAGES[o.code]},
  })),
  TOPUPS,
});
