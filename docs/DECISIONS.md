# Fleet — decisions as of 17 Dec 2026 (phase 5)

Replaces the 8 Dec decisions doc where the two differ.

## Design baseline 1.0 (10 Dec 2026)

This is the agreed design: 35 routes, three themes (cream, light, midnight dark), a two-level side menu, and layouts for wide, mid and narrow windows. Changes after this point are changes to an agreed design and should be noted here.

Still to be decided by the team, none of which changes the screens' structure:

- Real plan limits, which modules sit in which plan, and prices.
- The numbers on the Configuration page (every one is a sample default).
- Payment provider, accounting system and GST treatment.
- Whether Support inbox and Adoption are built; both are sample pages.

## Decisions after the baseline (10 Dec 2026)

Made after reviewing the design against `petcare-backend` and `petcare-frontend`. Where a line here differs from a section below, this one wins. The sample screens were brought in line in phase 1: the non-payment steps, the three roles, a pricing note on the plan and billing pages, and the deferred screens hidden from the menu.

- **What an organization is.** A Fleet organization is the backend's `organization` row, one per schema. Clinic groups stay as brands inside an organization and show as a grouping on the clinics tab.
- **Tenancy.** One schema per organization is confirmed. It is to be written into the backend's `docs/contracts/tenancy.md`, which today describes one schema. Comfortable in the hundreds of organizations; revisit in the thousands.
- **Fleet roles.** Three: Viewer (reads everything), Ops (provisioning, announcements, support sessions, recording payments) and Engineer (migrations, flags, fleet-wide switches, restore). They live in Fleet's own sign-in and are never added to the clinic app's roles. Suspend, delete, restore and fleet-wide switches need a fresh MFA prompt and a reason. Delete and restore need a second person. (Phase 3, as built: suspend, resume, running migrations, and both asking for and deciding a delete or restore need a sign-in from the last 15 minutes. The owner of a live organization is never re-invited from Fleet: they reset their own password from the sign-in page.)
- **Organization owner.** The owner is the global `PLATFORM_ADMIN` inside its own schema. Vetixa staff hold no clinic-app role. This changes what `PLATFORM_ADMIN` means in the backend's `roles.md`; fields that are truly platform-wide move to the admin API.
- **Support access.** Vetixa staff use Fleet's time-boxed, read-only, logged sessions, built as targeted lookups inside Fleet and not as a sign-in to the clinic app. The clinic `SUPPORT` role stays, as the clinic's own help-desk staff.
- **Offline changes the server would refuse.** Drain, then enforce: the server accepts a device's queued changes until that device has synced once after a restriction began, then refuses new ones. A version below the minimum updates first, then syncs. Changes refused repeatedly show in Fleet for support to resolve.
- **Non-payment.** No read-only mode. At day 30 SMS and WhatsApp stop and new seats and clinics are blocked. Clinical records keep working. Suspension is a manual decision after a call to the owner, with read access and export kept. This replaces "read-only at day 30, suspended at day 45" below.
- **Backend.** Fleet uses the existing backend: the same repository, database and deployment, with its own GraphQL API and its own sign-in (a second user pool, MFA required). No Fleet fields are added to the clinic API. Each function's registry entry says which API it belongs to, and Fleet roles get their own role guard.
- **Environments.** One Fleet deployment per backend stage, from the same build with a small config file each. Three in all: `dev` for developing Fleet itself, `qa` as stage and `prod` as production. Each has its own address and sign-in, a link in the top bar to jump to the other, and a clear marker on production. There is no single Fleet that switches environments inside one session.
- **Order of work.** Removing the hard-coded schema name and choosing the schema per request are done alongside phase 1, while there is no production environment to disturb.
- **Deferred screens.** Data import, Health and SLOs, Incidents, Messages, Support, Adoption and Cost per org are hidden from the menu and left in the repository.
- **Pricing.** One flat price per clinic per month, with unlimited staff and no module gating. The amount is still to set. Plans, modules, add-ons and grants are future scope; this replaces the module assumptions below for now.
- **Billing.** By hand until volume hurts: invoices are raised in the accounting tool and payment status is recorded in Fleet. A subscription-billing product (for example Razorpay with Zoho Books or Zoho Billing) is future scope. GST treatment goes to the accountant.

