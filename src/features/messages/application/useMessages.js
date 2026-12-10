// useMessages.js — templates with their worst-language state.
import {messagesRepository} from "../infrastructure/messages.repository.js";
import {templateState, templateFilters} from "../domain/messages.rules.js";

export function useMessages() {
  const {TEMPLATES, TRAIL, SENDERS, MS_KPIS} = messagesRepository.load();
  const templates = TEMPLATES.map(t => ({...t, state: templateState(t)}));
  return {sets: templateFilters(templates), trail: TRAIL, senders: SENDERS, kpis: MS_KPIS};
}
