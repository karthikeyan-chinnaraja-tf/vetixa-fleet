# Vetixa - Fleet

Design prototype of Fleet, the internal console for setting up, maintaining and monitoring Vetixa organizations. Every screen shows sample data.

## Layout

```
index.html              page shell; loads assets/fleet.js
assets/fleet.js         built bundle (npm run build)
src/
  app/                  composition root: main.jsx mounts, App.jsx maps route names to pages
  shared/
    ui/                 design system (shared with the Clinics app), page patterns, shell, router
    domain/             rules used by more than one feature (plans, quotas)
    infrastructure/     mockAdminApi.js — sample payloads shaped like the admin API
  features/<name>/
    domain/             rules and state maps. Plain functions. No React, no data access.
    application/        use<Name>() — the page's use case. Joins repository data with domain rules.
    infrastructure/     <name>.repository.js — the only place data comes from. Mock today.
    ui/                 the page and its parts. Reads only from the application hook.
```

Dependencies point inward: `ui → application → domain`, and `application → infrastructure`. A feature never imports another feature; shared code goes in `shared/`.

## Features and routes

| Route | Feature |
|---|---|
| `#overview` | overview |
| `#organizations` | organizations |
| `#org-harborview`, `-clinics`, `-sync`, `-subscription`, `-config`, `-flags`, `-usage`, `-audit` | org-detail |
| `#provisioning` | provisioning |
| `#health` | health |
| `#sync` | sync |
| `#incidents` | incidents |
| `#releases` | releases |
| `#backups` | backups |
| `#reference-data` | reference-data |
| `#flags` | flags |
| `#usage` | usage |
| `#billing` | billing |
| `#subscriptions` | subscriptions |
| `#plans` | plans |
| `#audit` | audit |
| `#console-settings` | settings |
| `#configuration` | configuration |
| `#announcements` | announcements |
| `#jobs` | jobs |
| `#app-releases` | app-releases |
| `#data-import` | data-import |
| `#messages` | messages |
| `#aws-cost` | aws-cost |
| `#data-requests` | data-requests |
| `#security-events` | security-events |
| `#support-inbox` | support-inbox (sample page) |
| `#adoption` | adoption (sample page) |

## Themes

Three themes: cream (default), light and dark. Every colour is a CSS variable defined in `index.html` under `[data-theme="…"]`; `shared/ui/designSystem.jsx` exposes them as `C.*` / `PALETTE.*`, and `alpha(color, "33")` gives a colour at reduced strength. `shared/ui/theme.js` stores the choice and sets `data-theme` on `<html>`.

Rules for new code: no hex colours in components (org avatar colours are data and are the one exception), no `color + "33"` string joins, and text on a terracotta, sage or red fill uses `C.onAccent`. Terracotta text uses `C.terraInk`; `C.terra` is for fills, icons and lines.

Text colours are set to reach 4.5:1 contrast on every surface in each theme. If you change a colour variable, check it against the card, alternate card and page backgrounds, and against the tinted rows.

## Side menu

Two levels: a strip of the six sections, and the selected section's pages in a panel beside it (`shared/ui/shell/Rail.jsx`, data in `shell/navigation.js`).

- Choosing a section on the strip shows its pages without leaving the current page.
- Highlight: a pill behind the section icon marks the section whose pages are showing. It is solid terracotta when that is also the section you are in, and a quiet grey when you are only looking. If you are looking elsewhere, your own section keeps a terracotta icon with a short line under its name. The current page in the panel has a terracotta tint.
- A strip badge counts the pages in that section that need attention: red when something is wrong, terracotta when work is waiting.
- The panel ends with "Needs attention elsewhere": red pages from the other sections.
- The panel collapses to the strip alone (the round button at the foot of the strip, or Ctrl B). While collapsed, choosing a section opens its pages as an overlay.

## Window widths

`shared/ui/viewport.js` gives three layouts:

| Width | Menu | Top bar and strip |
|---|---|---|
| 1100px and up | Strip and panel, or strip alone if collapsed | Everything shown |
| 700 to 1099px | Strip alone; pages open as an overlay | Link to the Clinics app and some environment cells drop out |
| Under 700px | Sections along the bottom; pages open as a sheet | Brand, search, one theme button, avatar |

The page itself never scrolls sideways. Two-column pages stack under 1200px. A table wider than its card scrolls inside the card; under 700px tables keep a 600px minimum so columns stay readable. The rules for this are in `index.html` (`.fl-card`, `.fl-colhead`) and need no work per page, provided tables are built from `Card` and `ColHead`.

## Moving to the real app

1. Create a Vite React project and copy `src/` into it. `main.jsx` is already the entry.
2. Replace `shared/ui/router.jsx` with react-router; pages only use `<a href="#name">` and `navigate(name)`.
3. For each feature, rewrite `infrastructure/<name>.repository.js` to call the admin API and make `load()` async. The hook in `application/` is the only caller, so add loading and error state there.
4. Delete `shared/infrastructure/mockAdminApi.js` when no repository imports it.

## What the backend has to provide

- Tenant catalog in a shared `platform` schema: orgs, schema name and version, database, plan, status, go-live gates.
- User directory in `platform`: Cognito identity to org memberships.
- Device heartbeat mutation and table: app version, last pull cursor, outbox pending and failed, last error code.
- Migration runner that records each org's schema version and stops a ring on the first failure.
- Nightly per-schema dump job with a record per run.
- Support-session grants: read-only, time-boxed, with a reason, writing to `data_access_logs`.
- Flags and overrides in `platform`, resolved per org in the session config.
- `platform.plans`, `platform.modules`, `platform.subscriptions` (plan, cycle, state, add-ons, grants). The server resolves an org's modules from these, sends them in the session config, and refuses calls to a module the org does not have.
- Billing: payment-provider webhooks for collection status, invoice numbers from the accounting system, and a table of offline payments recorded in Fleet.
- `platform.job_runs`: one row per scheduled run, written by every job.
- `platform.announcements`, delivered to devices through sync.
- Import pipeline: upload to S3, column mapping, dry run, then writes through the app's own services.
- Template approval status from the WhatsApp provider; a per-message delivery trail.
- Cost allocation: per-org message counts, S3 bytes, request counts and table sizes.
- `platform.data_requests`, and a read of each org's `security_events`.
- `platform.settings` (one row per key, with the built-in default) and `platform.org_setting_overrides`. Services read them through a short cache, so a change takes effect within minutes. Every write needs a reason and goes to the audit log.
- Fleet-wide switches (provisioning, migrations, outbound messages, imports, maintenance banner) that the runner, the message sender and the import pipeline check before they start work.
- A per-person preferences row for Fleet users (landing page, time zone display, rows per page, refresh interval, email summary).
- A separate admin API. The clinic API must never be able to query across orgs.

## Checks

`npm run check` builds the bundle, renders every route once, then mounts each route in a simulated browser and clicks every button. It catches missing imports and broken branches; it does not check how the pages look.
