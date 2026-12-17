// Route table. One page per feature; the page is the feature's only public surface.
import React from "react";
import {useRoute} from "../shared/ui/router.jsx";
import OverviewPage from "../features/overview/ui/OverviewPage.jsx";
import OrganizationsPage from "../features/organizations/ui/OrganizationsPage.jsx";
import OrgDetailPage from "../features/org-detail/ui/OrgDetailPage.jsx";
import ProvisioningPage from "../features/provisioning/ui/ProvisioningPage.jsx";
import HealthPage from "../features/health/ui/HealthPage.jsx";
import SyncPage from "../features/sync/ui/SyncPage.jsx";
import IncidentsPage from "../features/incidents/ui/IncidentsPage.jsx";
import ReleasesPage from "../features/releases/ui/ReleasesPage.jsx";
import BackupsPage from "../features/backups/ui/BackupsPage.jsx";
import ReferenceDataPage from "../features/reference-data/ui/ReferenceDataPage.jsx";
import FlagsPage from "../features/flags/ui/FlagsPage.jsx";
import UsagePage from "../features/usage/ui/UsagePage.jsx";
import BillingPage from "../features/billing/ui/BillingPage.jsx";
import SubscriptionsPage from "../features/subscriptions/ui/SubscriptionsPage.jsx";
import PlansPage from "../features/plans/ui/PlansPage.jsx";
import AuditPage from "../features/audit/ui/AuditPage.jsx";
import ApprovalsPage from "../features/approvals/ui/ApprovalsPage.jsx";
import SettingsPage from "../features/settings/ui/SettingsPage.jsx";
import ConfigurationPage from "../features/configuration/ui/ConfigurationPage.jsx";
import AnnouncementsPage from "../features/announcements/ui/AnnouncementsPage.jsx";
import JobsPage from "../features/jobs/ui/JobsPage.jsx";
import AppReleasesPage from "../features/app-releases/ui/AppReleasesPage.jsx";
import DataImportPage from "../features/data-import/ui/DataImportPage.jsx";
import MessagesPage from "../features/messages/ui/MessagesPage.jsx";
import AwsCostPage from "../features/aws-cost/ui/AwsCostPage.jsx";
import DataRequestsPage from "../features/data-requests/ui/DataRequestsPage.jsx";
import SecurityEventsPage from "../features/security-events/ui/SecurityEventsPage.jsx";
import SupportInboxPage from "../features/support-inbox/ui/SupportInboxPage.jsx";
import AdoptionPage from "../features/adoption/ui/AdoptionPage.jsx";

// Route names are plain words: the artifact host only passes a simple #name through.
const ROUTES = {
  "overview": OverviewPage,
  "organizations": OrganizationsPage,
  "provisioning": ProvisioningPage,
  "health": HealthPage,
  "sync": SyncPage,
  "incidents": IncidentsPage,
  "releases": ReleasesPage,
  "backups": BackupsPage,
  "reference-data": ReferenceDataPage,
  "flags": FlagsPage,
  "usage": UsagePage,
  "billing": BillingPage,
  "subscriptions": SubscriptionsPage,
  "plans": PlansPage,
  "audit": AuditPage,
  "approvals": ApprovalsPage,
  "console-settings": SettingsPage,
  "configuration": ConfigurationPage,
  "announcements": AnnouncementsPage,
  "jobs": JobsPage,
  "app-releases": AppReleasesPage,
  "data-import": DataImportPage,
  "messages": MessagesPage,
  "aws-cost": AwsCostPage,
  "data-requests": DataRequestsPage,
  "security-events": SecurityEventsPage,
  "support-inbox": SupportInboxPage,
  "adoption": AdoptionPage,
};

export const ORG_TABS = ["overview", "clinics", "sync", "subscription", "config", "flags", "usage", "audit"];

// An organization's pages: #org-<slug> and #org-<slug>-<tab>. The slug is the organization's code as one plain word.
export const orgRouteNames = slug => ORG_TABS.map(t => (t === "overview" ? `org-${slug}` : `org-${slug}-${t}`));

// Every route that works in sample mode. The checks walk this list.
export const ROUTE_NAMES = [...Object.keys(ROUTES), ...orgRouteNames("harborview")];

export function App({initialRoute}) {
  const route = useRoute(initialRoute);
  const org = /^org-([a-z0-9]+)(?:-([a-z]+))?$/.exec(route);
  if (org) return <OrgDetailPage orgKey={org[1]} tab={ORG_TABS.includes(org[2]) ? org[2] : "overview"}/>;
  const Page = ROUTES[route] || OverviewPage;
  return <Page/>;
}
