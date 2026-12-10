// reference-data.sample.js — sample data for sample mode only. Versions and drafts exist only here: the API has neither yet.
import {ORGS} from "../../../shared/infrastructure/mockAdminApi.js";

const DATASETS = [
  {id: "breeds", name: "Breeds", kind: "shared", rows: 412, version: 14, changed: "3 days ago", draft: 4},
  {id: "species", name: "Species", kind: "shared", rows: 11, version: 3, changed: "5 months ago", draft: 0},
  {id: "diagnoses", name: "Diagnosis codes", kind: "shared", rows: 1180, version: 6, changed: "1 month ago", draft: 0},
  {id: "vaccines", name: "Vaccines & schedules", kind: "shared", rows: 64, version: 9, changed: "2 weeks ago", draft: 2},
  {id: "problems", name: "Common problems", kind: "template", rows: 86, version: 4, changed: "2 months ago", draft: 0},
  {id: "templates", name: "Message templates", kind: "template", rows: 23, version: 11, changed: "6 days ago", draft: 1},
];

const DRAFT = [
  {op: "add", label: "Chippiparai", detail: "Dog · sighthound", by: "s.iyer"},
  {op: "add", label: "Kombai", detail: "Dog", by: "s.iyer"},
  {op: "edit", label: "Indian Pariah Dog", detail: "Aliases added: Indie, Desi", by: "s.iyer"},
  {op: "remove", label: "Labrador (duplicate)", detail: "Merged into Labrador Retriever · 212 patients repointed", by: "a.menon"},
];

const SUGGESTIONS = [
  {text: "Add breed: Rajapalayam", from: "Cedar & Paw", when: "2 days ago"},
  {text: "Add breed: Kanni", from: "Sunrise Animal Clinics", when: "4 days ago"},
  {text: "Add vaccine: canine influenza", from: "Northwind Health", when: "1 week ago"},
  {text: "No diagnosis code for tick fever", from: "Maple Vet Group", when: "1 week ago"},
];

// One page model, the same shape the API mapper produces, plus the sample-only columns (kind, version, draft).
export const sampleReferenceData = () => ({
  source: "sample",
  orgs: ORGS.map(o => ({id: o.code, name: o.name})),
  organizationId: ORGS[0].code,
  datasets: DATASETS.map(d => ({id: d.id, name: d.name, rows: d.rows, clinicAdded: 0, changed: d.changed, kind: d.kind, version: d.version, draft: d.draft})),
  pendingCount: SUGGESTIONS.length,
  suggestions: SUGGESTIONS.map((s, i) => ({id: "ss-" + i, text: s.text, from: s.from, when: s.when})),
  draft: DRAFT,
});
