// subscriptions.sample.js — sample data for sample mode only: the earlier plan design, with plans, cycles and add-ons
// the admin API does not have.
import {SUBSCRIPTIONS} from "../../../shared/infrastructure/mockSubscriptions.js";
import {orgByCode} from "../../../shared/infrastructure/orgLookup.js";

const CHANGES = [
  {org: "Sunrise Animal Clinics", what: "Added AI form drafts", when: "3 days ago", by: "owner, in the clinic app"},
  {org: "Cedar & Paw", what: "Upgrade to Growth booked for 01 Jan", when: "5 days ago", by: "s.iyer"},
  {org: "Ridgeline Animal Hospital", what: "Annual cycle from 02 Jan", when: "1 week ago", by: "a.menon"},
  {org: "Peakside Veterinary", what: "Suspended after a call to the owner", when: "11 days ago", by: "k.thomas"},
];

export const sampleSubscriptions = () => ({
  source: "sample",
  subs: Object.entries(SUBSCRIPTIONS).map(([code, s]) => ({code, org: orgByCode(code), ...s})),
  CHANGES,
});
