// useDataRequests.js — the page's use cases: the requests, the organizations to log one for, logging one and moving
// it to its next status.
import {useRemote} from "../../../shared/application/useRemote.js";
import {useAction} from "../../../shared/application/useAction.js";
import {usePermissions} from "../../../shared/application/permissions.js";
import {dataRequestsRepository} from "../infrastructure/data-requests.repository.js";
import {requestFilters, replaceRequest} from "../domain/data-requests.rules.js";

export const useDataRequests = () => useRemote(() => dataRequestsRepository.load(), []);
export const useRequestOrganizations = () => useRemote(() => dataRequestsRepository.organizations(), []);
export const useRequestPermissions = usePermissions;

const shown = remote => r => remote.update(page => ({...page, requests: replaceRequest(page.requests, r)}));
export const useCreateRequest = remote => useAction(input => dataRequestsRepository.create(input), shown(remote));
export const useMoveRequest = remote => useAction((id, status, note) => dataRequestsRepository.move(id, status, note), shown(remote));

// Sample mode only: the design's requests, one worked example and the retention card.
export function sampleDataRequestsView({REQUESTS, DETAIL, RETENTION, DR_KPIS}) {
  return {sets: requestFilters(REQUESTS), detail: {...DETAIL, request: REQUESTS.find(r => r.id === DETAIL.id)}, retention: RETENTION, kpis: DR_KPIS};
}
