// build.js — bundles src/app/main.jsx into assets/fleet.js.
//   node build.js            build only
//   node build.js --smoke    also render every route once on the server
//   node build.js --crawl    also mount every route in a DOM and click every button
//   node build.js --single   also write dist/vetixa-fleet.html: the whole app in one file
import {build} from "esbuild";
import {execFileSync} from "node:child_process";
import {readFileSync, writeFileSync, mkdirSync} from "node:fs";

const common = {bundle: true, jsx: "automatic", loader: {".js": "jsx"}, logLevel: "info"};
const prod = {"process.env.NODE_ENV": '"production"'};
const dev = {"process.env.NODE_ENV": '"development"'};

await build({...common, define: prod, entryPoints: ["src/app/main.jsx"], outfile: "assets/fleet.js", format: "iife", minify: true, target: "es2019"});

if (process.argv.includes("--smoke")) {
  await build({...common, define: prod, entryPoints: ["scripts/smoke.jsx"], outfile: ".tmp/smoke.cjs", format: "cjs", platform: "node"});
  execFileSync("node", [".tmp/smoke.cjs"], {stdio: "inherit"});
}

if (process.argv.includes("--crawl")) {
  await build({...common, define: dev, entryPoints: ["scripts/crawl.jsx"], outfile: ".tmp/crawl.cjs", format: "cjs", platform: "node", external: ["jsdom"]});
  execFileSync("node", [".tmp/crawl.cjs"], {stdio: "inherit"});
}

if (process.argv.includes("--single")) {
  // One self-contained page: index.html with the bundle inlined. Use it to publish the design as a single-file artifact.
  const js = readFileSync("assets/fleet.js", "utf8").replace(/<\/script/gi, "<\\/script");
  const html = readFileSync("index.html", "utf8").replace('<script src="assets/fleet.js"></script>', () => `<script>${js}</script>`);
  if (!html.includes(js.slice(0, 200))) throw new Error("index.html no longer has the assets/fleet.js script tag");
  mkdirSync("dist", {recursive: true});
  writeFileSync("dist/vetixa-fleet.html", html);
  console.log(`dist/vetixa-fleet.html  ${(html.length / 1024).toFixed(1)}kb`);
}
