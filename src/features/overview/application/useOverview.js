// useOverview.js — the page's use case: the fleet's counts and where their load stands.
import {useRemote} from "../../../shared/application/useRemote.js";
import {overviewRepository} from "../infrastructure/overview.repository.js";

export function useOverview() {
  return useRemote(() => overviewRepository.load(), []);
}

export const useOverviewSettings = () => useRemote(() => overviewRepository.settings(), []);