## Phase 1: the first screens on the admin API (10 Dec 2026)

Six screens now read the Fleet admin API: Organizations, Organization (header, overview, clinics, audit), Audit and access, Reference data, App releases and Console settings. `README.md` says what each shows. The points below were decided while building and are assumptions until the team confirms them.

- **Bundler and router.** esbuild and the hash router stay; Vite and react-router are not adopted. Reasons are in `README.md`.
- **Two modes, chosen by `config.json`.** Readable and valid means api mode. Not readable means sample mode. Readable and wrong stops with an error screen and does not fall back to sample data. Assumption: a broken deployment should never look like a working one.
- **No silent sample data.** In api mode an unreachable or failing API shows an error with a retry. Sample data is never shown in its place.
- **Local sign-in is refused on `prod`.** Assumption: a production `config.json` that asks for the header sign-in is a mistake.
- **The stage marker follows the API.** Once the person is known the marker shows the stage the API reports (`me.stage`), and the strip says so if `config.json` names another deployed stage. The local API reports `local`, which is shown as "Local" with no warning.
- **No refresh token.** Only the access token is kept, in `sessionStorage`. When it expires the person signs in again. Assumption: acceptable for an internal console; revisit if sessions feel short.
- **Cognito sign-in is unverified.** Written and unit-tested, never run against a real user pool.
- **Organization address.** `#org-<code>`, the organization's `code` in lower case with only letters and digits, found again from the `organizations` list. If a code has no such characters the id without hyphens is used. Assumption: codes stay unique after that reduction.
- **Api mode opens on Organizations.** Fleet overview is still sample data, so it is not the first thing a signed-in person sees. (Changed in phase 2: api mode opens on Fleet overview again.)
- **Organization tabs with no API** (devices and sync, subscription, configuration, flags, usage) show an "Arrives in a later phase" card in api mode, not sample data, so nothing sample sits under a real organization's name. (Phase 5: every tab reads the API, so no tab shows that card.)
- **Organization avatar colour** is picked from the code, since the API has none. The same organization gets the same colour everywhere.
- **Reference data is per organization.** The API counts rows in one organization's schema, so the page has an organization picker and defaults to the first.
- **Preferences are stored, not yet applied.** Console settings saves them to the person's Fleet account. Theme and side menu stay in the browser. Keys Fleet does not know are sent back unchanged.
- **Menu in api mode.** Sample counts and badges are hidden, and pages that are not wired are labelled "Sample data".
- **Non-payment wording.** The subscription state after day 30 is called "Restricted" in the sample screens. The name is an assumption; the behaviour is the decided one.
- **Check harness.** The api pass of `npm run check` and the unit tests use a small GraphQL checker in `test/support/` in place of a `graphql` dev dependency. It covers what Fleet's queries use and is not a full implementation.

## Phase 2: telemetry on the admin API (11 Dec 2026)

Four more screens read the Fleet admin API: Fleet overview, Sync and queues, Scheduled jobs and Security events. App releases gains the devices on each version, and an organization's Devices and sync tab is real. That makes ten wired screens. The screens were built against fixtures shaped like the contract (`fleet.schema.gql`) and then run in a browser against the local admin API with real rows. They have not run against a deployed stage. The points below change what a person sees and are assumptions until the team confirms them.

What api mode shows and leaves out

- **Sample and live are separate pages.** Each of the four screens keeps the design as its sample-mode page and has a separate page for api mode. Nothing from the sample page is drawn in api mode.
- **What the API does not have is left out, with one line saying where it lives.** Fleet overview has no plans, uptime, latency, storage, service health, rollout, data-quality checks or activity feed, and says uptime, latency and storage are in CloudWatch. Sync and queues has no message delivery, outbox lag or device actions. Scheduled jobs has no next run time, no pause or "run now" and no description of a job. Security events has no failed sign-ins, lockouts, sign-in locations, thresholds or actions on a user, and says those belong to the sign-in service.
- **Api mode opens on Fleet overview.** This replaces the phase 1 choice to open on Organizations.
- **Each part of a page loads on its own.** If one query fails, its card shows the error and a retry and the rest of the page stays. A "Load more" that fails keeps the rows already shown.
- **Lists come 25 at a time** with "Load more", as in phase 1.

Devices and sync

