// announcements.repository.js — notices shown in the clinic app: the list, and writing, publishing and withdrawing one.
// The admin API in api mode; announcements.sample.js in sample mode.
import {adminApi, isSampleMode} from "../../../shared/infrastructure/adminApi.js";
import {loadOrganizationChoices} from "../../../shared/infrastructure/organizationsDirectory.js";
import {sampleAnnouncements} from "./announcements.sample.js";

const FIELDS = "id kind title body organizationIds ring roles startsAt endsAt status createdByEmail publishedByEmail publishedAt createdAt";
export const ANNOUNCEMENTS_QUERY = `query FleetAnnouncements { announcements { ${FIELDS} } }`;
export const CREATE_ANNOUNCEMENT = `mutation FleetCreateAnnouncement($input: FleetAnnouncementInput!) { createAnnouncement(input: $input) { ${FIELDS} } }`;
export const UPDATE_ANNOUNCEMENT = `mutation FleetUpdateAnnouncement($id: ID!, $input: FleetAnnouncementInput!) { updateAnnouncement(id: $id, input: $input) { ${FIELDS} } }`;
export const PUBLISH_ANNOUNCEMENT = `mutation FleetPublishAnnouncement($id: ID!) { publishAnnouncement(id: $id) { ${FIELDS} } }`;
export const WITHDRAW_ANNOUNCEMENT = `mutation FleetWithdrawAnnouncement($id: ID!) { withdrawAnnouncement(id: $id) { ${FIELDS} } }`;

export const mapAnnouncement = a => ({
  id: a.id, kind: a.kind, title: a.title, body: a.body, organizationIds: [...a.organizationIds], ring: typeof a.ring === "number" ? a.ring : null, roles: [...a.roles],
  startsAt: a.startsAt || null, endsAt: a.endsAt || null, status: a.status, createdBy: a.createdByEmail, publishedBy: a.publishedByEmail || "", publishedAt: a.publishedAt || null, createdAt: a.createdAt,
});

export const announcementsRepository = {
  load: async () => (isSampleMode() ? sampleAnnouncements() : {source: "api", announcements: (await adminApi.query(ANNOUNCEMENTS_QUERY)).announcements.map(mapAnnouncement)}),
  organizations: () => loadOrganizationChoices(),
  create: async input => mapAnnouncement((await adminApi.query(CREATE_ANNOUNCEMENT, {input})).createAnnouncement),
  update: async (id, input) => mapAnnouncement((await adminApi.query(UPDATE_ANNOUNCEMENT, {id, input})).updateAnnouncement),
  publish: async id => mapAnnouncement((await adminApi.query(PUBLISH_ANNOUNCEMENT, {id})).publishAnnouncement),
  withdraw: async id => mapAnnouncement((await adminApi.query(WITHDRAW_ANNOUNCEMENT, {id})).withdrawAnnouncement),
};
