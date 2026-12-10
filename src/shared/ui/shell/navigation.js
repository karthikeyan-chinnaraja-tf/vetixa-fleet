// Module rail. `id` is what each page passes as <FleetShell active="…">.
// Labels are short so they fit the narrow rail; each page's title carries the full name.
// A section's `short` name and `icon` label it on the menu's strip; `about` sits under its title in the panel.
const item = (id, label, icon, href, extra) => ({id, label, icon, href, on: true, ...extra});

export const MODULES = [
  {section: "Fleet", about: "Organizations and getting them live", short: "Fleet", icon: "grid", items: [
    item("overview", "Fleet overview", "grid", "#overview"),
    item("orgs", "Organizations", "org", "#organizations", {count: 42}),
    item("orgdetail", "Org detail", "building", "#org-harborview", {sub: true}),
    item("provision", "Provisioning", "wand", "#provisioning", {count: 2, accent: "terra"}),
    item("dataimport", "Data import", "upload", "#data-import", {count: 1, accent: "terra"}),
  ]},
  {section: "Monitoring", about: "What is happening right now", short: "Monitor", icon: "pulse", items: [
    item("health", "Health & SLOs", "pulse", "#health"),
    item("sync", "Sync & queues", "refresh", "#sync", {count: 14, accent: "terra"}),
    item("jobs", "Scheduled jobs", "clock", "#jobs", {count: 3, accent: "terra"}),
    item("incidents", "Incidents", "siren", "#incidents", {count: 3, accent: "red"}),
    item("security", "Security events", "shield", "#security-events", {count: 3, accent: "red"}),
  ]},
  {section: "Maintenance", about: "Changes you roll out", short: "Maintain", icon: "rocket", items: [
    item("releases", "Migrations", "rocket", "#releases", {count: 1, accent: "red"}),
    item("appreleases", "App releases", "monitor", "#app-releases"),
    item("backups", "Backups & restore", "database", "#backups"),
    item("refdata", "Reference data", "layers", "#reference-data"),
    item("flags", "Feature flags", "flag", "#flags"),
  ]},
  {section: "Clinics", about: "What clinics see and send", short: "Clinics", icon: "chat", items: [
    item("announcements", "Announcements", "bell", "#announcements"),
    item("messages", "Messages", "chat", "#messages", {count: 3, accent: "red"}),
    item("support", "Support", "mail", "#support-inbox", {tag: "sample"}),
    item("adoption", "Adoption", "gauge", "#adoption", {tag: "sample"}),
  ]},
  {section: "Commercial", about: "Plans, usage and money", short: "Commerce", icon: "coin", items: [
    item("subscriptions", "Subscriptions", "calendar", "#subscriptions", {count: 4, accent: "terra"}),
    item("plans", "Plans & modules", "box", "#plans"),
    item("usage", "Usage & quotas", "sliders", "#usage"),
    item("billing", "Billing", "coin", "#billing", {count: 3, accent: "red"}),
    item("cost", "Cost per org", "tag", "#aws-cost"),
  ]},
  {section: "Governance", about: "Who did what, and the rules", short: "Govern", icon: "shieldCheck", items: [
    item("audit", "Audit & access", "shieldCheck", "#audit", {count: 1}),
    item("datarequests", "Data requests", "clipboard", "#data-requests", {count: 3}),
    item("configuration", "Configuration", "sliders", "#configuration"),
    item("settings", "Console settings", "gear", "#console-settings"),
  ]},
];

// The section a page belongs to.
export const sectionOf = activeId => MODULES.find(g => g.items.some(it => it.id === activeId)) || MODULES[0];

// What a section signals on the strip: how many of its pages need attention, and how urgently.
// Red means something is wrong; terracotta means work is waiting.
export function sectionAlert(group) {
  const flagged = group.items.filter(it => it.accent);
  if (!flagged.length) return null;
  return {tone: flagged.some(it => it.accent === "red") ? "red" : "terra", n: flagged.length, pages: flagged.map(it => it.label)};
}

// Red pages outside one section, so a problem elsewhere is never more than one click away.
export const urgentElsewhere = group =>
  MODULES.filter(g => g !== group).flatMap(g => g.items.filter(it => it.accent === "red"));
