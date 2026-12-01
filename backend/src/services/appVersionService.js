const prisma = require('../prismaClient');
const { normalize, compare } = require('../utils/semver');
const { BadRequestError } = require('../middleware/errorMiddleware');

const PLATFORMS = new Set(['android', 'ios']);
const CACHE_TTL_MS = 60 * 1000;

/** @type {Map<string, { at: number, row: object|null }>} */
const cacheByPlatform = new Map();

function invalidateCache(platform) {
  if (platform) {
    cacheByPlatform.delete(platform);
    return;
  }
  cacheByPlatform.clear();
}

function assertPlatform(platform) {
  const p = String(platform || '').trim().toLowerCase();
  if (!PLATFORMS.has(p)) {
    throw new BadRequestError('Invalid platform. Use android or ios.');
  }
  return p;
}

/**
 * @param {string} platform
 * @returns {Promise<object|null>}
 */
async function getByPlatform(platform) {
  const p = assertPlatform(platform);
  const cached = cacheByPlatform.get(p);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return cached.row;
  }

  const row = await prisma.appVersionConfig.findUnique({ where: { platform: p } });
  cacheByPlatform.set(p, { at: Date.now(), row });
  return row;
}

/**
 * Safe public evaluation. Never force-updates when config is missing/disabled.
 * @param {string} platform
 * @param {string} currentVersionRaw
 */
async function evaluate(platform, currentVersionRaw) {
  const p = assertPlatform(platform);
  const currentVersion = normalize(currentVersionRaw);
  if (!currentVersion) {
    console.warn('[app-version] invalid version', { platform: p, version: String(currentVersionRaw || '') });
    throw new BadRequestError('Invalid version. Use semantic version like 1.0.5');
  }

  let row;
  try {
    row = await getByPlatform(p);
  } catch (err) {
    console.error('[app-version] config read failed', err?.message || err);
    throw err;
  }

  if (!row || row.enabled === false) {
    return {
      platform: p,
      currentVersion,
      latestVersion: null,
      minimumVersion: null,
      updateAvailable: false,
      forceUpdate: false,
      storeUrl: null,
      releaseNotes: null,
      enabled: false,
    };
  }

  const latestVersion = normalize(row.latestVersion) || row.latestVersion;
  const minimumVersion = normalize(row.minimumVersion) || row.minimumVersion;

  const cmpLatest = compare(currentVersion, latestVersion);
  const cmpMinimum = compare(currentVersion, minimumVersion);

  // If stored versions are somehow invalid, fail safe (no force)
  if (cmpLatest == null || cmpMinimum == null) {
    console.error('[app-version] malformed stored versions', {
      platform: p,
      latestVersion: row.latestVersion,
      minimumVersion: row.minimumVersion,
    });
    return {
      platform: p,
      currentVersion,
      latestVersion: row.latestVersion,
      minimumVersion: row.minimumVersion,
      updateAvailable: false,
      forceUpdate: false,
      storeUrl: row.storeUrl || null,
      releaseNotes: row.releaseNotes || null,
      enabled: true,
    };
  }

  const updateAvailable = cmpLatest < 0;
  const forceUpdate = cmpMinimum < 0 || (row.forceUpdate === true && updateAvailable);

  return {
    platform: p,
    currentVersion,
    latestVersion,
    minimumVersion,
    updateAvailable,
    forceUpdate,
    storeUrl: row.storeUrl || null,
    releaseNotes: row.releaseNotes || null,
    enabled: true,
  };
}

/**
 * @param {string} [platform]
 */
async function listForAdmin(platform) {
  if (platform) {
    const p = assertPlatform(platform);
    const row = await prisma.appVersionConfig.findUnique({ where: { platform: p } });
    return row ? [row] : [];
  }
  return prisma.appVersionConfig.findMany({ orderBy: { platform: 'asc' } });
}

/**
 * Upsert by platform.
 * @param {object} body
 */
async function upsertForAdmin(body) {
  const platform = assertPlatform(body.platform);
  const latestVersion = normalize(body.latestVersion);
  const minimumVersion = normalize(body.minimumVersion);
  if (!latestVersion) throw new BadRequestError('Invalid latestVersion');
  if (!minimumVersion) throw new BadRequestError('Invalid minimumVersion');

  if (compare(minimumVersion, latestVersion) > 0) {
    throw new BadRequestError('minimumVersion cannot be greater than latestVersion');
  }

  const data = {
    latestVersion,
    minimumVersion,
    forceUpdate: Boolean(body.forceUpdate),
    storeUrl: body.storeUrl == null || body.storeUrl === '' ? null : String(body.storeUrl).trim(),
    releaseNotes: body.releaseNotes == null || body.releaseNotes === '' ? null : String(body.releaseNotes),
    enabled: body.enabled === undefined ? true : Boolean(body.enabled),
  };

  const row = await prisma.appVersionConfig.upsert({
    where: { platform },
    create: { platform, ...data },
    update: data,
  });

  invalidateCache(platform);
  return row;
}

module.exports = {
  PLATFORMS,
  invalidateCache,
  getByPlatform,
  evaluate,
  listForAdmin,
  upsertForAdmin,
  /** Exposed for unit verification scripts */
  _evaluateFromConfig: (currentVersionRaw, config) => {
    const currentVersion = normalize(currentVersionRaw);
    if (!currentVersion) return null;
    if (!config || config.enabled === false) {
      return {
        currentVersion,
        updateAvailable: false,
        forceUpdate: false,
        enabled: false,
      };
    }
    const latestVersion = normalize(config.latestVersion);
    const minimumVersion = normalize(config.minimumVersion);
    if (!latestVersion || !minimumVersion) {
      return { currentVersion, updateAvailable: false, forceUpdate: false, enabled: true };
    }
    const updateAvailable = compare(currentVersion, latestVersion) < 0;
    const forceUpdate =
      compare(currentVersion, minimumVersion) < 0
      || (config.forceUpdate === true && updateAvailable);
    return {
      currentVersion,
      latestVersion,
      minimumVersion,
      updateAvailable,
      forceUpdate,
      enabled: true,
    };
  },
};
