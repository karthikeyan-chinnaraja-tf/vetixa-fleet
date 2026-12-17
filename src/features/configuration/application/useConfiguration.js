// useConfiguration.js — the page's use cases: where it starts, the switches, the settings and the changes an Engineer
// makes; and, in sample mode, the design's settings with editing one value at a time.
import React from "react";
import {useRemote} from "../../../shared/application/useRemote.js";
import {useAction} from "../../../shared/application/useAction.js";
import {usePermissions} from "../../../shared/application/permissions.js";
import {configurationRepository} from "../infrastructure/configuration.repository.js";
import {summarize, applyFilter, validate, crossChecks, valuesByKey, replaceSwitch, replaceSetting} from "../domain/configuration.rules.js";

export const useConfiguration = () => useRemote(() => configurationRepository.load(), []);
export const useSwitches = () => useRemote(() => configurationRepository.switches(), []);
export const useSettings = () => useRemote(() => configurationRepository.settings(), []);
export const useConfigPermissions = usePermissions;

export const useSetSwitch = remote => useAction((key, enabled, reason, message) => configurationRepository.setSwitch(key, enabled, reason, message), w => remote.update(list => replaceSwitch(list, w)));
const settingShown = remote => s => remote.update(list => replaceSetting(list, s));
export const useSetSetting = remote => useAction((key, value, reason) => configurationRepository.setSetting(key, value, reason), settingShown(remote));
export const useSettingOverride = remote => useAction((key, organizationId, value, reason) => configurationRepository.setOverride(key, organizationId, value, reason), settingShown(remote));

// Sample mode only: the design's settings, the filter, and editing one value at a time. Nothing is saved.
export function useSampleConfiguration(data) {
  const [groups, setGroups] = React.useState(data.GROUPS);
  const [switches, setSwitches] = React.useState(data.SWITCHES);
  const [filter, setFilter] = React.useState("all");
  const [editing, setEditing] = React.useState(null); // {key, draft}

  const summary = summarize(groups, data.OVERRIDES);
  const shown = applyFilter(groups, filter);
  const checks = crossChecks(valuesByKey(groups));

  const find = key => groups.flatMap(g => g.items).find(s => s.key === key);
  const error = editing ? validate(find(editing.key), editing.draft) : null;

  const setValue = (key, value) => setGroups(gs => gs.map(g => ({
    ...g, items: g.items.map(s => (s.key === key ? {...s, value} : s)),
  })));

  return {
    ...data, groups: shown, summary, checks, switches, filter, setFilter, editing, error,
    startEdit: s => setEditing({key: s.key, draft: s.value}),
    changeDraft: draft => setEditing(e => ({...e, draft})),
    cancelEdit: () => setEditing(null),
    saveEdit: () => { if (!error) { setValue(editing.key, String(editing.draft).trim()); setEditing(null); } },
    resetSetting: s => setValue(s.key, s.def),
    toggleSwitch: id => setSwitches(ss => ss.map(s => (s.id === id ? {...s, on: !s.on} : s))),
  };
}
