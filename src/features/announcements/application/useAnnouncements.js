// useAnnouncements.js — the page's use case.
import {announcementsRepository} from "../infrastructure/announcements.repository.js";
import {announcementFilters} from "../domain/announcements.rules.js";

export function useAnnouncements() {
  const {ANNOUNCEMENTS, AN_KPIS} = announcementsRepository.load();
  return {sets: announcementFilters(ANNOUNCEMENTS), kpis: AN_KPIS};
}
