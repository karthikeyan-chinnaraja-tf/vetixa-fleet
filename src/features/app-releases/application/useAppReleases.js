// useAppReleases.js — the page's use case: the release feed and where its load stands.
import {useRemote} from "../../../shared/application/useRemote.js";
import {appReleasesRepository} from "../infrastructure/app-releases.repository.js";

export function useAppReleases() {
  return useRemote(() => appReleasesRepository.load(), []);
}
