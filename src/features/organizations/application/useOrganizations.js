// useOrganizations.js — the page's use case: the organizations list and where its load stands.
import {useRemote} from "../../../shared/application/useRemote.js";
import {organizationsRepository} from "../infrastructure/organizations.repository.js";

export function useOrganizations() {
  return useRemote(() => organizationsRepository.load(), []);
}
