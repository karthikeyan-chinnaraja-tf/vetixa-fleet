# Vetixa - Fleet

Fleet is the internal console for setting up, maintaining and monitoring Vetixa organizations. It started as a design prototype in which every screen showed sample data. Phase 1 connected six screens to the Fleet admin API. Phase 2 adds telemetry (devices and sync, server queues, scheduled jobs, security events), which brings it to ten. Phase 3 adds the work of running organizations (provisioning, migrations, backups and approvals, and the changes on Organizations), which brings it to fourteen. Phase 4 adds the controls (feature flags, the fleet-wide switches and settings, announcements, support sessions and data requests), which brings it to eighteen. Phase 5 adds the commercial screens (subscriptions, invoices recorded by hand, usage, and an organization's Subscription and Usage tabs), which brings it to twenty-one; the rest still show sample data and say so.

## Run it

```
npm install
npm run build          # writes assets/fleet.js
npm run dev            # optional: rebuilds on change and serves this folder on http://localhost:5180
```

Any static server works too, for example `python3 -m http.server 8080` in this folder. Routes are `#name` hashes, so no rewrite rules are needed.

To use real data, start the local admin API in `petcare-backend` first. At the time of writing that is `npm run local:fleet-setup` once (creates the local Fleet people) and then `npm run local:fleet`, which listens on `http://localhost:4001/graphql`. The committed `config.json` points there. The commercial screens need the backend's phase 5 (`feat/fleet-phase-5`): against an older API their queries fail with the API's error.

## Two modes

Fleet decides its mode once, at start, from `config.json` next to `index.html`.

| What happens | Mode | What you see |
|---|---|---|
| `config.json` is read and valid | api | Twenty-one screens read the admin API. The top bar shows the stage. Fleet opens on Fleet overview. |
| `config.json` cannot be read: opened from disk (`file://`), the single-file build, the published design copy, a 404 | sample | Everything behaves as the design prototype. The top bar shows "Sample data". No network calls for data. |
| `config.json` is read and is wrong | neither | A "Fleet is not set up correctly" screen with the reason. Fleet does not fall back to sample data, so a broken deployment cannot be mistaken for a working one. |

In api mode, if the admin API cannot be reached Fleet says so and offers a retry. It never swaps in sample data.

### config.json

```json
{
  "stage": "dev",
  "apiUrl": "http://localhost:4001/graphql",
  "auth": {"mode": "local", "localSub": "local-fleet-engineer-sub"},
  "environments": [
    {"stage": "dev", "label": "Dev", "url": ""},
    {"stage": "qa", "label": "Stage", "url": ""},
    {"stage": "prod", "label": "Production", "url": ""}
  ]
}
```

- `stage`: `dev`, `qa` (shown as "Stage") or `prod` (shown as "Production"). One Fleet deployment per backend stage, same build, one `config.json` each.
- `apiUrl`: the admin API's GraphQL address.
- `auth`: `{"mode": "local", "localSub": "…"}` for the local API, or `{"mode": "cognito", "domain", "clientId", "redirectUri"}` for a deployed stage. `config.example.json` shows the second shape. Local sign-in is refused when `stage` is `prod`.
- `environments`: the other deployments, for the "Go to" links in the strip under the top bar. An entry with an empty `url` is not shown, and the current stage is never linked.

The marker in the top bar follows the stage the admin API reports for itself once the person is known (the local API reports `local`). If `config.json` names a different deployed stage, the strip shows a "Check" note. On production the top bar gets a red edge and the strip turns red.

### Sign-in

`src/shared/auth/`. Two modes, chosen by `config.json`:

- **local**: no screen. Every request carries `x-local-fleet-sub: <localSub>`, which the local admin API trusts.
- **cognito**: the Cognito Hosted UI, authorization code with PKCE (S256). The access token is kept in `sessionStorage` (so it ends with the tab) and sent as `Authorization: <access token>`. The `state` is checked on return. Sign-out clears the token and goes to the Hosted UI logout address. An expired or rejected token sends the person back to the sign-in screen. The refresh token is not kept. MFA belongs to the user pool's hosted pages, so Fleet has no MFA screen.

**The cognito mode has not been run against a real user pool yet.** Its pure parts (PKCE challenge, the addresses, the state check, token expiry, reading the callback) and the flow with a stand-in browser are unit-tested, and that is all. Expect to check at least: the app client's allowed callback and sign-out URLs, that the admin API accepts the access token as sent, and the scopes.

After sign-in Fleet asks the API for `me`. `UNAUTHENTICATED` or `FORBIDDEN` shows "You do not have access to Fleet" with a sign-out button.

## What is real and what is sample

In api mode:

| Screen | From the admin API | Still sample, or not available |
|---|---|---|
| Fleet overview (`#overview`) | Fleet-wide counts (organizations, clinics, staff, devices, failing and silent devices, unsent changes, changes given up, scheduled jobs, unhealthy jobs, security warnings in 24 hours, dead-letter messages); one row per organization with the same counts; the app versions in use; what the device states mean, with the fleet values of the silent and behind settings. When the queues could not be read the dead-letter count reads "Unknown", never zero. | No plans, uptime, latency, storage, service health, rollout, data-quality checks or activity feed: the API has none of them. One line says uptime, latency and storage are in CloudWatch. |
| Organizations (`#organizations`) | One row per organization: name, schema, state (Live, Onboarding, Suspended, Deleted), migration ring, owner's email, clinic groups, clinics (active and total), staff, clients, patients, created, last activity. A suspended row says when, why, and that the clinic app is read only once each device has sent the changes it queued (enforced by the phase 5 API). "Manage" on a row: set the ring (Engineer), suspend or resume with a reason (Ops and Engineer), ask to delete (Engineer). KPI counts are sums of the rows. | No plan, uptime, latency, backlog, storage or version columns: the API does not measure them yet. The bulk actions exist only in sample mode. |
| Provisioning (`#provisioning`) | A form for a new organization (name, code, owner's name and email, ring) that lists it and queues the build of its schema (Ops and Engineer). Per organization, picked from a list: the build (status, step, files applied of the total, the database's error, retry after a failure), the seven go-live gates (four required, three advice), inviting the owner (the temporary password is shown once, with a copy button) and "Mark live" once the required gates pass. The queued operations, 25 at a time, by kind. | The design's wizard (legal identity, plan, seed data, admins, checks) is sample mode only. The owner creates the first clinic in the clinic app; Fleet does not. |
| Migrations (`#releases`) | The number of migration files and the newest; per ring, how many organizations are in it and behind, and why it must wait; running a ring with a reason (Engineer); one row per built schema (ring, files applied and pending, baseline, last applied, the newest migration and its error); the migrations queued, 25 at a time. | No pause, no canary run, no app rollout, no drift checks: the API has none. App versions are on App releases. |
| Backups (`#backups`) | One row per organization that holds data: newest backup, last good backup, last passed restore test. Per organization: its backups (kind, status, size, tables, rows, where the file is, the error) with each one's restore test; asking to restore a finished backup with a reason (Engineer). A banner says backups are taken by hand with `npm run org:backup` and nothing is scheduled yet. | No instance snapshots, point-in-time recovery, cross-region copy or recovery targets, and Fleet cannot download a backup. |
| Approvals (`#approvals`) | Every request to delete or restore an organization (at most 100): action, organization, status, reason, who asked and when, who decided, the note, and what happens next. An Engineer who did not ask approves or rejects it with a note. An Engineer asks to delete an organization here or from its row on Organizations; restores are asked for on Backups. | Nothing. |
| Organization (`#org-<code>`) | Header; Overview (the same counts, clinics by status); Clinics tab (groups as a grouping; status, city, time zone, members, pending invites); Devices and sync tab (the organization's sync summary, its devices with state, clinic and app version filters, the changes a device gave up on, and the silent and behind values that apply to it); Configuration tab (each setting's value here and where it comes from; an Engineer gives the organization its own value or removes it); Flags tab (each flag on or off here, and why: an override, its ring, or the default; an Engineer sets or removes an override); Subscription tab (its subscription and standing, its invoices, and the same changes as on Subscriptions and Billing, with an invoice recorded for this organization); Usage tab (its counts, counted again on request; an organization still being set up says there is nothing to count); Audit tab (the organization's audit log, 25 at a time with "Load more", and its support sessions). | The server queues are fleet-wide, so they are on Sync and queues. Settings the clinic owner controls are not in the API. |
| Sync and queues (`#sync`) | Fleet-wide: the server queues (waiting, in flight, delayed, dead letter), or the API's reason when they could not be read. Per organization, chosen with a picker: the sync summary, the devices (25 at a time; filters for state, clinic and app version), the changes a device gave up on (kind of change, error code, attempts, first and last failure), the app versions in use, and the silent and behind values that apply to it (its own, else the fleet value). | No message delivery, outbox lag, pipeline view or device actions (request a sync, re-bootstrap, revoke). A change a device gave up on never shows which record or its values. |
| Scheduled jobs (`#jobs`) | Each job: the state the API gives it, the schedule as written and in plain words, last run, last success, runs and failures in 24 hours. Runs, 25 at a time, filtered by job and status. | No next run time, no pause or "run now", no description of what a job does. |
| Security events (`#security-events`) | Per organization: events in 24 hours, warnings in 24 hours, counts by type, and the events (25 at a time; filters for type, severity and date range). | Failed sign-ins, lockouts, sign-in locations, thresholds and the actions on a user are not shown: they belong to the sign-in service. |
| Audit and access (`#audit`) | Clinic audit log and data-access log for a chosen organization, with the filters the API has (clinic, action, table, result, date range) and paging; Fleet activity; the Fleet team. Support sessions, for every organization or one: who opened each, why, when it ends, how many records were looked up. Ops and Engineers open one (an organization with data, up to the `support.maxSessionMinutes` setting, a reason, a fresh sign-in); in their own active session they look up a client, patient, visit, staff user or clinic by id and see the fixed list of fields the API returns and the names of the fields its audited changes touched; they close it. | Nothing. A lookup never shows phone or email beyond their last four characters, never notes or clinical text, never the values a change set. |
| Feature flags (`#flags`) | Each flag: key, description, kind, default, the rings it is rolled out to, how many organizations have it on of how many, its overrides with who set them and why. Archived flags on request. An Engineer creates a flag, changes its description, default and rollout, adds or removes an override for one organization with a reason, and archives it. | No owner, age or "stale" mark: the API has none. |
| Configuration (`#configuration`) | The four fleet-wide switches (provisioning, migrations, outbound reminders, maintenance banner): state, what it means, who changed it, when and why. An Engineer flips one with a reason and a fresh sign-in; the banner needs its message. The five settings some code reads (`support.maxSessionMinutes`, `sync.silentAfterHours`, `sync.behindAfterMinutes`, and from phase 5 `billing.restrictAfterDays` and `drain.unknownDeviceHours`): value, built-in default, limits, what reads it, who changed it and why, and the organizations with their own value. An Engineer changes the fleet value or an organization's own value, with a reason. | The design's other settings, consistency checks and change history are sample mode only: no code reads them. |
| Announcements (`#announcements`) | Every announcement, newest first, with kind, audience (organizations, ring, staff roles; empty means all), times and status (Draft, Scheduled, Live, Ended, Withdrawn). Ops and Engineers write a draft, change it, publish it (it needs a start and an end, the end ahead) and withdraw it. | No channels, seen rate or preview: the API has none. It reaches the clinic app through its session config. |
| Data requests (`#data-requests`) | Every request (at most 200) with its reference, kind, organization, subject, who asked, received and due dates, status, overdue mark and the history of its steps. Ops and Engineers log one and move it on with a note; Done and Refused close it for good. | No planned steps, retention periods or "run the next step": an engineer does the work outside Fleet. |
| Subscriptions (`#subscriptions`) | One row per organization that is not deleted: its subscription (Active, In trial, Cancelled or none), price per clinic, clinics active today, monthly amount before tax, trial end, open invoices and their amount, overdue invoices, restricted since and suspended. Ops and Engineers set up or change a subscription (price typed in rupees, start, optional trial end, notes) and cancel one with a reason. A line says the price is not decided, so nothing is filled in. The rules of the day-30 restriction. | Plans, add-ons, modules, annual cycles and collection by a payment provider: future scope. They stay in the sample design. |
| Billing (`#billing`) | Where the fleet stands (open invoices and amount, overdue, restricted, suspended) and a banner naming every restricted organization. The invoices, filtered by organization and status through the API, each with its overdue days and the day it restricts its organization, or since when it has. Ops and Engineers record an invoice raised in the accounting tool, mark an issued one paid (date and reference), move its due date (reason) or void it (reason). | No payment provider, automatic invoices, reminders, export or GST handling: the accounting tool keeps those. The sample design's ladder of reminders is sample mode only. |
| Usage (`#usage`) | Per built organization: active clinics, seats, storage and the emails, SMS and WhatsApp messages sent this month, counted when the page asks; one organization counted again on request. A line says SMS and WhatsApp stay at zero until a sender exists. | Quotas, limits, top-ups and alerts at a limit: future scope, with plans. A line says nothing is limited; the quota design is sample mode only. |
| Reference data (`#reference-data`) | Per organization: datasets with row counts, clinic-added counts and last change; pending catalog requests. | Drafts, versions, import and publish are marked "Not available yet". No version is invented. |
| App releases (`#app-releases`) | Per platform and channel: latest version, released, minimum supported version, rollout, mandatory, build details, revoked versions. When the feed is unavailable the page shows the API's reason. Devices on each version, from every device's last report (read from `overview`, on its own, so it still shows when the feed does not). | Publishing and rollout by ring are not available. Fleet does not count devices below a channel's minimum: a device does not report its channel. |
| Console settings (`#console-settings`) | The signed-in person, their saved preferences (saved through `savePreferences`, with saving, saved and error states), the team, the environment. | The defaults for a new organization, Security and Integrations cards are sample and marked. The stored preferences are not acted on yet: theme and side menu stay in the browser. |

Changes follow the admin API's roles (Viewer reads; Ops and Engineer as each row above says) and a person never sees a button their role cannot use; a line says what their role does not allow. The API is still the authority: a refusal is shown with its reason. A change that needs a sign-in from the last 15 minutes (suspend, resume, running migrations, asking for and deciding an approval, flipping a fleet-wide switch, opening a support session) says "Sign in again to do this" when the session is older. Subscription and invoice changes need no fresh sign-in. Reasons must be at least 10 characters; the form says so before sending.

Every other page is sample data in both modes. In api mode each of them carries a "Sample data" note under its title and is labelled in the side menu, and the menu's sample counts are hidden.

Seven screens are deferred and hidden from the menu: Data import, Health and SLOs, Incidents, Messages, Support, Adoption and Cost per org. Their routes still open, with a "Deferred screen" note.

Pricing is decided as one flat price per clinic per month with unlimited staff; the amount is not, so no screen fills one in. Plans and modules (`#plans`) is a design for later and says so at the top; it stays sample data in both modes.

## Layout

```
index.html              page shell; loads assets/fleet.js
config.json             which admin API this copy talks to, and how people sign in (local values)
config.example.json     the same file for a deployed stage
assets/fleet.js         built bundle (npm run build). Committed because index.html loads it.
build.js                esbuild bundle, the checks, the single-file build, the dev server
src/
  app/                  composition root: main.jsx starts the session and mounts; Root.jsx is the screen
                        before the app (sign-in, no access, unreachable); App.jsx maps route names to pages
  shared/
    ui/                 design system (shared with the Clinics app), page patterns, shell, router
    domain/             rules used by more than one feature (roles, time, organization routes, quotas)
    application/        session.js (who is signed in, against what) and useRemote.js (async loading)
    auth/               sign-in: PKCE, Cognito Hosted UI addresses, token storage
    infrastructure/     adminApi.js (the one API client), config.js, queries more than one feature uses,
                        mockAdminApi.js (sample payloads for the pages that are not wired)
  features/<name>/
    domain/             rules and state maps. Plain functions. No React, no data access.
    application/        use<Name>() — the page's use case. Joins repository data with domain rules.
    infrastructure/     <name>.repository.js — the only place data comes from: the admin API in api mode,
                        <name>.sample.js in sample mode
    ui/                 the page and its parts. Reads only from the application hook.
scripts/                smoke.jsx and crawl.jsx, run by npm run check
test/                   unit tests (npm test), SDL-shaped fixtures and a small GraphQL checker
```

Dependencies point inward: `ui → application → domain`, and `application → infrastructure`. A feature never imports another feature; shared code goes in `shared/`.

### How a wired screen gets its data

1. `infrastructure/<name>.repository.js` has an async `load()`. In api mode it calls `adminApi.query(document, variables)` and maps the answer into the page's model. In sample mode it returns the payload from `<name>.sample.js`. The model says which it is (`source: "api"` or `"sample"`).
2. `application/use<Name>.js` wraps it in `useRemote(loader, deps)`, which returns `{status: "loading" | "error" | "ready", data, error, reload}`. Cursor-paged lists use `usePaged`.
3. The page renders through `<Remote>`, which shows the loading card, or the error card with the API's code, request id and a "Try again" button.

`adminApi.js` is plain `fetch`: no GraphQL client library. A failure the API reports arrives as a GraphQL error whose message is JSON (`code`, `message`, `details`, `requestId`); a request that never got an answer is a separate `network` error. `AWSJSON` values are JSON strings in both directions.

Three things the phase 2 screens added to that pattern (phase 3 adds a fourth, below):

- A screen whose sample design shows things the API does not have keeps the design as `ui/<Name>Sample.jsx` for sample mode and gets a separate `ui/<Name>Live.jsx` for api mode. The page file picks one by `source`. Nothing from the sample file is rendered in api mode.
- A page that asks more than one question loads each on its own (`useRemote` or `usePaged` per query), so one query that fails shows its error and retry in its own card and the rest of the page stays.
- What two features both need is in `shared/`: `infrastructure/deviceSync.js` (summary, devices, failures), `infrastructure/paging.js`, `domain/deviceState.js`, `domain/numbers.js` and `ui/syncBits.jsx`.

Phase 3 adds changes. A repository sends a mutation with `adminApi.query` like any query; the application hook wraps it in `useAction` (`shared/application/useAction.js`: idle, running, done or error) and asks `usePermissions()` what the person's role may do (`shared/domain/fleetRoles.js` mirrors the API's handler map). `shared/ui/actionBits.jsx` has the form parts: `ReasonForm`, `ActionProblem` (which reads FORBIDDEN with `REAUTH_REQUIRED` as "Sign in again to do this"), `OnceSecret` and `RoleLine`. A change the API answers with the new row replaces it on screen with `remote.update`, so the page does not reload and lose what it just said.

Phase 4 reuses that pattern. What more than one feature reads is in `shared/`: `infrastructure/featureFlags.js`, `fleetSettings.js` and `supportSessions.js`, `domain/controls.js` (how a flag and a setting resolve for one organization, as the API resolves them), `domain/support.js`, and `ui/controlBits.jsx` (`OverrideForm` for one organization's own value, `OnOff`, `ChangedLine`). The silent and behind thresholds in `domain/deviceState.js` are now worded from the settings, never fixed.

Phase 5 reuses it again. What the commercial screens share is in `shared/`: `infrastructure/billing.js` (the four queries, six mutations and their mappers), `domain/commercial.js` (money in paise shown as ₹4,72,000.00 and typed in rupees, the subscription and standing states, what an overdue invoice means, and the form rules the API checks), `ui/billingBits.jsx` (`SubscriptionForm`, `CancelSubscriptionForm`, `InvoiceForm`, `InvoiceTable` with its paid, due-date and void forms, `RestrictionRulesCard`), calendar-day helpers in `domain/time.js` (an `AWSDate` is shown as written, never shifted by a time zone) and `useLastReady` in `application/useRemote.js` (keeps a form's options while their query loads again).

To wire another screen: add the query to its repository, move its mock into `<name>.sample.js`, mark its menu entry `wired` in `shell/navigation.js`, pass `wired` to `<FleetShell>`, add SDL-shaped fixtures and a mapping test, and add the route to the api pass in `scripts/crawl.jsx`.

## Features and routes

| Route | Feature |
|---|---|
| `#overview` | overview (reads the admin API) |
| `#organizations` | organizations (reads the admin API) |
| `#org-<code>`, and `-clinics`, `-sync`, `-subscription`, `-config`, `-flags`, `-usage`, `-audit` after it | org-detail. `<code>` is the organization's code in lower case with anything but letters and digits removed (`NORTH-GATE` is `#org-northgate`). In sample mode the one organization is `#org-harborview`. |
| `#provisioning` | provisioning (reads the admin API) |
| `#health` | health (deferred, hidden from the menu) |
| `#sync` | sync (reads the admin API) |
| `#incidents` | incidents (deferred, hidden from the menu) |
| `#releases` | releases: migrations (reads the admin API) |
| `#backups` | backups (reads the admin API) |
| `#reference-data` | reference-data (reads the admin API) |
| `#flags` | flags (reads the admin API) |
| `#usage` | usage (reads the admin API) |
| `#billing` | billing (reads the admin API) |
| `#subscriptions` | subscriptions (reads the admin API) |
| `#plans` | plans (sample data, future scope) |
| `#audit` | audit (reads the admin API) |
| `#approvals` | approvals (reads the admin API) |
| `#console-settings` | settings (reads the admin API) |
| `#configuration` | configuration (reads the admin API) |
| `#announcements` | announcements (reads the admin API) |
| `#jobs` | jobs (reads the admin API) |
| `#app-releases` | app-releases (reads the admin API) |
| `#data-import` | data-import (deferred, hidden from the menu) |
| `#messages` | messages (deferred, hidden from the menu) |
| `#aws-cost` | aws-cost (deferred, hidden from the menu) |
| `#data-requests` | data-requests (reads the admin API) |
| `#security-events` | security-events (reads the admin API) |
| `#support-inbox` | support-inbox (deferred, hidden from the menu) |
| `#adoption` | adoption (deferred, hidden from the menu) |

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
| Under 700px | Sections along the bottom; pages open as a sheet | Brand, search, one theme button, avatar. The stage marker is in the strip. |

The page itself never scrolls sideways. Two-column pages stack under 1200px. A table wider than its card scrolls inside the card; under 700px tables keep a 600px minimum so columns stay readable. The rules for this are in `index.html` (`.fl-card`, `.fl-colhead`) and need no work per page, provided tables are built from `Card` and `ColHead`.

## Build tooling: what was planned and what was done

The plan was to move to Vite and react-router. Phase 1 keeps esbuild and the hash router instead:

- Hash routes work on any static host with no rewrite rules, and in the single-file build and the published design copy.
- `npm run check` is built on `build.js`. Moving the bundler would have meant rebuilding the checks at the same time as wiring the API.
- Nothing in phase 1 needed what Vite or react-router add. `npm run dev` gives rebuild-on-change from esbuild itself.

There are no new dependencies, runtime or development.

## What the backend has to provide

Phase 5 adds the commercial part: `billing`, `invoices`, `usage` and `usageOverview`, and the mutations `setSubscription`, `cancelSubscription`, `recordInvoice`, `markInvoicePaid`, `voidInvoice` and `changeInvoiceDueDate`. Every query and mutation in the contract is used by a screen. The phase 5 screens were checked against fixtures and in a browser against the phase 5 local admin API.

Phase 4 adds the controls: `featureFlags`, `fleetSwitches`, `settings`, `announcements`, `supportSessions` and `dataRequests`, and the mutations `createFeatureFlag`, `updateFeatureFlag`, `archiveFeatureFlag`, `setFlagOverride`, `setFleetSwitch`, `setSetting`, `setSettingOverride`, `createAnnouncement`, `updateAnnouncement`, `publishAnnouncement`, `withdrawAnnouncement`, `openSupportSession`, `closeSupportSession`, `supportLookup`, `createDataRequest` and `updateDataRequest`. Every query and mutation in the contract is again used by a screen. The phase 4 screens were checked against fixtures and in a browser against the local admin API.

Phase 3 adds tenancy to the contract: `provisioning`, `operations`, `migrations`, `backupOverview`, `backups` and `approvals`, and the mutations `provisionOrganization`, `retryProvisioning`, `inviteOrganizationOwner`, `markOrganizationLive`, `setOrganizationRing`, `suspendOrganization`, `resumeOrganization`, `runMigrations`, `requestApproval` and `decideApproval`.

Phase 1 exists: a separate admin API with `me`, `team`, `organizations`, `organization`, `auditEvents`, `dataAccessEvents`, `activity`, `referenceData`, `appReleases` and `savePreferences`. Phase 2 adds nine queries to the contract: `overview`, `syncSummary`, `devices`, `syncFailures`, `queues`, `jobs`, `jobRuns`, `securitySummary` and `securityEvents`. The console's phase 2 screens are checked two ways: `npm run check` against fixtures shaped like that contract, and a browser run against the local admin API (`petcare-backend`, `npm run local:fleet`). Neither has run against a deployed stage. The list below is the design's full wish list, written before the pricing and deferral decisions; read it with `docs/DECISIONS.md`.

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

## Checks and tests

`npm run check` builds the bundle, renders every route once on the server, then mounts each route in a simulated browser and clicks every button. It needs no backend. The click-through runs eight times:

1. Sample mode, every route.
2. Api mode, every route, against a stand-in for the admin API that answers from fixtures in `test/fixtures/`. The stand-in validates every request against the SDL copy, so a query the real API would refuse fails here. Wired pages must show fixture data and none of the sample design's text; pages that are not wired must be marked as sample and must make no API call.
3. Api mode with an empty API: no organizations, nobody on the team, no jobs, no devices, the release feed unavailable and the queues not readable.
4. Api mode with a failing API: first every query answers with an error, then the API cannot be reached. Wired pages must show the error state and keep the shell.
5. Api mode with one query failing and the rest answering: the failed part must show its error and the rest of the page must still show its data.
6. Api mode with a "Load more" that fails: the rows already shown must stay, beside the error.
7. Changes filled in and sent, as a person would: what a Viewer, Ops and an Engineer are offered, a suspension, a ring moved and back, a new organization, the owner's password shown once, a migration run, a restore and a deletion asked for, a deletion approved, a flag created, overridden and archived, the maintenance banner shown and taken down, a fleet value and an organization's own value set, an announcement drafted, published and withdrawn, a data request logged and closed, a support session opened, used for a lookup and closed, an override set from an organization's tabs, a subscription set up with a trial and cancelled, an invoice recorded (and the same number refused), its due date moved and it marked paid, an overdue invoice moved so its organization's restriction lifts, the invoice filters, an organization's price changed and an invoice recorded from its tab, usage counted again, and the "Sign in again to do this" answer for an old sign-in. The stand-in refuses a mutation the person's role cannot make, a support session used by someone else or after it ended, a second invoice with a number already recorded, a change to an invoice that is not issued, and dates out of order, as the API does. It works out overdue days and the restriction from the clock.
8. The screens before the app: no `config.json`, no access, unreachable, a wrong `config.json`, signed out, signed in (which opens on Fleet overview).

The server render of a wired page shows only its loading state, because it cannot wait for data; passes 2 to 6 cover the rest. The check does not look at how pages appear: use a browser for layout, themes and widths.

`npm test` runs the unit tests with `node --test` (run here on Node 22; no test library): the API client, config, sign-in, the session's first screen, the loading state machine, every query document against the SDL, and each wired repository's mapping from an SDL-shaped answer to its page model.

`test/fixtures/fleet.schema.gql` is a copy of the admin API's SDL (`src/graphql/fleet.schema.gql` in `petcare-backend`). Copy it again when the API changes; the tests then show which queries and fixtures no longer fit.