- **Per organization, with a picker.** The API answers for one organization at a time, so Sync and queues and Security events have an organization picker that starts on the first organization, as Reference data does. Fleet overview is the only fleet-wide view of devices.
- **The server queues sit above the picker** on Sync and queues, because they are fleet-wide and the rest of the page is one organization.
- **Device states are the API's.** Fleet shows Healthy, Behind, Failing or Silent as sent and does not work them out again. The meaning next to each state is the contract's own sentence. The page says the thresholds (three days, one hour) are working values and not agreed policy. A state Fleet does not know is shown by its own name.
- **Words for the two counts.** `pendingChanges` reads "Unsent" and `failedChanges` reads "Given up" (changes a device stopped retrying).
- **Which rows are marked.** A failing device gets the red mark; a silent or behind device gets the quieter terracotta mark. This is Fleet's choice of emphasis, not a severity from the API.
- **Filter chip counts come from the organization's summary.** They are hidden while a clinic or app version filter narrows the list, because the summary does not have those counts.
- **Changes a device gave up on** show the device, the kind of change (operation and entity type), the error code, attempts and first and last failure. There is no record column: the API never says which record or its values.
- **Queues that could not be read** show the API's reason and no rows. No count is shown as zero. On Fleet overview the dead-letter number then reads "Unknown".
- **A queue with a dead-letter message is marked red**, from the contract's sentence that anything above zero needs a person.

Fleet overview

- **"Needs a look"** marks an organization that has a failing or silent device, a change given up, or a security warning in the last 24 hours. Unsent changes alone do not count. This is Fleet's own reading of the API's counts, not a policy.
- **Every number in the tiles and the table is the API's count.** Fleet adds nothing up there; only the filter chips count rows.

Scheduled jobs

- **Job states are the API's**: OK, Running, Failed, Late, Stuck, Never ran. Fleet does not ask for the job's interval and does not work the state out again. Late and Stuck carry the contract's sentence; the other states have none in the contract, so none is shown.
- **"Needs a look"** counts Failed, Late, Stuck and Never ran, the same four the API counts as unhealthy on Fleet overview. Failed and Stuck get the red mark, Late and Never ran the terracotta one.
- **Schedules in plain words.** Assumption: schedules are EventBridge expressions. Fleet reads `rate(...)` in minutes, hours or days, and these `cron(...)` forms: every minute, every N minutes, every hour at a minute, every N hours, every day at a time, one weekday or a range of weekdays at a time, and one day of the month at a time. In these expressions weekday 1 is Sunday. Cron times are UTC and the words say "UTC". Anything else (lists, "L", "#", a named month or year) shows the expression alone.
- **A run that has not finished** shows "still running" for its duration and "Not recorded" for counts the API sent as null. A job with no run says "No run has been recorded for this job."

Security events

- **One sentence at the top** says the page lists what the clinic API refused or flagged, and that failed sign-ins, lockouts and sign-in locations are kept by the sign-in service.
- **The type filter is a text box.** The contract has event types as free text with no list, so the type is typed as the API names it, or picked from the "By type" card, which lists the types in the API's summary. The API's types today are `CLINIC_ACCESS_DENIED`, `PERMISSION_DENIED`, `INACTIVE_ACCOUNT`, `MEMBER_ROLES_CHANGED`, `NEW_DEVICE` and `AUDIT_PIPELINE_FAILURE`; some names in the fixtures differ.
- **Severity** reads Info, Warning or Error. A value Fleet does not know is shown as sent. Errors get the red mark and warnings the terracotta one.
- **"By type" covers the last 24 hours**, as the contract says, and the card says so.
- **The date range is whole days in the viewer's time zone**, as on Audit and access.

App releases and organization detail

- **Devices on each version** is read from `overview`, the only place the API has fleet-wide version counts. It loads on its own, so it still shows when the release feed cannot be read.
- **A version is tagged only on an exact match.** "Latest on stable" or "Revoked on stable" appears when the platform and version equal an entry in the feed, comparing platform names without case. Fleet does not compare version numbers and does not count devices below a channel's minimum, because a device does not report its channel.
- **An organization's Devices and sync tab** shows the same summary, device list and failures as Sync and queues, without the queues. The Overview tab's "Health and usage" card now points to it.

Times and layout

