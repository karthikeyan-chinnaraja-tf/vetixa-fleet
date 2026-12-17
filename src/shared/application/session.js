// session.js — who is using Fleet and against what: sample mode, or a signed-in person on one backend stage.
// status: booting, invalid (bad config.json), signedOut, denied, unreachable or ready.
import React from "react";
import {loadConfig} from "../infrastructure/config.js";
import {configureAdminApi, isUnauthenticated, isForbidden} from "../infrastructure/adminApi.js";
import {meRepository} from "../infrastructure/me.repository.js";
import {createAuth} from "../auth/auth.js";

// The person the design prototype shows. Used only in sample mode.
const SAMPLE_ME = {id: "sample", email: "r.kulkarni@ops", displayName: "R. Kulkarni", role: "ENGINEER", stage: null, preferences: {}};
const SAMPLE = {status: "ready", mode: "sample", config: null, me: SAMPLE_ME, problem: null, canSignOut: false};

let state = SAMPLE;
let auth = null;
const listeners = new Set();

function set(patch) {
  state = {...state, ...patch};
  listeners.forEach(fn => fn());
}
const subscribe = fn => { listeners.add(fn); return () => listeners.delete(fn); };

export const getSession = () => state;
export const useSession = () => React.useSyncExternalStore(subscribe, getSession, getSession);

// A token the API stops accepting after sign-in sends the person back to the sign-in screen.
function onUnauthenticated() {
  if (state.status !== "ready") return;
  if (auth && auth.mode === "cognito") {
    auth.forget();
    set({status: "signedOut", me: null, problem: "Your sign-in has expired. Sign in again."});
  } else {
    set({status: "denied", me: null, problem: "The admin API no longer accepts this local sign-in."});
  }
}

async function loadMe() {
  set({status: "booting", problem: null});
  try {
    set({status: "ready", me: await meRepository.load()});
  } catch (e) {
    set({status: isUnauthenticated(e) || isForbidden(e) ? "denied" : "unreachable", me: null, problem: e.message});
  }
}

// env: {fetchImpl, location, history, cryptoImpl, configUrl}. Resolves when the first screen is known.
export async function startSession(env) {
  set({status: "booting", me: null, problem: null});
  const loaded = await loadConfig(env.fetchImpl, env.configUrl);
  if (loaded.mode === "sample") return enterSampleMode();
  if (loaded.mode === "invalid") { configureAdminApi(null); set({status: "invalid", mode: "sample", config: null, problem: loaded.reason}); return; }
  auth = createAuth(loaded.config.auth, env);
  configureAdminApi({apiUrl: loaded.config.apiUrl, fetchImpl: env.fetchImpl, getAuthHeaders: auth.headers, onUnauthenticated});
  // mode and config change together: nothing ever sees api mode without a config.
  set({mode: "api", config: loaded.config, canSignOut: auth.canSignOut});
  const started = await auth.start();
  if (!started.signedIn) { set({status: "signedOut", problem: started.problem || null}); return; }
  await loadMe();
}

export function enterSampleMode() {
  auth = null;
  configureAdminApi(null);
  set(SAMPLE);
}

export const retrySession = () => loadMe();
export const signIn = () => (auth ? auth.signIn() : Promise.resolve());
export const signOut = () => { if (auth) auth.signOut(); };

// After the person's own record changes (saved preferences), so the shell and the pages agree.
export const rememberMe = me => set({me});
