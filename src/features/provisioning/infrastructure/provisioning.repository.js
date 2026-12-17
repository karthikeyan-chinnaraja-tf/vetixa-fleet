// provisioning.repository.js — building new organizations: the build, the go-live gates, the owner's invite and
// going live. The admin API in api mode; provisioning.sample.js in sample mode.
import {adminApi, isSampleMode} from "../../../shared/infrastructure/adminApi.js";
import {loadOrganizations, mapOrganization, ORGANIZATION_FIELDS} from "../../../shared/infrastructure/organizationsDirectory.js";
import {loadOperations, mapOperation, OPERATION_FIELDS} from "../../../shared/infrastructure/operations.js";
import {sampleProvisioning} from "./provisioning.sample.js";

const PROVISIONING_FIELDS = `organization { ${ORGANIZATION_FIELDS} } operation { ${OPERATION_FIELDS} } filesTotal gates { id label required passed detail } canGoLive`;
export const PROVISIONING_QUERY = `query FleetProvisioning($organizationId: ID!) { provisioning(organizationId: $organizationId) { ${PROVISIONING_FIELDS} } }`;
export const PROVISION = `mutation FleetProvision($input: FleetProvisionInput!) { provisionOrganization(input: $input) { ${PROVISIONING_FIELDS} } }`;
export const RETRY_PROVISIONING = `mutation FleetRetryProvisioning($organizationId: ID!) { retryProvisioning(organizationId: $organizationId) { ${PROVISIONING_FIELDS} } }`;
export const INVITE_OWNER = "mutation FleetInviteOwner($organizationId: ID!) { inviteOrganizationOwner(organizationId: $organizationId) { organizationId email temporaryPassword } }";
export const MARK_LIVE = `mutation FleetMarkLive($organizationId: ID!) { markOrganizationLive(organizationId: $organizationId) { ${ORGANIZATION_FIELDS} } }`;

export const mapGate = g => ({id: g.id, label: g.label, required: g.required === true, passed: g.passed === true, detail: g.detail || ""});

export const mapProvisioning = p => ({
  organization: mapOrganization(p.organization),
  operation: p.operation ? mapOperation(p.operation) : null,
  filesTotal: p.filesTotal,
  gates: p.gates.map(mapGate),
  canGoLive: p.canGoLive === true,
});

// What the form holds, as the API takes it: trimmed, the email in lower case, the ring as a number.
export function toProvisionInput(form) {
  const input = {name: form.name.trim(), code: form.code.trim(), ownerName: form.ownerName.trim(), ownerEmail: form.ownerEmail.trim().toLowerCase()};
  if (form.ring !== "" && form.ring != null) input.ring = Number(form.ring);
  return input;
}

export const provisioningRepository = {
  load: async () => (isSampleMode() ? sampleProvisioning() : {source: "api", orgs: await loadOrganizations()}),
  provisioning: async organizationId => mapProvisioning((await adminApi.query(PROVISIONING_QUERY, {organizationId})).provisioning),
  operations: (filter, cursor) => loadOperations(filter, cursor),
  provision: async form => mapProvisioning((await adminApi.query(PROVISION, {input: toProvisionInput(form)})).provisionOrganization),
  retry: async organizationId => mapProvisioning((await adminApi.query(RETRY_PROVISIONING, {organizationId})).retryProvisioning),
  inviteOwner: async organizationId => {
    const invite = (await adminApi.query(INVITE_OWNER, {organizationId})).inviteOrganizationOwner;
    return {organizationId: invite.organizationId, email: invite.email, password: invite.temporaryPassword};
  },
  markLive: async organizationId => mapOrganization((await adminApi.query(MARK_LIVE, {organizationId})).markOrganizationLive),
};
