# Vetixa - Fleet

Fleet is the internal console the Vetixa team uses to set up, maintain and monitor clinic organizations. React 18, bundled with esbuild. It began as a design prototype; twenty-one screens now read the Fleet admin API in `petcare-backend`, and every other screen still shows sample data and says so. Read `README.md` for the layout, the routes and the two modes, and `docs/DECISIONS.md` for what is decided and what is assumed.

## Commands

- `npm install` once.
- `npm run build` writes `assets/fleet.js`. Open `index.html` in a browser to view; routes are `#name` hashes.
- `npm run check` builds, renders every route, then mounts each route and clicks every button, in sample mode and in api mode against fixtures shaped like the admin API. Run it after every change. It does not check how pages look.
- `npm test` runs the unit tests (`node --test`, no test library). Run it after every change.
- `npm run dev` rebuilds on change and serves the folder on `http://localhost:5180`. With `config.json` present it reads the local admin API on port 4001 (`npm run local:fleet-setup` once, then `npm run local:fleet`, in `petcare-backend`).
- `npm run single` also writes `dist/vetixa-fleet.html`, the whole app in one file.

`assets/fleet.js` is build output that is committed because `index.html` loads it. Never edit it by hand; rebuild.

## Architecture rules

- Each feature is `src/features/<name>/{domain,application,infrastructure,ui}`.
- Dependencies point inward: `ui → application → domain`, and `application → infrastructure`.
- `domain/` is plain functions: no React, no data access.
- `infrastructure/<name>.repository.js` is the only place data comes from. A wired feature's repository calls the admin API through `src/shared/infrastructure/adminApi.js` and keeps its sample data in `<name>.sample.js` beside it; an unwired feature's repository is sample data only.
- Api mode never shows sample data in place of real data. If the API fails, show the error and a retry.
- The admin API's contract is `src/graphql/fleet.schema.gql` in `petcare-backend`. `test/fixtures/fleet.schema.gql` is a copy the tests check every query against: when the backend file changes, copy it again.
- `ui/` reads only from the feature's `use<Name>()` hook.
- A feature never imports another feature. Shared code goes in `src/shared/`.
- Pages import UI pieces from `src/shared/ui/index.js` only.

## Adding a page

1. Create the four folders and files for the feature.
2. Add the page to `ROUTES` in `src/app/App.jsx`.
3. Add a rail entry in `src/shared/ui/shell/navigation.js`; its `id` is what the page passes as `<FleetShell active="…">`.
4. Add the route to the table in `README.md`.

Route names are plain words: no `/`, and not `settings`, `sidebar`, `customize`, `upgrade`, `downloads` or anything starting with `comment-`. The artifact host reserves those.

## Styling rules

- Styles are inline objects. There is no CSS framework.
- No hex colours in components. Use `C.*` from the shared UI (they are CSS variables defined per theme in `index.html`). Org avatar colours in the mock data are the one exception.
- For a colour at reduced strength use `alpha(C.red, "33")`. Never join a colour and a hex alpha as strings.
- Text or icons on a terracotta, sage or red fill use `C.onAccent`.
- Terracotta text uses `C.terraInk`. `C.terra` is for fills, icons and lines; as small text it fails contrast.
- Text must reach 4.5:1 contrast on its background in all three themes. `C.muted` and `C.mutedSoft` are already at that limit: do not lighten them or lower their opacity.
- Three themes: cream, light, dark. Check a new page in all three.
- Three window widths (see README, Window widths). The page must never scroll sideways. Build tables from `Card` and `ColHead` so a wide table scrolls inside its card. Let rows of buttons and headers wrap (`flexWrap`) instead of shrinking their text.
- Fleet is compact: reuse `Card`, `CardHead`, `Rows`, `KpiStrip`, `FilterChips`, `KvRows` and the `btnSm` / `btnXs` buttons from `src/shared/ui/patterns.jsx` before writing new layout.
- `localStorage` may be missing. Wrap every read and write in try/catch, as `src/shared/ui/theme.js` does.

## Writing rules for screen text

- Sentence case. Plain words. No em dashes.
- Keyboard hints read `Ctrl K`, never `⌘`.
- Say when something is sample data or an assumption; do not present invented numbers as policy.

## Product rules that the design depends on

- One Postgres schema per organization, one production database. Organizations never share tables.
- Fleet has its own sign-in and its own admin API. It is not part of the clinic app.
- Fleet does not alert; CloudWatch and SNS do. Fleet shows state.
- Support access is read-only, time-boxed, needs a reason, and is visible to the org owner.
- Fleet shows settings the clinic owner controls and does not write them.
- Modules follow the subscription (plan, add-on, grant). Feature flags are a separate, engineering-owned switch.
- Quotas are soft limits. Clinical work is never blocked.

## Published copy

The design is published as the artifact "Vetixa - Fleet": https://claude.ai/artifact/V2K1KijsqcZCiQAgyodeEJ. This folder is the source of truth; the artifact is a copy and goes stale when the folder changes.

## Implementation tracker

Progress from this prototype to the working product is tracked in the artifact "Vetixa Fleet implementation tracker": https://claude.ai/artifact/Nrbr97JEqBCULSwvVW5t7U (slug `b0fcd4fb-8a66-44cb-b45f-7be68fc40dd3`).

Update it in the same piece of work as any change to the plan, the design or the code, in this repository or in `petcare-backend` / `petcare-frontend` when the change is Fleet work. That covers a work item started, finished or blocked, a screen moved from sample to real data, a decision made, and a phase or screen added, cut or deferred.

- All content is the `TRACKER` object in the page's script. Edit only that: item `status`, screen `data` and `backing`, decision `status` and `answer`, risks, and the `future` list for work agreed as later scope.
- On every edit set `updated` and add a line at the top of `log` saying what changed.
- Read the page first (`read_artifact`) and change it with `edit_version`; do not rewrite the page from memory.
- Report a status as done only when the work is merged or verified, not when it is started.
