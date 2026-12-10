// useOrganizations.js — the page's use case: everything the screen needs, in one call.
import {organizationsRepository} from "../infrastructure/organizations.repository.js";

export function useOrganizations() {
  return organizationsRepository.load();
}
