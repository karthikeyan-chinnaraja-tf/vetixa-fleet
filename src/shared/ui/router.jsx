// Tiny hash router. Swap for react-router when this becomes a real app; pages only use
// plain <a href="#name"> links and navigate(name), so nothing else changes.
import React from "react";

const START = "overview";
const listeners = new Set();

function read() {
  try {
    return (window.location.hash || "").replace(/^#/, "") || START;
  } catch (e) {
    return START;
  }
}

export function navigate(name) {
  try { window.location.hash = name; } catch (e) { /* sandboxed: fall through to listeners */ }
  listeners.forEach(fn => fn(name));
}

export function useRoute(initial) {
  const [route, setRoute] = React.useState(initial || read);
  React.useEffect(() => {
    const onHash = () => setRoute(read());
    const onNav = name => setRoute(name);
    const onClick = e => {
      const a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a) return;
      const name = a.getAttribute("href").slice(1);
      if (!name) return;
      e.preventDefault();
      navigate(name);
    };
    listeners.add(onNav);
    window.addEventListener("hashchange", onHash);
    document.addEventListener("click", onClick);
    return () => {
      listeners.delete(onNav);
      window.removeEventListener("hashchange", onHash);
      document.removeEventListener("click", onClick);
    };
  }, []);
  React.useEffect(() => {
    try { window.scrollTo(0, 0); } catch (e) { /* not available */ }
  }, [route]);
  return route;
}
