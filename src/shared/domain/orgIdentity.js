// orgIdentity.js — how an organization from the API is named in a route and drawn as a mark.
// Route names must be plain words, so an organization is addressed as #org-<slug>, never by its UUID with hyphens.
const compact = value => String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");

// The organization's code as a route word. Falls back to its id when the code has no usable characters.
export const orgSlug = org => compact(org.code) || compact(org.id);
export const orgRoute = (org, tab) => `org-${orgSlug(org)}${tab && tab !== "overview" ? "-" + tab : ""}`;
export const findOrgBySlug = (orgs, slug) => orgs.find(o => compact(o.code) === slug) || orgs.find(o => compact(o.id) === slug) || null;

export function orgInitials(name) {
  const words = String(name || "").split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w));
  const letters = words.length > 1 ? words[0][0] + words[1][0] : (words[0] || "?").slice(0, 2);
  return letters.toUpperCase();
}

// Avatar colours are data (the one place hex is allowed): mid-tones that carry white text in every theme.
// The API has no colour for an organization yet, so one is picked from its code and stays the same on every screen.
const MARK_COLORS = ["#9a4a2c", "#5a6e57", "#6c6258", "#a85c40", "#4d6a7a", "#7a5a78"];
export function orgColor(key) {
  let h = 0;
  for (const ch of String(key || "")) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return MARK_COLORS[h % MARK_COLORS.length];
}
