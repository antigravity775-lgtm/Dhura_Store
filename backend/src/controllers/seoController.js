/**
 * seoController.js — Dynamic SEO Endpoints
 *
 * Generates XML sitemaps, robots.txt, and RSS feed on demand.
 * Results are cached in memory for a few minutes to avoid DB pressure from
 * search engine crawlers, and the cache is cleared on every catalog write
 * (see middleware/seoCacheMiddleware.js), so new data appears on the next crawl.
 *
 * Endpoints:
 *   GET /api/seo/sitemap.xml            — Full sitemap
 *   GET /api/seo/sitemap-index.xml      — Sitemap index (public locs)
 *   GET /api/seo/sitemap-products.xml   — Products-only sitemap
 *   GET /api/seo/sitemap-categories.xml — Categories sitemap
 *   GET /api/seo/sitemap-brands.xml     — Brands sitemap
 *   GET /api/seo/sitemap-scents.xml     — Scents sitemap
 *   GET /api/seo/sitemap-static.xml     — Static pages sitemap
 *   GET /api/seo/robots.txt             — robots.txt
 *   GET /api/seo/rss.xml                — RSS 2.0 feed
 */

const prisma = require('../prismaClient');

const BASE_URL = 'https://www.6eeb.com';
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes (also cleared on writes)

// Simple in-memory cache
const cache = {};

function getCache(key) {
  const entry = cache[key];
  if (!entry) return null;
  if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
    delete cache[key];
    return null;
  }
  return entry.value;
}

function setCache(key, value) {
  cache[key] = { value, timestamp: Date.now() };
}

function invalidateSeoCache() {
  for (const key of Object.keys(cache)) delete cache[key];
}

function formatDate(date) {
  if (!date) return new Date().toISOString().split('T')[0];
  return new Date(date).toISOString().split('T')[0];
}

function urlEntry({ loc, lastmod, changefreq, priority, image }) {
  let xml = `  <url>\n    <loc>${escapeXml(loc)}</loc>\n`;
  if (lastmod) xml += `    <lastmod>${lastmod}</lastmod>\n`;
  if (changefreq) xml += `    <changefreq>${changefreq}</changefreq>\n`;
  if (priority !== undefined) xml += `    <priority>${Number(priority).toFixed(1)}</priority>\n`;
  if (image?.url) {
    xml += `    <image:image>\n      <image:loc>${escapeXml(image.url)}</image:loc>\n`;
    if (image.title) xml += `      <image:title>${escapeXml(image.title)}</image:title>\n`;
    xml += `    </image:image>\n`;
  }
  xml += `  </url>\n`;
  return xml;
}

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isCanonicalSlug(slug) {
  const value = String(slug || '').trim();
  return value.length > 0 && !UUID_REGEX.test(value);
}

function productLoc(product) {
  if (!isCanonicalSlug(product.slug)) return null;
  return `${BASE_URL}/product/${encodeURIComponent(product.slug.trim())}`;
}

/** Prefer storefront canonical: /category/{slug || name} — never UUID */
function categoryLoc(category) {
  const slug = String(category.slug || '').trim();
  if (isCanonicalSlug(slug)) {
    return `${BASE_URL}/category/${encodeURIComponent(slug)}`;
  }
  const name = String(category.name || '').trim();
  if (isCanonicalSlug(name)) {
    return `${BASE_URL}/category/${encodeURIComponent(name)}`;
  }
  return null;
}

function brandLoc(brand) {
  if (!isCanonicalSlug(brand.slug)) return null;
  return `${BASE_URL}/brand/${encodeURIComponent(brand.slug.trim())}`;
}

function scentLoc(scent) {
  if (!isCanonicalSlug(scent.slug)) return null;
  return `${BASE_URL}/scents/${encodeURIComponent(scent.slug.trim())}`;
}

async function fetchProducts() {
  return prisma.product.findMany({
    // OutOfStock pages are still live & indexable; Draft/Archived are not
    where: { status: { in: ['Active', 'OutOfStock'] } },
    select: {
      id: true,
      title: true,
      slug: true,
      updatedAt: true,
      createdAt: true,
      images: { where: { isPrimary: true }, take: 1 },
    },
    orderBy: { createdAt: 'desc' },
  });
}

async function fetchCategories() {
  return prisma.category.findMany({
    where: { isActive: true },
    select: { slug: true, name: true, updatedAt: true },
  });
}

async function fetchBrands() {
  return prisma.brand.findMany({
    select: { slug: true, name: true, updatedAt: true },
    orderBy: { name: 'asc' },
  });
}

