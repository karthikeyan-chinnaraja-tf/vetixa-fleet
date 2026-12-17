// useSync.js — the page's use cases: where it starts, one organization's devices and failures, and the queues.
import {useRemote, usePaged} from "../../../shared/application/useRemote.js";
import {syncRepository} from "../infrastructure/sync.repository.js";

export const useSync = () => useRemote(() => syncRepository.load(), []);
export const useSyncSummary = organizationId => useRemote(() => syncRepository.summary(organizationId), [organizationId]);
export const useSyncClinics = organizationId => useRemote(() => syncRepository.clinics(organizationId), [organizationId]);
export const useDevices = (organizationId, filter) => usePaged(cursor => syncRepository.devices(organizationId, filter, cursor), [organizationId, JSON.stringify(filter)]);
export const useSyncFailures = organizationId => usePaged(cursor => syncRepository.failures(organizationId, cursor), [organizationId]);
export const useQueues = () => useRemote(() => syncRepository.queues(), []);
export const useSyncSettings = () => useRemote(() => syncRepository.settings(), []);
