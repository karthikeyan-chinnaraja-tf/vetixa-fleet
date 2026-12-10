// health.repository.js — mock adapter. In production the infra numbers are read from CloudWatch.
import {ORGS, SERVICES} from "../../../shared/infrastructure/mockAdminApi.js";

const SLOS = [
  {id: "api-availability", name: "API availability", detail: "AppSync requests answered without a server error", target: 99.9, actual: 99.94, burn: "0.6x"},
  {id: "sync-push", name: "Sync push success", detail: "Device pushes accepted on the first try", target: 99.5, actual: 98.9, burn: "2.2x"},
  {id: "api-latency", name: "API latency", detail: "Five-minute windows with p95 under 400 ms", target: 95, actual: 97.2, burn: "0.6x"},
  {id: "notify", name: "Notification delivery", detail: "Messages handed to the provider within 5 min", target: 99, actual: 96.8, burn: "3.2x"},
  {id: "provision", name: "Provisioning time", detail: "A new org is ready in under 2 min", target: 95, actual: 100, burn: "0x"},
];

const DATABASE = [
  ["CPU", "41%"], ["Connections", "38 of 180"], ["Pinned sessions", "0"],
  ["Disk used", "62%"], ["Oldest transaction", "3s"], ["Deployment", "Single-AZ", "warn"],
];

export const healthRepository = {
  load: () => ({ORGS, SERVICES, SLOS, DATABASE}),
};
