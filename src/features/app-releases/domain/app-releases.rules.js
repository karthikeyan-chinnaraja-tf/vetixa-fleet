// app-releases.rules.js — states of a clinic app release. No React, no data access.
export const RELEASE_STATE = {
  current: {label: "Current", tone: "ok"},
  rolling: {label: "Rolling out", tone: "info"},
  superseded: {label: "Superseded", tone: "idle"},
  withdrawn: {label: "Withdrawn", tone: "crit"},
};

export const canPromote = release => release.channel === "Beta" && release.state === "rolling";
