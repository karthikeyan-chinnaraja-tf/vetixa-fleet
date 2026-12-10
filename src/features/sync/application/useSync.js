// useSync.js — the page's use case: everything the screen needs, in one call.
import {syncRepository} from "../infrastructure/sync.repository.js";

export function useSync() {
  return syncRepository.load();
}
