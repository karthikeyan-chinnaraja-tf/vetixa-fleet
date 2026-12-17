// announcements.sample.js — sample data for sample mode only: the design's notices, with channels and a seen rate
// the admin API does not have.
const ANNOUNCEMENTS = [
  {id: "an-031", title: "Scheduled maintenance · Sat 13 Dec, 01:00 to 02:00", kind: "maintenance", audience: "All orgs", show: "10 Dec to 13 Dec", channels: "Banner · email", state: "live", seen: 61},
  {id: "an-030", title: "What's new in 5.2.1", kind: "whatsnew", audience: "Orgs on 5.2.1", show: "07 Dec to 21 Dec", channels: "On launch", state: "live", seen: 78},
  {id: "an-032", title: "Invoice format changes from January", kind: "billing", audience: "Owners and admins", show: "20 Dec to 05 Jan", channels: "Banner · email", state: "scheduled", seen: 0},
  {id: "an-033", title: "Support hours over Pongal", kind: "notice", audience: "All orgs", show: "not set", channels: "Banner", state: "draft", seen: 0},
  {id: "an-029", title: "Sync delays on 02 Dec are resolved", kind: "notice", audience: "6 affected orgs", show: "02 Dec to 04 Dec", channels: "Banner", state: "ended", seen: 92},
];

const AN_KPIS = [
  {label: "Live now", value: "2", sub: "1 maintenance · 1 what's new", tone: "ok"},
  {label: "Scheduled", value: "1", sub: "starts 20 Dec", tone: "info"},
  {label: "Drafts", value: "1", sub: "no dates set", tone: "idle"},
  {label: "Seen", value: "61", unit: "%", sub: "of users · maintenance notice", tone: "warn"},
];

export const sampleAnnouncements = () => ({source: "sample", ANNOUNCEMENTS, AN_KPIS});
