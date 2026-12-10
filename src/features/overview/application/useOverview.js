// useOverview.js — the page's use case: everything the screen needs, in one call.
import {overviewRepository} from "../infrastructure/overview.repository.js";

export function useOverview() {
  return overviewRepository.load();
}
