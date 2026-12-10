// Quota rules shared by Usage and Organization detail.
export const quotaRatio = (used, cap) => (cap ? used / cap : 0);
export const quotaTone = (used, cap) => {
  const r = quotaRatio(used, cap);
  return r > 1 ? "crit" : r >= 0.8 ? "warn" : "ok";
};
