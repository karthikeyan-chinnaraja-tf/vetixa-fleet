# Fleet — decisions as of 10 Dec 2026

Replaces the 8 Dec decisions doc where the two differ.

## Design baseline 1.0 (10 Dec 2026)

This is the agreed design: 35 routes, three themes (cream, light, midnight dark), a two-level side menu, and layouts for wide, mid and narrow windows. Changes after this point are changes to an agreed design and should be noted here.

Still to be decided by the team, none of which changes the screens' structure:

- Real plan limits, which modules sit in which plan, and prices.
- The numbers on the Configuration page (every one is a sample default).
- Payment provider, accounting system and GST treatment.
- Whether Support inbox and Adoption are built; both are sample pages.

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
- Unpaid invoices follow a fixed ladder: reminders at days 3 and 7, an in-app banner at 15, read-only mode at 30, and suspension at 45 only after a call to the owner.
- Fleet runs compact: tighter spacing than the Clinics app, same type sizes.

## Configuration (assumed in the design, not yet confirmed)

- One Configuration page holds the fleet-wide thresholds, schedules and defaults. Other modules link to it instead of keeping their own settings screens.
- A value resolves in this order: org override, plan, fleet value, built-in default.
- Each setting is either fleet-wide or may be overridden for one org. Overrides are made on the org's Configuration tab.
- An org's settings have four sources: the org's own details set in Fleet, a fleet value (default or overridden), the plan, and the clinic owner in the clinic app. Fleet shows owner settings and does not write them.
- Modules are not settings. They follow the subscription.
- Fleet-wide switches can pause provisioning, migrations, outbound messages and imports for every org. Each flip needs MFA and a reason.
- Every number on the Configuration page is a sample default. None is a decided policy.
- Fleet has three themes: cream, light and dark. The choice is per person.
- Dark is a deep bluish black ("midnight"). Warm charcoal, slate, forest green, dim grey and deep green were tried and dropped.
- Fleet's cream theme is slightly darker than the Clinics app palette so small text passes 4.5:1 contrast: muted text #8a7e72 became #625a51, terracotta fills #b8694a became #ad6346, and terracotta text uses a new darker ink #854c36. The Clinics app has the same contrast shortfall and has not been changed.
- The side menu is two-level (section strip plus page panel). Grouped, folded and icon-only menus were tried and dropped.
- Fleet works down to phone width. Under 700px the sections move to a bottom bar and wide tables scroll inside their cards.

## Open

- A separate database role per org schema is not decided. It would tighten isolation but split the connection pool.
- Multi-AZ is deferred until an hour of sync downtime is unacceptable.
- Which payment provider and which accounting system. Annual plans, proration and refunds are not designed.
