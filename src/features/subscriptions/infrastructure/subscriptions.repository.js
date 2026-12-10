// subscriptions.repository.js — mock adapter. Real rows live in platform.subscriptions, kept in step with the payment provider.
import {SUBSCRIPTIONS} from "../../../shared/infrastructure/mockSubscriptions.js";
import {orgByCode} from "../../../shared/infrastructure/orgLookup.js";

const CHANGES = [
  {org: "Sunrise Animal Clinics", what: "Added AI form drafts", when: "3 days ago", by: "owner, in the clinic app"},
  {org: "Cedar & Paw", what: "Upgrade to Growth booked for 01 Jan", when: "5 days ago", by: "s.iyer"},
  {org: "Ridgeline Animal Hospital", what: "Annual cycle from 02 Jan", when: "1 week ago", by: "a.menon"},
  {org: "Peakside Veterinary", what: "Suspended after a call to the owner", when: "11 days ago", by: "k.thomas"},
];

export const subscriptionsRepository = {
  load: () => ({
    subs: Object.entries(SUBSCRIPTIONS).map(([code, s]) => ({code, org: orgByCode(code), ...s})),
    CHANGES,
  }),
};
