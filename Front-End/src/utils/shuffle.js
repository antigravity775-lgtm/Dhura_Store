/**
 * Per-visit shuffle.
 *
 * SESSION_SEED is created once when the JS bundle loads, so:
 *  - a refresh / new tab / fresh entry to the site  → new seed → new product order
 *  - in-app navigation and the browser Back button   → same seed → identical order
 *    (this is what lets "Back" return to the very same product).
 */
export const SESSION_SEED = (Math.random() * 0x100000000) >>> 0;

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(value) {
  let h = 2166136261;
  const s = String(value);
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Deterministic Fisher–Yates; returns a new array. `salt` gives each list its own order. */
export function seededShuffle(list, salt = '', seed = SESSION_SEED) {
  const arr = Array.isArray(list) ? [...list] : [];
  const rand = mulberry32((seed ^ hashString(salt)) >>> 0);
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
