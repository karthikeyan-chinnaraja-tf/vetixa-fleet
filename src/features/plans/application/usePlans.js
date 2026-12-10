// usePlans.js — the page's use case.
import {plansRepository} from "../infrastructure/plans.repository.js";

export function usePlans() {
  return plansRepository.load();
}
