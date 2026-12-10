// menu.js — whether the viewer has collapsed the side menu to its section strip.
// Like the theme, this is a per-viewer convenience: storage may be missing, so a copy is kept in memory.
import React from "react";

const KEY = "fleet.menu.collapsed";
let collapsed = false;
const listeners = new Set();

function read() {
  try { const v = localStorage.getItem(KEY); if (v != null) collapsed = v === "1"; } catch (e) { /* keep the in-memory copy */ }
  return collapsed;
}
function setCollapsed(value) {
  collapsed = !!value;
  try { localStorage.setItem(KEY, collapsed ? "1" : "0"); } catch (e) { /* keep the in-memory copy */ }
  listeners.forEach(fn => fn(collapsed));
}

// Widths of the two parts of the menu, so the shell and the menu agree.
const MENU_STRIP = 62;
const MENU_PANEL = 164;

function useMenu() {
  const [value, set] = React.useState(read);
  React.useEffect(() => {
    listeners.add(set);
    return () => { listeners.delete(set); };
  }, []);
  return {
    collapsed: value,
    width: value ? MENU_STRIP : MENU_STRIP + MENU_PANEL,
    setCollapsed,
    toggle: () => setCollapsed(!collapsed),
  };
}

export {useMenu, MENU_STRIP, MENU_PANEL};
