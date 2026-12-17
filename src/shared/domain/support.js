// support.js — a support session's state and time left, as the admin API reports them. No React, no data access.
export function sessionState(s) {
  if (s.active) return {id: "active", label: "Active", tone: "ok"};
  if (s.closedAt) return {id: "closed", label: "Closed", tone: "idle"};
  return {id: "expired", label: "Ended by itself", tone: "idle"};
}

// Minutes left in an active session, in words.
export function minutesLeft(iso, now = Date.now()) {
  const m = Math.ceil((Date.parse(iso) - now) / 60000);
  if (Number.isNaN(m)) return "";
  if (m <= 0) return "ending now";
  return m < 60 ? `${m} min left` : `${Math.floor(m / 60)} hr ${m % 60} min left`;
}
