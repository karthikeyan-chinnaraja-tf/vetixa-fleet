// useSettings.js — the page's use case.
import {settingsRepository} from "../infrastructure/settings.repository.js";

export function useSettings() {
  return settingsRepository.load();
}
