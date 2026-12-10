// useDataImport.js — the page's use case.
import {dataImportRepository} from "../infrastructure/data-import.repository.js";
import {errorTotal} from "../domain/data-import.rules.js";

export function useDataImport() {
  const {IMPORTS, DETAIL, DI_KPIS} = dataImportRepository.load();
  return {imports: IMPORTS, detail: {...DETAIL, run: IMPORTS.find(i => i.id === DETAIL.id), rejected: errorTotal(DETAIL.errors)}, kpis: DI_KPIS};
}