async function fetchScents() {
  return prisma.scent.findMany({
    where: { isActive: true },
    select: { slug: true, name: true, updatedAt: true },
    orderBy: { sortOrder: 'asc' },
  });
}

const STATIC_PAGES = [
  { url: '/', priority: 1.0, changefreq: 'daily' },
  { url: '/products', priority: 0.9, changefreq: 'daily' },
  { url: '/categories', priority: 0.9, changefreq: 'weekly' },
  { url: '/scents', priority: 0.8, changefreq: 'weekly' },
  { url: '/branches', priority: 0.7, changefreq: 'monthly' },
  { url: '/about', priority: 0.7, changefreq: 'monthly' },
  { url: '/contact', priority: 0.7, changefreq: 'monthly' },
  { url: '/privacy-policy', priority: 0.5, changefreq: 'yearly' },
];

function sendXml(res, xml, maxAge = 300) {
  res.set('Content-Type', 'application/xml; charset=utf-8');
  // Browsers / crawlers always revalidate; the CDN may reuse it for a few minutes.
  res.set('Cache-Control', `public, max-age=0, s-maxage=${maxAge}, stale-while-revalidate=3600`);
  return res.send(xml);
}

function buildUrlset(entries, { withImages = false } = {}) {
  let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
  xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"`;
  if (withImages) {
    xml += `\n        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"`;
  }
  xml += `>\n`;
  for (const entry of entries) {
    xml += urlEntry(entry);
  }
  xml += `</urlset>`;
  return xml;
}

// ── GET /api/seo/sitemap.xml ──────────────────────────────────────────────────
async function getSitemap(req, res) {
  const cached = getCache('sitemap');
  if (cached) return sendXml(res, cached);

  const [products, categories, brands, scents] = await Promise.all([
    fetchProducts(),
    fetchCategories(),
    fetchBrands(),
    fetchScents(),
  ]);

  const entries = [];

  // Static pages have no real modification date: leave <lastmod> out rather than lie with "today"
  for (const page of STATIC_PAGES) {
    entries.push({
      loc: `${BASE_URL}${page.url}`,
      changefreq: page.changefreq,
      priority: page.priority,
    });
  }

  for (const cat of categories) {
    const loc = categoryLoc(cat);
    if (!loc) continue;
    entries.push({
      loc,
      lastmod: formatDate(cat.updatedAt),
      changefreq: 'weekly',
      priority: 0.8,
    });
  }

  for (const brand of brands) {
    const loc = brandLoc(brand);
    if (!loc) continue;
    entries.push({
      loc,
      lastmod: formatDate(brand.updatedAt),
      changefreq: 'weekly',
      priority: 0.7,
    });
  }

  for (const scent of scents) {
    const loc = scentLoc(scent);
    if (!loc) continue;
    entries.push({
      loc,
      lastmod: formatDate(scent.updatedAt),
      changefreq: 'weekly',
      priority: 0.7,
    });
  }

  for (const product of products) {
    const loc = productLoc(product);
    if (!loc) continue;
    entries.push({
      loc,
      lastmod: formatDate(product.updatedAt),
      changefreq: 'weekly',
      priority: 0.8,
      image: product.images?.[0]?.url
        ? { url: product.images[0].url, title: product.title }
        : null,
    });
  }

  const xml = buildUrlset(entries, { withImages: true });
  setCache('sitemap', xml);
  return sendXml(res, xml);
}

// ── GET /api/seo/sitemap-index.xml ───────────────────────────────────────────
// <lastmod> of each child = the newest real change in that part of the catalog.
async function getSitemapIndex(req, res) {
  const cached = getCache('sitemap-index');
  if (cached) return sendXml(res, cached);

  const newest = (model, where) =>
    model.aggregate({ _max: { updatedAt: true }, ...(where ? { where } : {}) })
      .then((r) => r?._max?.updatedAt || null)
      .catch(() => null);

  const [products, categories, brands, scents] = await Promise.all([
    newest(prisma.product, { status: { in: ['Active', 'OutOfStock'] } }),
    newest(prisma.category, { isActive: true }),
    newest(prisma.brand),
    newest(prisma.scent, { isActive: true }),
  ]);

  const child = (path, date) =>
    `  <sitemap>\n    <loc>${BASE_URL}/${path}</loc>\n` +
    (date ? `    <lastmod>${formatDate(date)}</lastmod>\n` : '') +
    `  </sitemap>\n`;

  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    child('sitemap-static.xml', null) +
    child('sitemap-categories.xml', categories) +
    child('sitemap-brands.xml', brands) +
    child('sitemap-scents.xml', scents) +
    child('sitemap-products.xml', products) +
    `</sitemapindex>`;

  setCache('sitemap-index', xml);
  return sendXml(res, xml);
}

