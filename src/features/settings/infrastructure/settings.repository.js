// settings.repository.js — the signed-in person, their console preferences, and the team.
// The admin API in api mode. In sample mode nothing is saved anywhere: choices live on the page.
import {adminApi, isSampleMode, toAwsJson} from "../../../shared/infrastructure/adminApi.js";
import {mapMe} from "../../../shared/infrastructure/me.repository.js";
import {TEAM_FIELDS, mapTeamMember, SAMPLE_TEAM} from "../../../shared/infrastructure/fleetTeam.js";
import {SAMPLE_CARDS} from "./settings.sample.js";

const ME_FIELDS = "id email displayName role stage preferences";
export const SETTINGS_QUERY = `query FleetSettings { me { ${ME_FIELDS} } team { ${TEAM_FIELDS} } }`;
export const SAVE_PREFERENCES = `mutation FleetSavePreferences($preferences: AWSJSON!) { savePreferences(preferences: $preferences) { ${ME_FIELDS} } }`;

export const mapSettings = (data, source = "api") => ({source, me: mapMe(data.me), team: data.team.map(mapTeamMember), sampleCards: SAMPLE_CARDS});

const SAMPLE_ME = {id: "st-1", email: "r.kulkarni@ops", displayName: "R. Kulkarni", role: "ENGINEER", stage: "", preferences: null};

export const settingsRepository = {
  load: async () => (isSampleMode()
    ? mapSettings({me: SAMPLE_ME, team: SAMPLE_TEAM}, "sample")
    : mapSettings(await adminApi.query(SETTINGS_QUERY))),
  // Sends the whole preferences object; the server stores it as given and returns the person.
  savePreferences: async preferences => {
    if (isSampleMode()) return mapMe({...SAMPLE_ME, preferences: toAwsJson(preferences)});
    return mapMe((await adminApi.query(SAVE_PREFERENCES, {preferences: toAwsJson(preferences)})).savePreferences);
  },
};
