// useReferenceData.js — the page's use case.
import {referenceDataRepository} from "../infrastructure/reference-data.repository.js";

export function useReferenceData() {
  return referenceDataRepository.load();
}
