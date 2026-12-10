# Vetixa - Fleet

Design prototype of Fleet, the internal console the Vetixa team uses to set up, maintain and monitor clinic organizations. React 18, bundled with esbuild. Every screen shows sample data; there is no backend yet. Read `README.md` for the layout and routes, and `docs/DECISIONS.md` for what is decided and what is assumed.

## Commands

- `npm install` once.
- `npm run build` writes `assets/fleet.js`. Open `index.html` in a browser to view; routes are `#name` hashes.
- `npm run check` builds, renders every route, then mounts each route and clicks every button. Run it after every change. It does not check how pages look.
- `npm run single` also writes `dist/vetixa-fleet.html`, the whole app in one file.

`assets/fleet.js` is build output that is committed because `index.html` loads it. Never edit it by hand; rebuild.

## Architecture rules

- Each feature is `src/features/<name>/{domain,application,infrastructure,ui}`.
- Dependencies point inward: `ui → application → domain`, and `application → infrastructure`.
- `domain/` is plain functions: no React, no data access.
- `infrastructure/<name>.repository.js` is the only place data comes from. It is mock data today.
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
