// adoption.repository.js — mock adapter for a sample page. An analytics product could be the real source.
import {ORGS} from "../../../shared/infrastructure/mockAdminApi.js";

// wau: staff active in the last 7 days. trend: change in visits per day against the previous 4 weeks, in percent.
const USE = {
  NW: {wau: 44, visits: [61, 58, 66, 70, 64, 69, 72, 71], trend: 8, features: 7},
  MV: {wau: 63, visits: [88, 91, 85, 94, 97, 92, 99, 101], trend: 11, features: 8},
  HP: {wau: 11, visits: [22, 24, 21, 19, 14, 9, 6, 4], trend: -71, features: 5},
  SA: {wau: 35, visits: [40, 42, 39, 44, 41, 45, 43, 46], trend: 6, features: 6},
  CP: {wau: 3, visits: [9, 8, 9, 7, 6, 6, 5, 5], trend: -34, features: 3},
  BV: {wau: 27, visits: [33, 35, 31, 36, 34, 37, 35, 36], trend: 3, features: 6},
  RA: {wau: 74, visits: [120, 118, 125, 122, 119, 127, 124, 126], trend: 2, features: 8},
  WV: {wau: 12, visits: [21, 20, 22, 19, 18, 17, 17, 16], trend: -18, features: 4},
  CC: {wau: 8, visits: [11, 12, 10, 13, 12, 12, 13, 12], trend: 4, features: 4},
  IA: {wau: 19, visits: [30, 31, 29, 28, 30, 27, 28, 29], trend: -4, features: 5},
  LV: {wau: 49, visits: [70, 72, 69, 74, 73, 75, 71, 76], trend: 5, features: 7},
};

const FEATURE_USE = [96, 94, 88, 81, 52, 31, 77, 12];

export const adoptionRepository = {
  load: () => ({
    orgs: ORGS.filter(o => USE[o.code]).map(o => ({code: o.code, name: o.name, color: o.color, plan: o.plan, seats: o.seats, ...USE[o.code]})),
    FEATURE_USE,
  }),
};
