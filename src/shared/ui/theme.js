// theme.js — the viewer's colour theme: cream, light or dark.
// The colours themselves are CSS variables in index.html; this only chooses which set is active.
// The choice is a per-viewer convenience. Storage may be missing, so a copy is kept in memory.
import React from "react";

const THEME_IDS = ["cream", "light", "dark"];
const KEY = "fleet.theme";
let current = "cream";
const listeners = new Set();

const valid = (id) => (THEME_IDS.includes(id) ? id : "cream");

function readTheme() {
  try { current = valid(localStorage.getItem(KEY) || current); } catch (e) { /* keep the in-memory copy */ }
  return current;
}

function applyTheme(id) {
  if (typeof document !== "undefined") document.documentElement.setAttribute("data-theme", valid(id));
}

function setTheme(id) {
  current = valid(id);
  try { localStorage.setItem(KEY, current); } catch (e) { /* keep the in-memory copy */ }
  applyTheme(current);
  listeners.forEach(fn => fn(current));
}

// Every component that shows the theme (top bar, My preferences) stays in step through this hook.
function useTheme() {
  const [theme, set] = React.useState(readTheme);
  React.useEffect(() => {
    applyTheme(theme);
    listeners.add(set);
    return () => { listeners.delete(set); };
  }, []);
  return [theme, setTheme];
}

export {THEME_IDS, useTheme, setTheme, readTheme};
