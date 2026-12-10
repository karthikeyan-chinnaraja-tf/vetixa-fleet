// useConfiguration.js — the page's use case: settings, the filter, and editing one value at a time.
import React from "react";
import {configurationRepository} from "../infrastructure/configuration.repository.js";
import {summarize, applyFilter, validate, crossChecks, valuesByKey} from "../domain/configuration.rules.js";

export function useConfiguration() {
  const data = React.useMemo(() => configurationRepository.load(), []);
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
