// useReleases.js — the page's use case: everything the screen needs, in one call.
import {releasesRepository} from "../infrastructure/releases.repository.js";

export function useReleases() {
  return releasesRepository.load();
}
