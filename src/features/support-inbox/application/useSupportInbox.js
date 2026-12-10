// useSupportInbox.js — the page's use case.
import {supportInboxRepository} from "../infrastructure/support-inbox.repository.js";

export function useSupportInbox() {
  return supportInboxRepository.load();
}
