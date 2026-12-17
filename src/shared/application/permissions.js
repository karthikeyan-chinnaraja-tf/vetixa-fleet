// permissions.js — what the signed-in person may change. Sample mode changes nothing, so it allows nothing.
import {useSession} from "./session.js";
import {canDo} from "../domain/fleetRoles.js";

export function usePermissions() {
  const session = useSession();
  const role = session.me ? session.me.role : null;
  const live = session.mode === "api" && session.status === "ready";
  return {role, api: live, email: session.me ? session.me.email : null, can: action => live && canDo(role, action)};
}