- **Times** show as "time ago" with the exact time on hover, and dates in the viewer's time zone, using the phase 1 helpers.
- **State is the second column** in the device and job tables, so it stays in view when a narrow window makes the table scroll inside its card.

## Phase 3: running organizations on the admin API (17 Dec 2026)

Provisioning, Migrations, Backups and a new Approvals page read the Fleet admin API, and Organizations gains the ring, the owner and the changes made to one organization. That makes fourteen wired screens, and every query and mutation in the contract is used. The screens were built against fixtures shaped like the contract and then run in a browser against the local admin API: a ring changed and set back, a test organization provisioned, built by the runner and its owner invited, and the three roles checked. Deleting, suspending, restoring and deciding an approval were run only against the fixtures. Nothing has run against a deployed stage. The points below are assumptions until the team confirms them.

Who may do what

- **Roles mirror the API's handler map.** Viewer reads everything. Ops and Engineer provision, retry a build, invite the owner, mark live, suspend and resume. Only an Engineer sets the ring, runs migrations, asks for a deletion or a restore, and decides one. Fleet keeps a copy of that map (`shared/domain/fleetRoles.js`); the API stays the authority and its refusal is shown with its reason.
- **A button the role cannot use is not drawn.** One line says what the role does not allow, so a missing button is not a mystery. Sample mode changes nothing, so it shows no change buttons.
- **"Manage" on Organizations** appears only on a row the person can change: for Ops that is a live or suspended organization (suspend or resume); an organization being set up has nothing for Ops to change there.
- **Fresh sign-in.** Suspend, resume, running migrations and deciding an approval need a sign-in from the last 15 minutes. Asking for a deletion or a restore does not. An older session gets "Sign in again to do this" and nothing changes. With Cognito, whether signing out and in again gives a new sign-in time depends on the Hosted UI's own session; unverified.
- **Reasons are at least 10 characters**, trimmed, as the API checks. The send button stays off until the reason is long enough. A decision's note is optional.

Organizations

- **Words.** `PROVISIONING` keeps its phase 1 label "Onboarding". `DELETED` reads "Deleted", with a line saying sign-ins no longer work and the data is kept.
- **Suspended is recorded, not enforced.** A suspended row says when and why, and that the clinic app does not refuse a suspended organization yet. (Phase 5: the API now enforces it, and the row says the clinic app is read only once each device has sent the changes it queued.)
- **A change replaces its row** with what the API answered, so the page does not reload and the line saying what happened stays.

Provisioning

- **The form** asks for what the API takes: name, code, owner's name, owner's email and ring (ring 2 by default). The code is checked as the API checks it and shows the schema name it gives (`org_<code>`). The owner creates the first clinic in the clinic app; Fleet does not.
- **The page opens on the first organization still being set up**, with a picker for the others. The operations list shows schema builds first, with a switch to migrations or both.
- **The temporary password** is shown once, with a copy button and a warning that it will not be shown again. It lives only in the open page until "I have passed it on" or another organization is picked; it is never stored. Nobody emails it: the API suppresses Cognito's own message, so the page says to pass it on.
- **Go-live gates.** Required: schema built, owner invited, owner signed in, first clinic. Advice only: a device reported in, a backup exists, medicines loaded. "Mark live" is shown for an organization being set up and is off until the required gates pass. This replaces "An org is Live only when all seven go-live gates are met" below.
- **The background runner** picks up queued work every 5 minutes on a deployed stage and every 3 seconds on a local API; the pages say so where work is queued.

Migrations

- **By ring.** Ring 0 first, ring 2 last. A ring with an organization behind in an earlier ring shows the API's reason and no run button. Running a ring needs a reason and queues one migration per organization behind.
- **A schema's state** follows its newest migration first (failed, queued, running), then whether files are pending. A baseline schema is tagged.

Backups

- **Backups are taken by hand** (`npm run org:backup` in `petcare-backend`). A scheduled nightly backup is not set up yet, and a banner says so. This replaces the nightly dump described below until it exists.
- **Restore tests** show passed, failed with the number of mismatches, testing, or not tested.
- **Restoring needs two Engineers and the command line.** An Engineer asks to restore a finished backup; a different Engineer approves on Approvals; approving lets `npm run org:restore` run it within 24 hours. Fleet does not restore anything itself and cannot download a backup.

