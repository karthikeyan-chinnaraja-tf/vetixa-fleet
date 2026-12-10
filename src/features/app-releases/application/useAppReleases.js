// useAppReleases.js — the page's use case.
import {appReleasesRepository} from "../infrastructure/app-releases.repository.js";

export function useAppReleases() {
  return appReleasesRepository.load();
}
