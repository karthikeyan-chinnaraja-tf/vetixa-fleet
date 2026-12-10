// Composition root: mounts the app. Nothing else lives here.
import {createRoot} from "react-dom/client";
import {App} from "./App.jsx";

createRoot(document.getElementById("root")).render(<App/>);
