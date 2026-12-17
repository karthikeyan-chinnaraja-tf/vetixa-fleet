// useOrganizations.js — the page's use cases: the organizations list, and the changes made to one organization.
import {useRemote} from "../../../shared/application/useRemote.js";
import {useAction} from "../../../shared/application/useAction.js";
import {usePermissions} from "../../../shared/application/permissions.js";
import {organizationsRepository} from "../infrastructure/organizations.repository.js";
import {actionsFor, replaceRow} from "../domain/organizations.rules.js";

export function useOrganizations() {
  return useRemote(() => organizationsRepository.load(), []);
}

// What the signed-in person may do to one organization.
export function useOrganizationActions() {
  const {can} = usePermissions();
  return row => actionsFor(row, can);
}

const PERFORM = {
  setRing: (row, ring) => organizationsRepository.setRing(row.id, ring),
  suspend: (row, reason) => organizationsRepository.suspend(row.id, reason),
  resume: (row, reason) => organizationsRepository.resume(row.id, reason),
  requestDelete: (row, reason) => organizationsRepository.requestDelete(row.id, reason),
};

// One change to one organization. A change that returns the organization replaces its row on screen.
export function useOrganizationChange(kind, remote) {
  return useAction(PERFORM[kind], answer => {
    if (kind !== "requestDelete" && answer && answer.id) remote.update(page => replaceRow(page, answer));
  });
}
