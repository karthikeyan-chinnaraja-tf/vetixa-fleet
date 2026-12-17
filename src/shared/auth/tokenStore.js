// tokenStore.js — where the access token lives between page loads: sessionStorage, so it ends with the tab.
// Storage may be missing or blocked; a copy in memory keeps the current page working.
const TOKENS = "fleet.auth.tokens";
const PENDING = "fleet.auth.pending";
const memory = {};

function read(key) {
  try {
    const raw = sessionStorage.getItem(key);
    if (raw != null) return JSON.parse(raw);
  } catch (e) { /* fall back to memory */ }
  return memory[key] || null;
}
function write(key, value) {
  memory[key] = value;
  try { sessionStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* memory only */ }
}
function remove(key) {
  delete memory[key];
  try { sessionStorage.removeItem(key); } catch (e) { /* memory only */ }
}

export const tokenStore = {
  readTokens: () => read(TOKENS),
  writeTokens: tokens => write(TOKENS, tokens),
  clearTokens: () => remove(TOKENS),
  // The state and verifier of a sign-in that has left for the Hosted UI and not come back yet.
  writePending: pending => write(PENDING, pending),
  takePending: () => { const p = read(PENDING); remove(PENDING); return p; },
};
