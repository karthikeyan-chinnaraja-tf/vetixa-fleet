// useReleases.js — the page's use cases: schema versions and rings, the migrations queued, and running a ring.
import {useRemote, usePaged} from "../../../shared/application/useRemote.js";
import {useAction} from "../../../shared/application/useAction.js";
import {usePermissions} from "../../../shared/application/permissions.js";
import {releasesRepository} from "../infrastructure/releases.repository.js";

export const useReleases = () => useRemote(() => releasesRepository.load(), []);
export const useMigrationOperations = () => usePaged(cursor => releasesRepository.operations(cursor), []);
export const useMigrationPermissions = () => usePermissions().can;
export const useRunRing = onDone => useAction((ring, reason) => releasesRepository.runRing(ring, reason), onDone);

// After a ring is queued: read the migrations again without leaving the page. If that read fails, the last answer stays.
export const useRefreshMigrations = remote => () => releasesRepository.load().then(m => remote.update(() => m), () => {});
