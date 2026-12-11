// jobs.sample.js — sample data for sample mode only: the job list of the design, with next runs, pausing and notes.
// The admin API has none of those three, so they exist only here.
const JOBS = [
  {id: "outbox-dispatcher", what: "Publishes outbox_events to EventBridge", every: "every minute", last: "40s ago", took: "2s", next: "in 20s", result: "ok"},
  {id: "reminder-due-scan", what: "Turns due reminders into notification jobs", every: "every 15 min", last: "9 min ago", took: "11s", next: "in 6 min", result: "ok"},
  {id: "device-stale-scan", what: "Flags devices with no heartbeat for 24h", every: "hourly", last: "48 min ago", took: "4s", next: "in 12 min", result: "ok"},
  {id: "usage-rollup", what: "Counts seats, storage and messages per org", every: "hourly", last: "running", took: "2m so far", next: "—", result: "running"},
  {id: "nightly-schema-dump", what: "Dumps every org schema to S3", every: "daily 02:00", last: "today 02:00", took: "21m", next: "tomorrow 02:00", result: "partial", note: "39 of 40 schemas. org_ironwood timed out behind a long report query."},
  {id: "cross-region-backup-copy", what: "Copies the instance backup to ap-south-2", every: "daily 02:30", last: "today 02:41", took: "11m", next: "tomorrow 02:30", result: "ok"},
  {id: "schema-drift-check", what: "Compares each org schema with head", every: "daily 03:10", last: "today 03:10", took: "1m 40s", next: "tomorrow 03:10", result: "ok"},
  {id: "data-quality-sweep", what: "Join-integrity checks in every schema", every: "daily 03:30", last: "today 03:30", took: "6m", next: "tomorrow 03:30", result: "ok"},
  {id: "dunning-reminders", what: "Sends reminders for unpaid invoices", every: "daily 10:00", last: "yesterday 10:00", took: "8s", next: "today 10:00", result: "failed", note: "WhatsApp template payment_reminder_v2 was rejected for Hindi. 2 reminders not sent; email went out."},
  {id: "invoice-run", what: "Creates the month's invoices", every: "monthly, 1st 06:00", last: "01 Dec 06:00", took: "38s", next: "01 Jan 06:00", result: "ok"},
  {id: "tombstone-purge", what: "Removes soft-deleted rows past their hold", every: "weekly, Sun 04:00", last: "30 Nov 04:00", took: "—", next: "overdue", result: "late", note: "Missed on 07 Dec: the rule was disabled during the 5.2.1 rollout and not re-enabled."},
  {id: "trial-expiry-check", what: "Warns owners 7 days before a trial ends", every: "daily 09:00", last: "—", took: "—", next: "—", result: "paused"},
];

const NEXT = [
  {id: "outbox-dispatcher", when: "in 20s"}, {id: "reminder-due-scan", when: "in 6 min"},
  {id: "device-stale-scan", when: "in 12 min"}, {id: "dunning-reminders", when: "today 10:00"},
  {id: "nightly-schema-dump", when: "tomorrow 02:00"},
];

export const sampleJobs = () => ({source: "sample", JOBS, NEXT});