Approvals

- **A new page, `#approvals`, in Governance after Audit and access.** It lists the 100 newest requests and filters them by status on the page, so the chips can count.
- **Deleting keeps the data.** Approving a deletion carries it out at once: the status becomes Deleted, sign-ins stop working, and the schema is kept until someone purges it by hand.
- **The person who asked never decides.** Their own request says it is waiting for another Engineer. A request nobody decides within 24 hours expires.
- **A deletion can be asked for from Approvals or from the organization's row on Organizations.** A restore is asked for on Backups, because it needs a backup.

## Phase 4: controls on the admin API (17 Dec 2026)

Feature flags, Configuration, Announcements and Data requests read the Fleet admin API, support sessions on Audit and access are real, and an organization's Configuration and Flags tabs are real. That makes eighteen wired screens, and every query and mutation in the contract is used again. The screens were built against fixtures shaped like the contract and then run in a browser against the local admin API: a flag created and archived, the maintenance banner shown and taken down, an announcement drafted, published and withdrawn, a data request logged and closed, and a support session opened, used for one client lookup and closed, with the three roles and an old sign-in checked. Nothing has run against a deployed stage. The points below are assumptions until the team confirms them.

Who may do what

- **Roles mirror the API's handler map.** Viewer reads everything. Ops and Engineer write announcements, log and move data requests, and open support sessions. Only an Engineer creates, changes, overrides and archives flags, flips a fleet-wide switch, and changes a setting or an organization's own value.
- **Fresh sign-in.** Flipping a fleet-wide switch and opening a support session need a sign-in from the last 15 minutes. Closing a session and looking up a record do not, but only the person who opened the session may, and a lookup only while it is active.

Feature flags

- **What Fleet explains, the API decides.** A flag is on for an organization when an override says so, else when its ring is at or before the flag's rollout ring, else it follows the default. The list shows the API's own count of organizations with it on; an organization's Flags tab shows each flag there with the reason.
- **Archived flags on request.** The contract has no archived field, so "Show archived" reads the full list and the active keys and marks the difference. Archived flags are no longer sent to the clinic app; Fleet offers no change to one.
- **Archiving takes no reason** (the API asks for none) and says its overrides are removed. An edit sends only what changed; "Rings do not decide it" sends -1.
- **Overrides** are offered for organizations that are not deleted, need a reason, and can be set from the flag or from the organization's Flags tab.

Configuration

- **Only the settings some code reads.** In api mode the page shows the four switches and the three settings the API has: `support.maxSessionMinutes`, `sync.silentAfterHours` and `sync.behindAfterMinutes`. Their defaults and limits ship with the code. The design's other settings, consistency checks and change history are sample mode only.
- **Switch words.** A pause switch that is off reads "Paused" and is marked red; the banner reads "Showing" when on. The banner needs a message of 5 to 300 characters to go up, and its message can be changed while it is up.
- **Removing an organization's own value needs a reason**, as the API requires.
- **Device thresholds are settings.** Silent and behind are worded from `sync.silentAfterHours` and `sync.behindAfterMinutes` on Sync and queues, an organization's Devices and sync tab and Fleet overview: the organization's own value where it has one, else the fleet value. This replaces the phase 2 line about fixed thresholds of three days and one hour.

Announcements

- **Times are the viewer's own.** Start and end are picked in the viewer's time zone and sent as UTC. A draft may have none; publishing needs both, with the end ahead, and the button says why when it is off.
- **Audience.** Organizations, a ring and staff roles; empty means all. `PLATFORM_ADMIN` reads "Organization owner", following the baseline decision that the owner holds that role. The form says a role also reaches the roles above it, and that clients never see an announcement.
- **Withdraw** is offered for anything not already withdrawn, drafts and ended ones included, as the API allows. It cannot be undone.

Data requests

- **The page filters by status itself** (at most 200, newest first) so its chips can count. Overdue is the API's mark.
- **Whole days.** Received is the start of its day and due is the end of its day, in the viewer's time zone. Fleet sets no default due period: no deadline policy is decided.
- **No contact details.** The form refuses an email address or a phone number (10 or more digits) in "What it is about" and "Who asked". Names cannot be spotted, so the form asks for them not to be typed.
- **Any open status may follow any other**, as the API allows. Done and Refused close a request for good, and the form says so before sending.

