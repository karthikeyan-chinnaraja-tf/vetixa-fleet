// backups.sample.js — sample data for sample mode only: the design's instance snapshots, nightly dumps and drills.
// None of these exist yet: backups are taken by hand and there is no instance view in the admin API.
import {ORGS} from "../../../shared/infrastructure/mockAdminApi.js";

const DUMP_INFO = {
  NW: {at: "02:03", size: "410 MB", took: "58s", ageHours: 5}, MV: {at: "02:04", size: "640 MB", took: "1m 31s", ageHours: 5},
  HP: {at: "02:14", size: "212 MB", took: "34s", ageHours: 5}, SA: {at: "02:06", size: "280 MB", took: "41s", ageHours: 5},
  CP: {at: "02:07", size: "96 MB", took: "15s", ageHours: 5}, BV: {at: "02:08", size: "330 MB", took: "47s", ageHours: 5},
  RA: {at: "02:21", size: "810 MB", took: "2m 12s", ageHours: 5, retried: true}, WV: {at: "02:10", size: "170 MB", took: "26s", ageHours: 5},
  CC: {at: "02:10", size: "80 MB", took: "12s", ageHours: 5}, IA: {at: "yesterday 02:11", size: "390 MB", took: "—", ageHours: 29},
  LV: {at: "02:12", size: "540 MB", took: "1m 14s", ageHours: 5}, FH: {at: "02:13", size: "4 MB", took: "2s", ageHours: 5},
};

const RESTORES = [
  {what: "Restore drill", target: "org_sunrise into a scratch schema", source: "Nightly dump", when: "12 days ago", took: "6m 20s", result: "Passed", by: "a.menon"},
  {what: "Partial restore", target: "org_maplevet · 3 deleted clients", source: "Nightly dump", when: "5 weeks ago", took: "18m", result: "Done", by: "r.kulkarni"},
  {what: "Point-in-time drill", target: "pg-prod-02 to a temporary instance", source: "PITR", when: "2 months ago", took: "47m", result: "Passed", by: "r.kulkarni"},
];

const LEVELS = [
  {name: "One org's data is damaged", how: "Dump, or point in time through a temporary copy", loss: "24h or 5 min", back: "10 min or 1 hr"},
  {name: "A bad release hits every org", how: "Point-in-time restore of the instance", loss: "5 min", back: "about 1 hr"},
  {name: "Instance or zone failure", how: "Restore from the latest snapshot", loss: "5 min", back: "about 1 hr"},
  {name: "Region failure", how: "Cross-region copy in ap-south-2", loss: "24h", back: "several hours"},
];

const BACKUP_KPIS = [
  {label: "Instance snapshot", value: "02:00", sub: "today · succeeded", tone: "ok"},
  {label: "Point in time", value: "7", unit: "days", sub: "latest restorable 4 min ago", tone: "ok"},
  {label: "Schema dumps", value: "39", sub: "of 40 last night · 1 missed", tone: "warn"},
  {label: "Cross-region copy", value: "02:41", sub: "ap-south-2 · succeeded", tone: "ok"},
  {label: "Last restore drill", value: "12", unit: "days", sub: "ago · passed · due every 30", tone: "ok"},
];

export const sampleBackups = () => ({
  source: "sample",
  dumps: ORGS.map(o => ({code: o.code, name: o.name, color: o.color, schema: o.schema, ...DUMP_INFO[o.code]})),
  RESTORES, LEVELS, BACKUP_KPIS,
});
