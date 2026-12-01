const KEY = 'listing:lastHeroProductId';

export function getLastHeroProductId() {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function setLastHeroProductId(id) {
  try {
    sessionStorage.setItem(KEY, String(id));
  } catch { /* storage unavailable */ }
}

/** Clears only if the stored id still matches, so a newer selection is never wiped. */
export function clearLastHeroProductId(id) {
  try {
    if (id == null || sessionStorage.getItem(KEY) === String(id)) sessionStorage.removeItem(KEY);
  } catch { /* storage unavailable */ }
}
