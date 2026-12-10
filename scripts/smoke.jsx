// Renders every route to a string. A missing import or a bad reference fails here, not in the browser.
import {renderToString} from "react-dom/server";
import {App, ROUTE_NAMES} from "../src/app/App.jsx";

let failed = 0;
for (const name of ROUTE_NAMES) {
  try {
    const html = renderToString(<App initialRoute={name}/>);
    console.log("ok  ", name.padEnd(26), html.length);
  } catch (e) {
    failed++;
    console.log("FAIL", name.padEnd(26), e && e.message);
  }
}
if (failed) process.exit(1);
