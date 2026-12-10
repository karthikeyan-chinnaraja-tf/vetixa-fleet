// me.repository.js — the signed-in person and their console preferences.
import {adminApi, toAwsJson, fromAwsJson} from "./adminApi.js";

const FIELDS = "id email displayName role stage preferences";
export const ME_QUERY = `query FleetMe { me { ${FIELDS} } }`;
export const SAVE_PREFERENCES = `mutation FleetSavePreferences($preferences: AWSJSON!) { savePreferences(preferences: $preferences) { ${FIELDS} } }`;

export function mapMe(me) {
  const preferences = fromAwsJson(me.preferences);
  return {
    id: me.id, email: me.email, displayName: me.displayName || me.email, role: me.role, stage: me.stage,
    preferences: preferences && typeof preferences === "object" && !Array.isArray(preferences) ? preferences : {},
  };
}

export const meRepository = {
  load: async () => mapMe((await adminApi.query(ME_QUERY)).me),
  savePreferences: async preferences =>
    mapMe((await adminApi.query(SAVE_PREFERENCES, {preferences: toAwsJson(preferences)})).savePreferences),
};
