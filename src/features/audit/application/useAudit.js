// useAudit.js — the page's use case: everything the screen needs, in one call.
import {auditRepository} from "../infrastructure/audit.repository.js";

export function useAudit() {
  return auditRepository.load();
}
