// Composition root: starts the session (config.json, sign-in) and mounts the app. Nothing else lives here.
import {createRoot} from "react-dom/client";
import {Root} from "./Root.jsx";
import {startSession, enterSampleMode} from "../shared/application/session.js";

// A page opened from disk has no config.json to fetch: sample mode, without asking.
if (window.location.protocol === "file:") enterSampleMode();
else startSession({
  fetchImpl: (...args) => window.fetch(...args),
  location: window.location,
  history: window.history,
  cryptoImpl: window.crypto,
});
createRoot(document.getElementById("root")).render(<Root/>);
