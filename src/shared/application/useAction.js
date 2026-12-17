// useAction.js — one change sent to the admin API, and where it stands: idle, running, done or error.
// The reducer is a plain function so it can be tested without a DOM.
import React from "react";

export const ACTION_START = {status: "idle", error: null, result: null};

export function actionReducer(state, action) {
  switch (action.type) {
    case "run": return state.status === "running" ? state : {status: "running", error: null, result: null};
    case "done": return {status: "done", error: null, result: action.result};
    case "fail": return {status: "error", error: action.error, result: null};
    case "reset": return ACTION_START;
    default: return state;
  }
}

// perform(...args) returns a promise. onDone(result) runs once the API has accepted the change.
export function useAction(perform, onDone) {
  const [state, dispatch] = React.useReducer(actionReducer, ACTION_START);
  const mounted = React.useRef(true);
  const busy = React.useRef(false);
  React.useEffect(() => () => { mounted.current = false; }, []);
  const run = (...args) => {
    if (busy.current) return;
    busy.current = true;
    dispatch({type: "run"});
    Promise.resolve().then(() => perform(...args)).then(
      result => { busy.current = false; if (mounted.current) dispatch({type: "done", result}); if (onDone) onDone(result); },
      error => { busy.current = false; if (mounted.current) dispatch({type: "fail", error}); },
    );
  };
  const reset = React.useCallback(() => dispatch({type: "reset"}), []);
  return {...state, run, reset};
}
