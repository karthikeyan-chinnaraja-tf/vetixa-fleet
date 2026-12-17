// useFlags.js — the page's use cases: the flags (archived ones on request), the organizations to override for,
// the changes an Engineer makes, and the sample page's headline numbers.
import {useRemote} from "../../../shared/application/useRemote.js";
import {useAction} from "../../../shared/application/useAction.js";
import {usePermissions} from "../../../shared/application/permissions.js";
import {flagsRepository} from "../infrastructure/flags.repository.js";
import {flagStatus, flagFilters, rolloutPct, replaceFlag} from "../domain/flags.rules.js";

export const useFlags = includeArchived => useRemote(() => flagsRepository.load(includeArchived), [includeArchived]);
export const useFlagOrganizations = () => useRemote(() => flagsRepository.organizations(), []);
export const useFlagPermissions = usePermissions;

// The answer replaces the flag on screen; an archived flag leaves the list unless archived flags are shown.
const shown = remote => flag => remote.update(page => ({
  ...page,
  flags: flag.archived && !page.includeArchived ? page.flags.filter(f => f.key !== flag.key) : replaceFlag(page.flags, flag),
}));
export const useCreateFlag = remote => useAction(input => flagsRepository.create(input), shown(remote));
export const useUpdateFlag = remote => useAction((key, change) => flagsRepository.update(key, change), shown(remote));
export const useArchiveFlag = remote => useAction(key => flagsRepository.archive(key), shown(remote));
export const useFlagOverride = remote => useAction((key, organizationId, enabled, reason) => flagsRepository.override(key, organizationId, enabled, reason), shown(remote));

// Sample mode only: the design's flags with their status, the filter sets and the headline numbers.
export function sampleFlagsView({FLAG_LIST, FLAG_DETAIL}) {
  const flags = FLAG_LIST.map(f => ({...f, status: flagStatus(f), pct: rolloutPct(f)}));
  const sets = flagFilters(flags);
  const kpis = [
    {label: "Flags", value: String(flags.length), sub: "2 kill switches", tone: "idle"},
    {label: "Rolling out", value: String(sets.rolling.length), sub: "on for some orgs", tone: "info"},
    {label: "Org overrides", value: String(flags.reduce((a, f) => a + f.overrides, 0)), sub: `on ${sets.overrides.length} flags`, tone: "idle"},
    {label: "Stale", value: String(sets.stale.length), sub: "on for all for months · remove from code", tone: sets.stale.length ? "warn" : "ok"},
  ];
  return {flags, sets, kpis, detail: FLAG_DETAIL};
}
