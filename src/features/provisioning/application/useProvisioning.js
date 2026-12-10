// useProvisioning.js — the page's use case: everything the screen needs, in one call.
import {provisioningRepository} from "../infrastructure/provisioning.repository.js";

export function useProvisioning() {
  return provisioningRepository.load();
}
