// Mounts every route in a DOM and clicks every button once. Catches errors in branches a static render never reaches.
import "./dom-setup.js";
import React from "react";
import {createRoot} from "react-dom/client";
import {App, ROUTE_NAMES} from "../src/app/App.jsx";

const errors = [];
const origError = console.error;
console.error = (...a) => { errors.push(a.map(String).join(" ").slice(0, 300)); };

let failed = 0;
for (const name of ROUTE_NAMES) {
  errors.length = 0;
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  let clicks = 0;
  try {
    React.act(() => { root.render(<App initialRoute={name}/>); });
    for (let i = 0; i < 400; i++) {
      const buttons = host.querySelectorAll("button");
      if (i >= buttons.length) break;
      React.act(() => { buttons[i].dispatchEvent(new window.MouseEvent("click", {bubbles: true})); });
      clicks++;
    }
    const inputs = host.querySelectorAll("input:not([readonly])");
    if (!host.textContent.length) throw new Error("rendered nothing");
    React.act(() => { root.unmount(); });
  } catch (e) {
    errors.push("THROWN " + (e && e.message));
  }
  host.remove();
  if (errors.length) { failed++; origError("FAIL", name, "\n   " + [...new Set(errors)].slice(0, 4).join("\n   ")); }
  else console.log("ok  ", name.padEnd(26), clicks, "clicks");
}
process.exit(failed ? 1 : 0);
