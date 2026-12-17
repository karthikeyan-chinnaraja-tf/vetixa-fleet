// useRemote.js — loads something a page needs and says where the load stands.
//   useRemote(loader, deps)        one value:  {status, data, error, reload, update}
//   usePaged(loadPage, deps)       a cursor-paged list: {status, items, error, hasMore, loadingMore, moreError, loadMore, reload}
//   useLastReady(remote)           what a remote last loaded, kept while it loads again
// status is "loading", "error" or "ready". The reducers are plain functions so they can be tested without a DOM.
import React from "react";

export const REMOTE_START = {status: "loading", data: null, error: null};

export function remoteReducer(state, action) {
  switch (action.type) {
    case "load": return {status: "loading", data: null, error: null};
    case "ready": return {status: "ready", data: action.data, error: null};
    case "fail": return {status: "error", data: null, error: action.error};
    case "update": return state.status === "ready" ? {...state, data: action.fn(state.data)} : state;
    default: return state;
  }
}

export function useRemote(loader, deps = []) {
  const [state, dispatch] = React.useReducer(remoteReducer, REMOTE_START);
  const [attempt, setAttempt] = React.useState(0);
  React.useEffect(() => {
    let current = true;
    dispatch({type: "load"});
    Promise.resolve().then(loader).then(
      data => { if (current) dispatch({type: "ready", data}); },
      error => { if (current) dispatch({type: "fail", error}); },
    );
    return () => { current = false; };
  }, [...deps, attempt]);
  const reload = React.useCallback(() => setAttempt(n => n + 1), []);
  // Replaces what is shown after a change the API answered, without loading the page again.
  const update = React.useCallback(fn => dispatch({type: "update", fn}), []);
  return {...state, reload, update};
}

export const PAGED_START = {status: "loading", items: [], cursor: null, error: null, loadingMore: false, moreError: null};

export function pagedReducer(state, action) {
  switch (action.type) {
    case "load": return PAGED_START;
    case "ready": return {...PAGED_START, status: "ready", items: action.page.items, cursor: action.page.nextCursor || null};
    case "fail": return {...PAGED_START, status: "error", error: action.error};
    case "more": return state.status === "ready" && state.cursor && !state.loadingMore ? {...state, loadingMore: true, moreError: null} : state;
    case "moreReady": return {...state, loadingMore: false, items: [...state.items, ...action.page.items], cursor: action.page.nextCursor || null};
    case "moreFail": return {...state, loadingMore: false, moreError: action.error};
    default: return state;
  }
}

// loadPage(cursor) resolves to {items, nextCursor}. A failed "load more" keeps the rows already shown.
export function usePaged(loadPage, deps = []) {
  const [state, dispatch] = React.useReducer(pagedReducer, PAGED_START);
  const [attempt, setAttempt] = React.useState(0);
  const run = React.useRef(0);
  React.useEffect(() => {
    const mine = ++run.current;
    dispatch({type: "load"});
    Promise.resolve().then(() => loadPage(null)).then(
      page => { if (run.current === mine) dispatch({type: "ready", page}); },
      error => { if (run.current === mine) dispatch({type: "fail", error}); },
    );
    return () => { if (run.current === mine) run.current++; };
  }, [...deps, attempt]);
  const loadMore = () => {
    if (state.status !== "ready" || !state.cursor || state.loadingMore) return;
    const mine = run.current;
    dispatch({type: "more"});
    Promise.resolve().then(() => loadPage(state.cursor)).then(
      page => { if (run.current === mine) dispatch({type: "moreReady", page}); },
      error => { if (run.current === mine) dispatch({type: "moreFail", error}); },
    );
  };
  const reload = React.useCallback(() => setAttempt(n => n + 1), []);
  return {status: state.status, items: state.items, error: state.error, hasMore: !!state.cursor, loadingMore: state.loadingMore, moreError: state.moreError, loadMore, reload};
}

// Kept while the remote loads again, so a form that reads it is not cleared by a reload.
export function useLastReady(remote) {
  const last = React.useRef(null);
  if (remote.status === "ready") last.current = remote.data;
  return last.current;
}