// ── GET /api/seo/status ──────────────────────────────────────────────────────
// Small JSON summary for the admin SEO checker: what the database says SHOULD be in the sitemap.
async function getStatus(req, res) {
  const [products, categories, brands, scents] = await Promise.all([
    fetchProducts(), fetchCategories(), fetchBrands(), fetchScents(),
  ]);
  const urls = new Set();
  STATIC_PAGES.forEach((p) => urls.add(`${BASE_URL}${p.url}`));
  categories.forEach((c) => { const l = categoryLoc(c); if (l) urls.add(l); });
  brands.forEach((b) => { const l = brandLoc(b); if (l) urls.add(l); });
  scents.forEach((s) => { const l = scentLoc(s); if (l) urls.add(l); });
  products.forEach((p) => { const l = productLoc(p); if (l) urls.add(l); });

  const times = [...products, ...categories, ...brands, ...scents]
    .map((x) => (x.updatedAt ? new Date(x.updatedAt).getTime() : 0));
  res.set('Cache-Control', 'no-store');
  return res.json({
    generatedAt: new Date().toISOString(),
    totals: {
      products: products.length,
      categories: categories.length,
      brands: brands.length,
      scents: scents.length,
      urls: urls.size,
    },
    newestChange: times.length ? new Date(Math.max(...times)).toISOString() : null,
    newestProduct: products[0]
      ? { title: products[0].title, slug: products[0].slug, createdAt: products[0].createdAt }
      : null,
    urls: [...urls],
  });
}

// ── GET /api/seo/sitemap-products.xml ────────────────────────────────────────
async function getSitemapProducts(req, res) {
  const cached = getCache('sitemap-products');
  if (cached) return sendXml(res, cached);

  const products = await fetchProducts();
  const entries = [];

  for (const product of products) {
    const loc = productLoc(product);
    if (!loc) continue;
    entries.push({
      loc,
      lastmod: formatDate(product.updatedAt),
      changefreq: 'weekly',
      priority: 0.8,
      image: product.images?.[0]?.url
        ? { url: product.images[0].url, title: product.title }
        : null,
    });
  }

  const xml = buildUrlset(entries, { withImages: true });
  setCache('sitemap-products', xml);
  return sendXml(res, xml);
}

// ── GET /api/seo/sitemap-categories.xml ──────────────────────────────────────
async function getSitemapCategories(req, res) {
  const cached = getCache('sitemap-categories');
  if (cached) return sendXml(res, cached);

  const categories = await fetchCategories();
  const entries = [];

  for (const cat of categories) {
    const loc = categoryLoc(cat);
    if (!loc) continue;
    entries.push({
      loc,
      lastmod: formatDate(cat.updatedAt),
      changefreq: 'weekly',
      priority: 0.8,
    });
  }

  const xml = buildUrlset(entries);
  setCache('sitemap-categories', xml);
  return sendXml(res, xml);
}

// ── GET /api/seo/sitemap-brands.xml ──────────────────────────────────────────
async function getSitemapBrands(req, res) {
  const cached = getCache('sitemap-brands');
  if (cached) return sendXml(res, cached);

  const brands = await fetchBrands();
  const entries = [];

  for (const brand of brands) {
    const loc = brandLoc(brand);
    if (!loc) continue;
    entries.push({
      loc,
      lastmod: formatDate(brand.updatedAt),
      changefreq: 'weekly',
      priority: 0.7,
    });
  }

  const xml = buildUrlset(entries);
  setCache('sitemap-brands', xml);
  return sendXml(res, xml);
}

// ── GET /api/seo/sitemap-scents.xml ──────────────────────────────────────────
async function getSitemapScents(req, res) {
  const cached = getCache('sitemap-scents');
  if (cached) return sendXml(res, cached);

  const scents = await fetchScents();
  const entries = [];

  for (const scent of scents) {
    const loc = scentLoc(scent);
    if (!loc) continue;
    entries.push({
      loc,
      lastmod: formatDate(scent.updatedAt),
      changefreq: 'weekly',
      priority: 0.7,
    });
  }

  const xml = buildUrlset(entries);
  setCache('sitemap-scents', xml);
  return sendXml(res, xml);
}

