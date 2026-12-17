// withFixtureApi.js — points the app's admin API client at the fixture API for one test.
import {readFileSync} from "node:fs";
import {configureAdminApi} from "../../src/shared/infrastructure/adminApi.js";
import {createFixtureApi, LOCAL_CONFIG} from "./fixtureApi.js";

export const SDL = readFileSync(new URL("../fixtures/fleet.schema.gql", import.meta.url), "utf8");

export function useFixtureApi(options) {
  const api = createFixtureApi(SDL, options);
  configureAdminApi({apiUrl: LOCAL_CONFIG.apiUrl, fetchImpl: api.fetch, getAuthHeaders: () => ({"x-local-fleet-sub": LOCAL_CONFIG.auth.localSub})});
  return api;
}
export const useSampleMode = () => configureAdminApi(null);