Support sessions

- **Lengths offered** are 15, 30, 60, 90, 120, 180 and 240 minutes up to `support.maxSessionMinutes`, and that value itself. Only an organization with a built schema that is not deleted can be chosen.
- **A lookup** takes a record id in the API's form, checked on the form first, and shows the fields as the API returns them (dates are the database's own text). Changes name the fields touched, never values.
- **An organization's Audit tab** lists its sessions, read only. Sessions are opened, used and closed on Audit and access.

## Phase 5: commercial on the admin API (17 Dec 2026)

Subscriptions, Billing and Usage read the Fleet admin API, and an organization's Subscription and Usage tabs are real, so every tab of an organization now is. That makes twenty-one wired screens, and every query and mutation in the contract is used again. Plans and modules stays sample data: plans are future scope. The screens were built against fixtures shaped like the contract and then run in a browser against the phase 5 local admin API: a subscription set up on a test organization, an invoice numbered `UI-TEST-…` recorded (and the same number refused), its due date moved and it marked paid, usage counted again, and the three roles checked, in the cream and dark themes at three widths. Nothing has run against a deployed stage. The points below are assumptions until the team confirms them.

Who may do what

- **Roles mirror the API's handler map.** Viewer reads everything. Ops and Engineer set up, change and cancel a subscription, record an invoice, and mark one paid, void it or move its due date. None of these needs a fresh sign-in. Cancelling, voiding and moving a due date need a reason of at least 10 characters.

Money and dates

- **Amounts are paise, shown in rupees** with two decimals and Indian digit grouping, `₹4,72,000.00`, the same ₹ sign as the sample screens. They are typed in rupees (`1500`, `1,500.00`) and sent as whole paise.
- **The price is never filled in.** Nothing defaults the price per clinic, because the price is not decided; the subscription form and both pages say so. Changing a subscription starts from the price it already has.
- **Calendar days are shown as written.** The API's dates (`AWSDate`) are days with no time zone, so Fleet never shifts them by the viewer's zone. A payment date defaults to the viewer's today.

Subscriptions

- **Words.** A subscription reads Active, Cancelled, or "Trial" while its trial end is today or later (the API has no trial status). No subscription reads "No subscription".
- **Where an organization stands**, worst first: Suspended, Restricted, Overdue, "Invoice open", "Nothing open". This order is Fleet's.
- **Monthly** is the API's amount: the price times the clinics active today, before tax; a cancelled subscription counts nothing.
- **Cancelling restricts nothing.** The form says it only stops the monthly amount and that suspension is on Organizations. Setting a cancelled subscription again makes it active, as the API does.

Billing

- **The restriction follows the invoices.** Overdue days and "restricted since" are the API's. Fleet adds only the date an overdue invoice will restrict its organization (its due date plus that organization's `billing.restrictAfterDays`) and says that paying, voiding or moving the due date prevents or lifts it. A banner names every restricted organization. Moving the due date with a reason is the way to grant an extension; there is no separate waiver.
- **Filters go to the API** (organization and status). There is no paging: the API answers newest first and stops at 500 invoices without saying so.
- **After a change the standings are read again**, so a lifted restriction leaves the page at once.
- **A paid or void invoice does not change**, and the page says so.

Usage

- **Counted when asked.** The page and the tab count when they open and offer "Count again". Nothing is stored.
- **Nothing is limited.** A line says quotas are future scope with plans; the quota design stays in sample mode. SMS and WhatsApp read zero, with a line saying nothing sends them yet.
- **An organization still being set up** has nothing to count; its Usage tab says so and does not ask.

Configuration

- **Five settings.** `billing.restrictAfterDays` (16 to 120 days, 30 by default, an organization may have its own) and `drain.maxHours` (the same for every organization: a device drains until it reports a sync or for at most this long, named device or not) join the three from phase 4. They show on Configuration and an organization's Configuration tab with no new code.

## Tenancy and database

