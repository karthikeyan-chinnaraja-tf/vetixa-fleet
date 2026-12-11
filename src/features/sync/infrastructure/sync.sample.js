// sync.sample.js — sample data for sample mode only: the design's device table, server pipeline, message delivery
// and rejected pushes. Never shown against a real API.
import {DEVICES, SYNC_KPIS, PIPELINE, CHANNELS, PUSH_ERRORS, APP_RELEASE} from "../../../shared/infrastructure/mockAdminApi.js";

export const sampleSync = () => ({source: "sample", DEVICES, SYNC_KPIS, PIPELINE, CHANNELS, PUSH_ERRORS, APP_RELEASE});
