/**
 * Clears the in-memory sitemap / RSS cache whenever catalog or site data is changed,
 * so a new product, a renamed category, a hidden brand … shows up in the sitemap on the
 * next crawl instead of after the cache expires.
 *
 * Only successful writes (POST / PUT / PATCH / DELETE) to the relevant API areas count.
 */
const { invalidateSeoCache } = require('../controllers/seoController');

const SEO_RELEVANT = /^\/api\/(products|categories|brands|scents|admin|config)(\/|\?|$)/i;
const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

module.exports = function seoCacheInvalidator(req, res, next) {
  if (WRITE_METHODS.has(req.method) && SEO_RELEVANT.test(req.originalUrl || req.url || '')) {
    res.on('finish', () => {
      if (res.statusCode < 400) invalidateSeoCache();
    });
  }
  next();
};
