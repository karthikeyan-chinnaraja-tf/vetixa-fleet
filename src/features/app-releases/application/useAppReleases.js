// useAppReleases.js — the page's use case: the release feed and where its load stands.
import {useRemote} from "../../../shared/application/useRemote.js";
import {appReleasesRepository} from "../infrastructure/app-releases.repository.js";

export function useAppReleases() {
  return useRemote(() => appReleasesRepository.load(), []);
}

// Loads on its own, so the feed still shows when the device counts cannot be read, and the other way round.
export function useDeviceVersions() {
  return useRemote(() => appReleasesRepository.deviceVersions(), []);
}
