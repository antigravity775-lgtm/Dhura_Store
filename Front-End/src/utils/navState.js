/** Small helpers shared by the scroll manager and paginated lists (session-scoped). */
const SCROLL_PREFIX = 'gs:scroll:';
const SIZE_PREFIX = 'gs:size:';

let bootKey = null;
const bootWasReload = (() => {
  try {
    const nav = performance.getEntriesByType('navigation')[0];
    return nav?.type === 'reload';
  } catch {
    return false;
  }
})();

/** Remember the very first history entry of this page load (called by ScrollToTop). */
export function registerBootKey(key) {
  if (bootKey === null) bootKey = key;
}

/**
 * Restoring is allowed for every entry except the one that was just reloaded
 * (a reload reshuffles products, so old positions would point at different items).
 */
export function canRestore(key) {
  return !(bootWasReload && key === bootKey);
}

function read(prefix, key) {
  try {
    const raw = sessionStorage.getItem(prefix + key);
    return raw == null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}
function write(prefix, key, value) {
  try {
    sessionStorage.setItem(prefix + key, JSON.stringify(value));
  } catch { /* storage unavailable */ }
}

export const getSavedScroll = (key) => read(SCROLL_PREFIX, key);
export const saveScroll = (key, y) => write(SCROLL_PREFIX, key, y);
export const getSavedSize = (key) => read(SIZE_PREFIX, key);
export const saveSize = (key, size) => write(SIZE_PREFIX, key, size);
