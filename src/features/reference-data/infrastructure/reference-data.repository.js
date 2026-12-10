// reference-data.repository.js — mock adapter. Real rows live in the shared ref schema.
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

const REF_KPIS = [
  {label: "Datasets", value: "6", sub: "4 shared · 2 templates", tone: "idle"},
  {label: "Rows", value: "1,776", sub: "across all datasets", tone: "idle"},
  {label: "Draft changes", value: "7", sub: "in 3 datasets · not published", tone: "warn"},
  {label: "Suggestions", value: "4", sub: "from clinics · waiting for review", tone: "info"},
  {label: "Last publish", value: "v14", sub: "Breeds · 3 days ago", tone: "idle"},
];

export const referenceDataRepository = {
  load: () => ({DATASETS, DRAFT, SUGGESTIONS, REF_KPIS}),
};
