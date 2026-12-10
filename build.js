// build.js — bundles src/app/main.jsx into assets/fleet.js.
//   node build.js            build only
//   node build.js --smoke    also render every route once on the server (sample mode)
//   node build.js --crawl    also mount every route in a DOM and click every button: in sample mode, then in
//                            api mode against SDL-shaped fixtures, with an empty API, a failing API and no API
//   node build.js --single   also write dist/vetixa-fleet.html: the whole app in one file
//   node build.js --dev      rebuild on change and serve this folder on http://localhost:5180 (PORT to change)
import {build, context} from "esbuild";
import {execFileSync} from "node:child_process";
import {readFileSync, writeFileSync, mkdirSync} from "node:fs";

const common = {bundle: true, jsx: "automatic", loader: {".js": "jsx"}, logLevel: "info"};
const prod = {"process.env.NODE_ENV": '"production"'};
const dev = {"process.env.NODE_ENV": '"development"'};

const app = {...common, define: prod, entryPoints: ["src/app/main.jsx"], outfile: "assets/fleet.js", format: "iife", minify: true, target: "es2019"};
await build(app);

if (process.argv.includes("--dev")) {
  const ctx = await context(app);
  await ctx.watch();
  const {port} = await ctx.serve({servedir: ".", port: Number(process.env.PORT) || 5180});
  console.log(`Fleet on http://localhost:${port} · reads config.json · Ctrl C to stop`);
}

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
