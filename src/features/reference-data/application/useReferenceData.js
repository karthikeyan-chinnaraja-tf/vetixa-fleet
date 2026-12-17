// useReferenceData.js — the page's use case: reference data for one organization.
import {useRemote} from "../../../shared/application/useRemote.js";
import {referenceDataRepository} from "../infrastructure/reference-data.repository.js";

export function useReferenceData(organizationId) {
  return useRemote(() => referenceDataRepository.load(organizationId), [organizationId]);
}
