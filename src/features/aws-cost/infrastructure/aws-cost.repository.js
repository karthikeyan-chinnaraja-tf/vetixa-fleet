// aws-cost.repository.js — mock adapter. Real numbers come from the AWS cost and usage report plus provider invoices.
import {ORGS} from "../../../shared/infrastructure/mockAdminApi.js";

// Rupees for the month so far, per org.
const COST = {
  NW: {db: 2100, compute: 1400, storage: 950, messages: 6200}, MV: {db: 3300, compute: 2200, storage: 1500, messages: 15400},
  HP: {db: 900, compute: 700, storage: 450, messages: 1100}, SA: {db: 1500, compute: 1000, storage: 650, messages: 2900},
  CP: {db: 500, compute: 300, storage: 560, messages: 520}, BV: {db: 1400, compute: 900, storage: 800, messages: 2700},
  RA: {db: 4100, compute: 3100, storage: 1900, messages: 12800}, WV: {db: 800, compute: 600, storage: 400, messages: 1300},
  CC: {db: 400, compute: 250, storage: 190, messages: 610}, IA: {db: 1300, compute: 800, storage: 920, messages: 2300},
  LV: {db: 2600, compute: 1700, storage: 1300, messages: 7900},
};

const SERVICES = [
  {name: "Messaging providers", amount: 53730, note: "WhatsApp and SMS · not on the AWS bill"},
  {name: "RDS PostgreSQL", amount: 21400, note: "one instance, Single-AZ"},
  {name: "Lambda + AppSync", amount: 12950, note: "requests and compute"},
  {name: "S3 + CloudFront", amount: 9620, note: "files, backups, app downloads"},
  {name: "RDS Proxy", amount: 3100, note: "priced per vCPU"},
  {name: "CloudWatch", amount: 2700, note: "logs and metrics"},
  {name: "Other", amount: 1900, note: "Cognito, SQS, EventBridge, SNS"},
];

const BUDGET = [["Monthly budget", "₹1,40,000"], ["Spent so far", "₹1,05,400"], ["Forecast", "₹1,31,000"], ["Alert at", "80% · reached"]];

const MOVERS = [
  {what: "WhatsApp fees", change: "+22%", why: "Vaccination-drive reminders at 3 orgs"},
  {what: "S3 storage", change: "+9%", why: "Nightly schema dumps now kept 30 days"},
  {what: "Lambda", change: "−6%", why: "Sync poll interval raised from 30s to 60s"},
];

export const awsCostRepository = {
  load: () => ({
    orgs: ORGS.filter(o => COST[o.code]).map(o => ({code: o.code, name: o.name, color: o.color, plan: o.plan, cost: COST[o.code]})),
    SERVICES, BUDGET, MOVERS,
  }),
};