// ── GET /api/seo/sitemap-static.xml ──────────────────────────────────────────
async function getSitemapStatic(req, res) {
  const entries = STATIC_PAGES.map((page) => ({
    loc: `${BASE_URL}${page.url}`,
    changefreq: page.changefreq,
    priority: page.priority,
  }));

  return sendXml(res, buildUrlset(entries), 3600);
}

// ── GET /api/seo/robots.txt ───────────────────────────────────────────────────
async function getRobots(req, res) {
  const robotsTxt = `User-agent: *
Allow: /

Disallow: /admin
Disallow: /seller
Disallow: /profile
Disallow: /my-orders
Disallow: /cart
Disallow: /auth
Disallow: /favorites
Disallow: /*?scrollTo=
Disallow: /api/

# Sitemaps — public proxied URL only (not under /api/)
Sitemap: ${BASE_URL}/sitemap.xml

# Host directive (Yandex)
Host: ${BASE_URL}
`;

  res.set('Content-Type', 'text/plain; charset=utf-8');
  res.set('Cache-Control', 'public, max-age=86400');
  return res.send(robotsTxt);
}

// ── GET /api/seo/rss.xml ─────────────────────────────────────────────────────
async function getRss(req, res) {
  const cached = getCache('rss');
  if (cached) {
    res.set('Content-Type', 'application/rss+xml; charset=utf-8');
    return res.send(cached);
  }

  const products = await prisma.product.findMany({
    where: { status: 'Active' },
    select: {
      id: true,
      title: true,
      slug: true,
      description: true,
      price: true,
      currency: true,
      createdAt: true,
      images: { where: { isPrimary: true }, take: 1 },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  const now = new Date().toUTCString();
  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>TEEB | طيب — أحدث العطور</title>
    <link>${BASE_URL}</link>
    <description>أحدث العطور الفاخرة الأصلية في متجر طيب</description>
    <language>ar</language>
    <lastBuildDate>${now}</lastBuildDate>
    <atom:link href="${BASE_URL}/api/seo/rss.xml" rel="self" type="application/rss+xml"/>
`;

  for (const product of products) {
    const loc = productLoc(product);
    if (!loc) continue;
    const pubDate = new Date(product.createdAt).toUTCString();
    const description = (product.description || '').substring(0, 300);

    xml += `    <item>
      <title>${escapeXml(product.title)}</title>
      <link>${loc}</link>
      <guid isPermaLink="true">${loc}</guid>
      <description>${escapeXml(description)}</description>
      <pubDate>${pubDate}</pubDate>
`;
    if (product.images?.[0]?.url) {
      xml += `      <enclosure url="${escapeXml(product.images[0].url)}" type="image/jpeg" length="0"/>\n`;
    }
    xml += `    </item>\n`;
  }

  xml += `  </channel>\n</rss>`;

  setCache('rss', xml);
  res.set('Content-Type', 'application/rss+xml; charset=utf-8');
  res.set('Cache-Control', 'public, max-age=900');
  return res.send(xml);
}

// ── GET /api/seo/redirect/product/:uuid ──────────────────────────────────────
// Server-side 301 redirect: UUID-based product URL → slug-based canonical URL.
async function redirectProductByUuid(req, res) {
  const { uuid } = req.params;

  if (!UUID_REGEX.test(uuid)) {
    return res.status(400).json({ error: 'Invalid UUID format' });
  }

  try {
    const product = await prisma.product.findUnique({
      where: { id: uuid },
      select: { slug: true },
    });

    // Deleted / unknown product: answer 404 (a redirect to "/" is a soft-404 for Google)
    if (!product || !product.slug) {
      res.status(404).set('Content-Type', 'text/html; charset=utf-8');
      return res.send(
        '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
        '<meta name="robots" content="noindex"><title>المنتج غير موجود</title></head>' +
        `<body><h1>المنتج غير موجود</h1><p><a href="${BASE_URL}/">العودة للرئيسية</a></p></body></html>`
      );
    }

    return res.redirect(301, `${BASE_URL}/product/${encodeURIComponent(product.slug)}`);
  } catch (err) {
    console.error('UUID redirect error:', err);
    // Temporary failure: never redirect to "/" (Google would index that as a redirect)
    return res.status(503).set('Retry-After', '300').send('Temporarily unavailable');
  }
}

module.exports = {
  invalidateSeoCache,
  getStatus,
  getSitemap,
  getSitemapIndex,
  getSitemapProducts,
  getSitemapCategories,
  getSitemapBrands,
  getSitemapScents,
  getSitemapStatic,
  getRobots,
  getRss,
  redirectProductByUuid,
};