- One schema per organization, in one database, on one production instance (`pg-prod-02`, ap-south-1).
- Orgs never share tables. `clinic_id` separates clinics inside one org.
- A shared `platform` schema holds the tenant catalog and the user directory. A shared `ref` schema holds reference data that every org reads.
- The catalog records each org's schema, schema version and database, so one org can move to its own database later.
- Dev and qa run on a separate small instance.
- Requests choose the schema per transaction (`SET LOCAL search_path`) so RDS Proxy keeps sharing connections. One application role for all orgs.
- Migrations run once per schema: canary org first, ring by ring, each schema in its own transaction, backward compatible.
- Backups: instance point-in-time recovery, a cross-region copy, and a nightly dump per schema for restoring one org.

## Product

- Fleet is a React web app with its own sign-in and its own admin API. It is not part of the clinic app.
- Fleet does not alert. CloudWatch alarms and Fleet rules publish to SNS; Fleet shows state.
- Device sync is known only through a heartbeat the clinic app sends. Server queues are a separate view.
- Support access is read-only, time-boxed, needs a reason, and is visible to the org owner.
- An org is Live only when all seven go-live gates are met.
- GSTIN is captured per clinic. Plans limit seats, storage, SMS and WhatsApp; there is no API-call quota.
- Quotas are soft limits. Clinical work is never blocked.

## Subscriptions and modules (assumed in the design, not yet confirmed)

- Every org has one subscription: a plan, a cycle (monthly or annual), a state, add-ons and free grants.
- Product modules are switched on per org by its plan, a paid add-on, or a time-limited free grant. This is separate from feature flags: a clinic sees a module only when it is both paid for and rolled out.
- Payment drives the state: active, past due, read-only at day 30, suspended at day 45 after a call. Paying restores access at once.
- Turning a module off hides it and keeps its data.
- Which modules sit in which plan, and every price, are sample values.

## Billing (assumed in the design, not yet confirmed)

- Monthly invoice per org: plan price plus GST.
- A payment provider collects by UPI AutoPay or card. Bank transfer, cheque and cash are recorded by hand in Fleet.
- The accounting system issues the GST invoice and is the book of record. Fleet mirrors status.
- Unpaid invoices follow a fixed ladder: reminders at days 3 and 7, an in-app banner at 15, read-only mode at 30, and suspension at 45 only after a call to the owner. (Phase 5, as built: Fleet sends no reminders and has no banner; at `billing.restrictAfterDays`, 30 by default, the organization is restricted, never read only; suspension is a person's decision on Organizations.)
- Fleet runs compact: tighter spacing than the Clinics app, same type sizes.

## Configuration (assumed in the design, not yet confirmed)

- One Configuration page holds the fleet-wide thresholds, schedules and defaults. Other modules link to it instead of keeping their own settings screens.
- A value resolves in this order: org override, plan, fleet value, built-in default.
- Each setting is either fleet-wide or may be overridden for one org. Overrides are made on the org's Configuration tab.
- An org's settings have four sources: the org's own details set in Fleet, a fleet value (default or overridden), the plan, and the clinic owner in the clinic app. Fleet shows owner settings and does not write them.
- Modules are not settings. They follow the subscription.
- Fleet-wide switches can pause provisioning, migrations, outbound messages and imports for every org. Each flip needs MFA and a reason. (Phase 4, as built: four switches, provisioning, migrations, outbound reminders and the maintenance banner, each needing the Engineer role, a sign-in from the last 15 minutes and a reason. There is no imports switch.)
- Every number on the Configuration page is a sample default. None is a decided policy. (Phase 4: the three settings the API has are real values with built-in defaults; they are working values, not agreed policy.)
- Fleet has three themes: cream, light and dark. The choice is per person.
- Dark is a deep bluish black ("midnight"). Warm charcoal, slate, forest green, dim grey and deep green were tried and dropped.
- Fleet's cream theme is slightly darker than the Clinics app palette so small text passes 4.5:1 contrast: muted text #8a7e72 became #625a51, terracotta fills #b8694a became #ad6346, and terracotta text uses a new darker ink #854c36. The Clinics app has the same contrast shortfall and has not been changed.
- The side menu is two-level (section strip plus page panel). Grouped, folded and icon-only menus were tried and dropped.
- Fleet works down to phone width. Under 700px the sections move to a bottom bar and wide tables scroll inside their cards.

## Open

- A separate database role per org schema is not decided. It would tighten isolation but split the connection pool.
- Multi-AZ is deferred until an hour of sync downtime is unacceptable.
- Which payment provider and which accounting system. Annual plans, proration and refunds are not designed.
