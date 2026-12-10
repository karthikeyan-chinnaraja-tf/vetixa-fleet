// adminApi.js — the one client for the Fleet admin API (GraphQL over fetch). No client library.
// Repositories call adminApi.query(); nothing else in the app talks to the network for data.

// kind: "network" (no answer), "http" (an answer that is not GraphQL) or "api" (the API refused or failed).
export class AdminApiError extends Error {
  constructor({kind, code, message, details, requestId, status}) {
    super(message);
    this.name = "AdminApiError";
    this.kind = kind;
    this.code = code || (kind === "network" ? "NETWORK" : "INTERNAL");
    this.details = details == null ? null : details;
    this.requestId = requestId || null;
    this.status = status || null;
  }
}

// The backend reports a failure as a GraphQL error whose message is a JSON string.
export function parseGraphQLError(error) {
  const raw = error && typeof error.message === "string" ? error.message : "";
  try {
    const body = JSON.parse(raw);
    if (body && typeof body === "object" && typeof body.code === "string") {
      return new AdminApiError({kind: "api", code: body.code, message: body.message || body.code, details: body.details, requestId: body.requestId});
    }
  } catch (e) { /* not JSON: use the raw message */ }
  return new AdminApiError({kind: "api", code: "INTERNAL", message: raw || "The admin API reported an error"});
}

// AWSJSON travels as a JSON-encoded string in both directions.
export const toAwsJson = value => JSON.stringify(value == null ? {} : value);
export function fromAwsJson(value) {
  if (value == null || value === "") return null;
  if (typeof value !== "string") return value;
  try { return JSON.parse(value); } catch (e) { return null; }
}

export const isUnauthenticated = error => !!error && (error.code === "UNAUTHENTICATED" || error.status === 401);
export const isForbidden = error => !!error && (error.code === "FORBIDDEN" || error.status === 403);

// getAuthHeaders may be async and may throw an AdminApiError (for example when the token has expired).
export function createAdminApi({apiUrl, getAuthHeaders, fetchImpl, onUnauthenticated}) {
  async function query(document, variables = {}) {
    let res;
    let error = null;
    try {
      const headers = {"content-type": "application/json", ...(await getAuthHeaders())};
      res = await fetchImpl(apiUrl, {method: "POST", headers, body: JSON.stringify({query: document, variables})});
    } catch (e) {
      error = e instanceof AdminApiError ? e : new AdminApiError({kind: "network", message: "Fleet could not reach the admin API. Check the connection and try again."});
    }
    let body = null;
    if (!error) {
      try { body = await res.json(); } catch (e) { body = null; }
      if (body && Array.isArray(body.errors) && body.errors.length) {
        error = parseGraphQLError(body.errors[0]);
        error.status = res.status;
      } else if (!res.ok || !body || body.data == null) {
        error = new AdminApiError({
          kind: "http", status: res.status,
          code: res.status === 401 ? "UNAUTHENTICATED" : res.status === 403 ? "FORBIDDEN" : "INTERNAL",
          message: `The admin API answered ${res.status} without data`,
        });
      }
    }
    if (error) {
      if (isUnauthenticated(error) && onUnauthenticated) onUnauthenticated(error);
      throw error;
    }
    return body.data;
  }
  return {query};
}

// ---- The app's own instance. Sample mode until the session configures it. ----
let instance = null;

export const adminApi = {
  query: (document, variables) => {
    if (!instance) return Promise.reject(new AdminApiError({kind: "network", message: "Fleet is in sample mode and has no admin API"}));
    return instance.query(document, variables);
  },
};

export function configureAdminApi(options) {
  instance = options ? createAdminApi(options) : null;
}

export const isSampleMode = () => instance === null;
