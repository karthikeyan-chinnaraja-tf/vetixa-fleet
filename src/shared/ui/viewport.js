// viewport.js — which layout the window is wide enough for.
//   wide    1100px and up: the menu is as the viewer left it (open or collapsed)
//   mid     700 to 1099px: the menu is the strip alone; a section's pages open as an overlay
//   narrow  under 700px: the sections move to a bar along the bottom
import React from "react";

const read = () => {
  if (typeof window === "undefined" || !window.matchMedia) return "wide";
  if (window.matchMedia("(max-width: 699px)").matches) return "narrow";
  if (window.matchMedia("(max-width: 1099px)").matches) return "mid";
  return "wide";
};

function useViewport() {
  const [viewport, set] = React.useState(read);
  React.useEffect(() => {
    const onResize = () => set(read());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return viewport;
}

export {useViewport};
