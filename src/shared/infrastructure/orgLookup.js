// orgLookup.js — attaches the org's name, code and colour to a sample row keyed by org code.
import {ORGS} from "./mockAdminApi.js";

const EXTRA = {
  PV: {code: "PV", name: "Peakside Veterinary", color: "#6c6258", plan: "Growth"},
  AW: {code: "AW", name: "Alderway Pet Clinic", color: "#a85c40", plan: "Growth"},
};

export const orgByCode = code => ORGS.find(o => o.code === code) || EXTRA[code] || {code, name: code, color: "#6c6258"};
export const withOrg = row => ({...row, org: orgByCode(row.code)});
