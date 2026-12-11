// numbers.js — how a count from the API reads on screen. Anything that is not a number reads as nothing.
export const num = n => (typeof n === "number" && Number.isFinite(n) ? n.toLocaleString("en-IN") : "");
export const plural = (n, one, many) => `${num(n)} ${n === 1 ? one : many}`;
