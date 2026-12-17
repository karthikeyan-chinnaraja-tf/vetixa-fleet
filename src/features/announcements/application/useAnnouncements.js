// useAnnouncements.js — the page's use cases: the announcements, the organizations an audience can name, and
// writing, publishing and withdrawing one.
import {useRemote} from "../../../shared/application/useRemote.js";
import {useAction} from "../../../shared/application/useAction.js";
import {usePermissions} from "../../../shared/application/permissions.js";
import {announcementsRepository} from "../infrastructure/announcements.repository.js";
import {announcementFilters, replaceAnnouncement} from "../domain/announcements.rules.js";

export const useAnnouncements = () => useRemote(() => announcementsRepository.load(), []);
export const useAudienceOrganizations = () => useRemote(() => announcementsRepository.organizations(), []);
export const useAnnouncementPermissions = usePermissions;

const shown = remote => a => remote.update(page => ({...page, announcements: replaceAnnouncement(page.announcements, a)}));
export const useCreateAnnouncement = remote => useAction(input => announcementsRepository.create(input), shown(remote));
export const useUpdateAnnouncement = remote => useAction((id, input) => announcementsRepository.update(id, input), shown(remote));
export const usePublishAnnouncement = remote => useAction(id => announcementsRepository.publish(id), shown(remote));
export const useWithdrawAnnouncement = remote => useAction(id => announcementsRepository.withdraw(id), shown(remote));

// Sample mode only: the design's list and headline numbers.
export const sampleAnnouncementsView = ({ANNOUNCEMENTS, AN_KPIS}) => ({sets: announcementFilters(ANNOUNCEMENTS), kpis: AN_KPIS});
