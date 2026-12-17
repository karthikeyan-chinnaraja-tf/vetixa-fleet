// Module rail. `id` is what each page passes as <FleetShell active="…">.
// Labels are short so they fit the narrow rail; each page's title carries the full name.
// A section's `short` name and `icon` label it on the menu's strip; `about` sits under its title in the panel.
// `wired` pages read the admin API. `deferred` pages are left in the repository and hidden from the menu.
// Counts and accents are sample numbers: they show in sample mode only.
const item = (id, label, icon, href, extra) => ({id, label, icon, href, on: true, ...extra});
const wired = {wired: true};
const deferred = {deferred: true};

export const MODULES = [
  {section: "Fleet", about: "Organizations and getting them live", short: "Fleet", icon: "grid", items: [
    item("overview", "Fleet overview", "grid", "#overview", wired),
    item("orgs", "Organizations", "org", "#organizations", {count: 42, ...wired}),
    item("orgdetail", "Org detail", "building", "#org-harborview", {sub: true, sampleRoute: true, ...wired}),
    item("provision", "Provisioning", "wand", "#provisioning", {count: 2, accent: "terra", ...wired}),
    item("dataimport", "Data import", "upload", "#data-import", {count: 1, accent: "terra", ...deferred}),
  ]},
  {section: "Monitoring", about: "What is happening right now", short: "Monitor", icon: "pulse", items: [
    item("health", "Health & SLOs", "pulse", "#health", deferred),
    item("sync", "Sync & queues", "refresh", "#sync", {count: 14, accent: "terra", ...wired}),
    item("jobs", "Scheduled jobs", "clock", "#jobs", {count: 3, accent: "terra", ...wired}),
    item("incidents", "Incidents", "siren", "#incidents", {count: 3, accent: "red", ...deferred}),
    item("security", "Security events", "shield", "#security-events", {count: 3, accent: "red", ...wired}),
  ]},
  {section: "Maintenance", about: "Changes you roll out", short: "Maintain", icon: "rocket", items: [
    item("releases", "Migrations", "rocket", "#releases", {count: 1, accent: "red", ...wired}),
    item("appreleases", "App releases", "monitor", "#app-releases", wired),
    item("backups", "Backups & restore", "database", "#backups", wired),
    item("refdata", "Reference data", "layers", "#reference-data", wired),
    item("flags", "Feature flags", "flag", "#flags", wired),
  ]},
  {section: "Clinics", about: "What clinics see", short: "Clinics", icon: "chat", items: [
    item("announcements", "Announcements", "bell", "#announcements", wired),
    item("messages", "Messages", "chat", "#messages", {count: 3, accent: "red", ...deferred}),
    item("support", "Support", "mail", "#support-inbox", deferred),
    item("adoption", "Adoption", "gauge", "#adoption", deferred),
  ]},
  {section: "Commercial", about: "Plans, usage and money", short: "Commerce", icon: "coin", items: [
    item("subscriptions", "Subscriptions", "calendar", "#subscriptions", {count: 4, accent: "terra", ...wired}),
    item("plans", "Plans & modules", "box", "#plans"),
    item("usage", "Usage & quotas", "sliders", "#usage", wired),
    item("billing", "Billing", "coin", "#billing", {count: 3, accent: "red", ...wired}),
    item("cost", "Cost per org", "tag", "#aws-cost", deferred),
  ]},
  {section: "Governance", about: "Who did what, and the rules", short: "Govern", icon: "shieldCheck", items: [
    item("audit", "Audit & access", "shieldCheck", "#audit", {count: 1, ...wired}),
    item("approvals", "Approvals", "checkDouble", "#approvals", {count: 1, accent: "terra", ...wired}),
    item("datarequests", "Data requests", "clipboard", "#data-requests", {count: 3, ...wired}),
    item("configuration", "Configuration", "sliders", "#configuration", wired),
    item("settings", "Console settings", "gear", "#console-settings", wired),
  ]},
];

const ALL_ITEMS = MODULES.flatMap(g => g.items);
export const itemById = id => ALL_ITEMS.find(it => it.id === id) || null;

// The menu as the viewer sees it. Deferred pages are left out. In api mode the sample counts go, pages that
// are not wired yet are tagged, and the sample organization's link shows only while an organization is open.
export function menuFor(mode, activeId) {
  const sample = mode === "sample";
  return MODULES.map(g => ({
    ...g,
    items: g.items
      .filter(it => !it.deferred && (sample || !it.sampleRoute || it.id === activeId))
      .map(it => (sample ? it : {...it, count: undefined, accent: undefined, tag: it.wired ? undefined : "Sample data", href: it.sampleRoute ? null : it.href})),
  }));
}

// The section a page belongs to. A deferred page still belongs to its section.
export const sectionOf = (groups, activeId) => {
  const home = MODULES.find(g => g.items.some(it => it.id === activeId)) || MODULES[0];
  return groups.find(g => g.section === home.section) || groups[0];
};

// What a section signals on the strip: how many of its pages need attention, and how urgently.
// Red means something is wrong; terracotta means work is waiting.
export function sectionAlert(group) {
  const flagged = group.items.filter(it => it.accent);
  if (!flagged.length) return null;
  return {tone: flagged.some(it => it.accent === "red") ? "red" : "terra", n: flagged.length, pages: flagged.map(it => it.label)};
}

// Red pages outside one section, so a problem elsewhere is never more than one click away.
export const urgentElsewhere = (groups, group) =>
  groups.filter(g => g !== group).flatMap(g => g.items.filter(it => it.accent === "red"));
