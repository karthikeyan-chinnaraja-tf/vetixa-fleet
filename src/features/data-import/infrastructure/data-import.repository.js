// data-import.repository.js — mock adapter. Files sit in S3 for 30 days; rows go in through the same services the app uses.
import {withOrg} from "../../../shared/infrastructure/orgLookup.js";

const IMPORTS = [
  {id: "imp-0088", code: "FH", dataset: "Clients", file: "fernhill-clients.csv", rows: 2140, bad: 56, state: "review", by: "s.iyer", when: "20 min ago"},
  {id: "imp-0087", code: "FH", dataset: "Price list", file: "fernhill-services.csv", rows: 186, bad: 0, state: "importing", by: "s.iyer", when: "25 min ago"},
  {id: "imp-0086", code: "AW", dataset: "Patients", file: "alderway-pets.xlsx", rows: 3320, bad: 0, state: "done", by: "k.thomas", when: "yesterday"},
  {id: "imp-0085", code: "AW", dataset: "Clients", file: "alderway-owners.xlsx", rows: 2410, bad: 18, state: "done", by: "k.thomas", when: "yesterday"},
  {id: "imp-0081", code: "CC", dataset: "Medicines", file: "coral-formulary.csv", rows: 640, bad: 0, state: "rolledback", by: "a.menon", when: "6 days ago"},
  {id: "imp-0079", code: "WV", dataset: "Vaccinations", file: "willowbrook-vacc.csv", rows: 9800, bad: 410, state: "failed", by: "s.iyer", when: "9 days ago"},
].map(withOrg);

const DETAIL = {
  id: "imp-0088",
  steps: [
    {label: "File uploaded", meta: "2,140 rows · 14 columns · UTF-8", state: "done"},
    {label: "Columns mapped", meta: "11 mapped · 3 ignored", state: "done"},
    {label: "Dry run", meta: "2,084 rows are valid · 56 are not", state: "done"},
    {label: "Review the rejected rows", meta: "Fix and re-upload, or import the valid rows only", state: "now"},
    {label: "Import", meta: "Writes through the client service, so every row is audited and syncs to devices", state: "todo"},
  ],
  mapping: [
    {col: "Owner Name", field: "clients.full_name", sample: "Meenakshi R."},
    {col: "Mobile", field: "clients.phone", sample: "98450 •••••"},
    {col: "Alt Mobile", field: "clients.alt_phone", sample: "—"},
    {col: "Area / Pincode", field: "addresses.pincode", sample: "624001"},
    {col: "Old ID", field: "clinic_clients.local_client_no", sample: "FH/1182"},
    {col: "Remarks", field: "ignored", sample: "regular"},
  ],
  errors: [
    {reason: "Phone number missing", n: 41},
    {reason: "Same phone as another row in the file", n: 12},
    {reason: "Pincode not found", n: 3},
  ],
};

const DI_KPIS = [
  {label: "Awaiting review", value: "1", sub: "Fernhill · clients", tone: "warn"},
  {label: "Importing", value: "1", sub: "Fernhill · price list", tone: "info"},
  {label: "Rows in files 30d", value: "18,496", sub: "across 6 imports", tone: "idle"},
  {label: "Rows rejected 30d", value: "484", sub: "2.6% of rows", tone: "idle"},
];

export const dataImportRepository = {
  load: () => ({IMPORTS, DETAIL, DI_KPIS}),
};
