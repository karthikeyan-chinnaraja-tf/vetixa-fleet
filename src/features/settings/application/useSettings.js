// useSettings.js — the page's use cases: load the person and the team, and save the person's preferences.
import React from "react";
import {useRemote} from "../../../shared/application/useRemote.js";
import {rememberMe, getSession, useSession, signOut} from "../../../shared/application/session.js";
import {environmentFor} from "../../../shared/infrastructure/config.js";
import {settingsRepository} from "../infrastructure/settings.repository.js";
import {resolvePreferences} from "../domain/settings.rules.js";

export function useSettings() {
  return useRemote(() => settingsRepository.load(), []);
}

// What the page says about the sign-in and the deployment. `environment` is null in sample mode.
export function useAccount() {
  const session = useSession();
  const config = session.config;
  return {
    canSignOut: session.canSignOut,
    signOut,
    environment: config ? {
      ...environmentFor(config, session.me && session.me.stage),
      apiUrl: config.apiUrl,
      hostedSignIn: config.auth.mode === "cognito",
    } : null,
  };
}

// saving is "idle", "saving", "saved" or "error". A failed save keeps the choice on screen so it can be retried.
export function usePreferences(stored) {
  const [prefs, setPrefs] = React.useState(() => resolvePreferences(stored));
  const [saving, setSaving] = React.useState({status: "idle", error: null});
  const latest = React.useRef(0);
  const save = next => {
    const mine = ++latest.current;
    setSaving({status: "saving", error: null});
    settingsRepository.savePreferences(next).then(
      me => {
        if (getSession().mode === "api") rememberMe(me);
        if (latest.current === mine) setSaving({status: "saved", error: null});
      },
      error => { if (latest.current === mine) setSaving({status: "error", error}); },
    );
  };
  const choose = (id, value) => {
    const next = {...prefs, [id]: value};
    setPrefs(next);
    save(next);
  };
  return {prefs, saving, choose, retry: () => save(prefs)};
}
