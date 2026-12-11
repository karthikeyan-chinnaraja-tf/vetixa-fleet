// paging.js — how every cursor-paged list of the admin API is asked for and answered.
// Only the keys the viewer set go to the API: an empty string is not a filter.
export function cleanFilter(filter, allowed) {
  const out = {};
  for (const key of allowed) {
    const v = filter[key];
    if (v === true || v === false || (typeof v === "string" && v.trim() !== "")) out[key] = typeof v === "string" ? v.trim() : v;
  }
  return out;
}

export const pageInput = (cursor, limit) => (cursor ? {limit, cursor} : {limit});
export const toPage = (page, map) => ({items: page.items.map(map), nextCursor: page.nextCursor || null});
