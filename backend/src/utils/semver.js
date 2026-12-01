/**
 * Lightweight semantic version helpers (major.minor.patch).
 * Does not throw on malformed input — callers handle null / BadRequest.
 */

const VERSION_RE = /^\d+(?:\.\d+){0,2}$/;

/**
 * Strip leading "v"/"V" and whitespace; return normalized "x.y.z" or null.
 * @param {unknown} input
 * @returns {string|null}
 */
function normalize(input) {
  if (input == null) return null;
  let s = String(input).trim();
  if (!s) return null;
  if (s[0] === 'v' || s[0] === 'V') s = s.slice(1).trim();
  // Drop build/prerelease suffixes: 1.0.5-beta+build → 1.0.5
  const core = s.split(/[-+]/)[0].trim();
  if (!VERSION_RE.test(core)) return null;
  const parts = core.split('.').map((p) => Number(p));
  if (parts.some((n) => !Number.isFinite(n) || n < 0 || !Number.isInteger(n))) return null;
  while (parts.length < 3) parts.push(0);
  return `${parts[0]}.${parts[1]}.${parts[2]}`;
}

/**
 * @param {unknown} input
 * @returns {boolean}
 */
function isValid(input) {
  return normalize(input) != null;
}

/**
 * Compare two versions. Returns -1 if a < b, 0 if equal, 1 if a > b.
 * Returns null if either side is invalid.
 * @param {unknown} a
 * @param {unknown} b
 * @returns {-1|0|1|null}
 */
function compare(a, b) {
  const na = normalize(a);
  const nb = normalize(b);
  if (!na || !nb) return null;
  const pa = na.split('.').map(Number);
  const pb = nb.split('.').map(Number);
  for (let i = 0; i < 3; i += 1) {
    if (pa[i] < pb[i]) return -1;
    if (pa[i] > pb[i]) return 1;
  }
  return 0;
}

module.exports = {
  normalize,
  isValid,
  compare,
};
