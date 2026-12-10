// useIncidents.js — the page's use case.
import {incidentsRepository} from "../infrastructure/incidents.repository.js";
import {alertFilters} from "../domain/incidents.rules.js";

export function useIncidents() {
  const data = incidentsRepository.load();
  return {...data, alertSets: alertFilters(data.ALERTS)};
}
