/**
 * api/ssr.js — SEO pre-render for public pages (Vercel serverless function)
 *
 * WHY THIS EXISTS
 * The store is a client-side React app. Every URL used to return the *same*
 * empty index.html (same <title>, no canonical, no content, HTTP 200 even for
 * deleted products). That is what makes Google report
 * "Discovered / Crawled - currently not indexed" and soft-404 / redirect pages.
 *
 * WHAT IT DOES
 * For / (home), /product/:slug, /category/:slug, /brand/:slug, /scents/:slug and the
 * public static pages it:
 *   1. loads the built index.html (the real React app is untouched),
 *   2. injects the page's own <title>, description, canonical, Open Graph,
 *      robots and JSON-LD (marked data-rh so react-helmet replaces them on load),
 *   3. injects a visually-hidden block (h1 + text + internal links) that React
 *      replaces on mount — this is what Google reads on first fetch,
 *   4. answers with a REAL 404 when the product/category/brand/scent is gone,
 *      and a 301 when a category is opened with a non-canonical slug.
 *
 * If anything fails it falls back to the plain index.html, so the site never
 * breaks because of this file.
 */

const SITE = 'https://www.6eeb.com';
const API_BASE = (process.env.SSR_API_URL || 'https://dhura-store.vercel.app/api').replace(/\/$/, '');
const DEFAULT_SITE_NAME = 'TEEB | طيب';
const DEFAULT_DESCRIPTION = 'في زمن الكوبي خليك مع طيب — متجر العطور الفاخرة الأصلية';
const DEFAULT_OG_IMAGE = `${SITE}/og-share.png`;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Other spellings people search for. Google uses these (WebSite.alternateName) to match
// "Teeb" / "TEEB" / "طيب" searches to the same site. Keep in sync with src/utils/structuredData.js
const SITE_ALTERNATE_NAMES = ['طيب', 'Teeb', 'TEEB'];
const ALLOWED_HOST = /^(www\.)?teeb\.com$|\.vercel\.app$/i;

const CURRENCY_ISO = {
  YER_Sanaa: 'YER', YER_Aden: 'YER', USD: 'USD', SAR: 'SAR', EUR: 'EUR',
  1: 'YER', 2: 'YER', 3: 'USD', 4: 'SAR', 5: 'EUR',
};

// Public static pages. Titles/descriptions mirror the <SEO> props in each page.
const STATIC_PAGES = {
  '/products': {
    title: 'جميع المنتجات',
    description: 'تصفح جميع العطور الفاخرة المتاحة في متجر طيب.',
    h1: 'جميع المنتجات',
    list: 'products',
  },
  '/categories': {
    title: 'جميع الفئات',
    description: 'تصفح جميع فئات المنتجات في متجر طيب',
    h1: 'جميع الفئات',
    list: 'categories',
  },
  '/scents': {
    title: 'عائلات العطور',
    description: 'اختر رائحتك المفضلة واكتشف العطور المناسبة في متجر طيب',
    h1: 'عائلات العطور',
    list: 'scents',
  },
  '/branches': {
    title: 'فروعنا ومواقعنا',
    description: 'تعرف على مواقع فروع متجر طيب — العناوين، أوقات العمل، وأرقام التواصل.',
    h1: 'فروعنا ومواقعنا',
  },
  '/about': {
    title: 'من نحن',
    description: 'TEEB | طيب — متجر العطور الأصلية مع توصيل سريع.',
    h1: 'من نحن',
  },
  '/contact': {
    title: 'اتصل بنا',
    description: 'تواصل مع TEEB | طيب عبر الواتساب أو الهاتف أو الانستغرام.',
    h1: 'اتصل بنا',
  },
  '/privacy-policy': {
    title: 'سياسة الخصوصية',
    description: 'سياسة الخصوصية في متجر TEEB | طيب.',
    h1: 'سياسة الخصوصية',
  },
};

/* ───────────────────────── helpers ───────────────────────── */

const escHtml = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const clean = (v, max) => {
  const s = String(v ?? '').replace(/\s+/g, ' ').trim();
  return max && s.length > max ? `${s.slice(0, max - 1).trim()}…` : s;
};

const absUrl = (u) => {
  if (!u) return DEFAULT_OG_IMAGE;
  if (/^https?:\/\//i.test(u)) return u;
  return `${SITE}${u.startsWith('/') ? '' : '/'}${u}`;
};

async function fetchJson(path, timeoutMs = 4500) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      signal: ctrl.signal,
      headers: { Accept: 'application/json', 'User-Agent': 'teeb-ssr/1.0' },
    });
    if (!res.ok) return { status: res.status, data: null };
    return { status: 200, data: await res.json() };
  } catch {
    return { status: 0, data: null }; // network/timeout
  } finally {
    clearTimeout(timer);
  }
}

const asArray = (d) => (Array.isArray(d) ? d : d?.items || d?.products || d?.scents || []);

/* ── tiny in-memory caches (per warm lambda) ── */
let shellCache = { html: null, at: 0 };
let configCache = { value: null, at: 0 };

async function getShell(origin) {
  const now = Date.now();
  if (shellCache.html && now - shellCache.at < 5 * 60 * 1000) return shellCache.html;
  // The build renames index.html -> app-shell.html so "/" is no longer a static file
  // (Vercel serves static files BEFORE rewrites). Fall back to index.html for old builds.
  for (const file of ['app-shell.html', 'index.html']) {
    try {
      const res = await fetch(`${origin}/${file}`, { headers: { 'User-Agent': 'teeb-ssr/1.0' } });
      if (res.ok) {
        const html = await res.text();
        if (html.includes('id="root"')) {
          shellCache = { html, at: now };
          return html;
        }
      }
    } catch { /* try next / fall through to stale copy */ }
  }
  return shellCache.html; // may be stale or null
}

/** Public site config (name, SEO fields, logo, social links …) — cached for a few minutes. */
async function getConfig() {
  const now = Date.now();
  if (configCache.value && now - configCache.at < 5 * 60 * 1000) return configCache.value;
  const { data } = await fetchJson('/config', 2500);
  if (data) configCache = { value: data, at: now };
  return configCache.value || {};
}

async function getSiteName() {
  const cfg = await getConfig();
  return clean(cfg?.seo?.title) || DEFAULT_SITE_NAME;
}

/* ───────────────────── page data builders ───────────────────── */

function linksList(items, hrefOf, labelOf) {
  const rows = items
    .map((it) => {
      const href = hrefOf(it);
      const label = clean(labelOf(it));
      return href && label ? `<li><a href="${escHtml(href)}">${escHtml(label)}</a></li>` : '';
    })
    .filter(Boolean)
    .join('');
  return rows ? `<ul>${rows}</ul>` : '';
}

const productHref = (p) =>
  p?.slug && !UUID_REGEX.test(p.slug) ? `/product/${encodeURIComponent(p.slug)}` : null;

async function buildProduct(slug) {
  // Old UUID links are 301'd by vercel.json before they reach this function.
  const { status, data: p } = await fetchJson(`/products/by-slug/${encodeURIComponent(slug)}`);
  if (status === 404 || (status === 200 && (!p || !['Active', 'OutOfStock'].includes(p.status) || p.isHidden === true))) {
    return { notFound: true };
  }
  if (status !== 200) return { failed: true };

  const canonicalPath = `/product/${encodeURIComponent(p.slug || slug)}`;
  if (p.slug && p.slug !== slug) return { redirect: canonicalPath };

  const images = (p.images || []).map((i) => i?.url).filter(Boolean);
  const image = absUrl(images[0] || p.imageUrl || p.mainImageUrl);
  const currency = CURRENCY_ISO[p.currency] || 'YER';
  const price = Number(p.discountPrice || p.price);
  const description = clean(p.description, 160) || `تسوق ${clean(p.title)} على متجر طيب.`;

  const jsonLd = [{
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: clean(p.title),
    description: clean(p.description, 500),
    image: images.length ? images : [image],
    sku: p.id,
    brand: { '@type': 'Brand', name: p.brand?.name || 'TEEB' },
    offers: {
      '@type': 'Offer',
      url: `${SITE}${canonicalPath}`,
      priceCurrency: currency,
      price: Number.isFinite(price) ? price.toFixed(2) : '0.00',
      availability: p.stockQuantity > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: p.condition === 'Used' || p.condition === 2
        ? 'https://schema.org/UsedCondition'
        : 'https://schema.org/NewCondition',
    },
  }];

  const catName = p.category?.name;
  const catSlug = p.category?.slug || catName;
  const body =
    `<h1>${escHtml(clean(p.title))}</h1>` +
    `<p>${escHtml(clean(p.description, 600))}</p>` +
    (Number.isFinite(price) ? `<p>${escHtml(price)} ${escHtml(currency)}</p>` : '') +
    (catName && catSlug
      ? `<p><a href="/category/${encodeURIComponent(catSlug)}">${escHtml(catName)}</a></p>`
      : '') +
    (p.brand?.slug
      ? `<p><a href="/brand/${encodeURIComponent(p.brand.slug)}">${escHtml(p.brand.name)}</a></p>`
      : '') +
    `<p><a href="/">${escHtml(DEFAULT_SITE_NAME)}</a></p>`;

  return { title: clean(p.title), description, canonicalPath, image, ogType: 'product', jsonLd, body };
}

async function buildCategory(slug) {
  const { status, data: c } = await fetchJson(`/categories/slug/${encodeURIComponent(slug)}`);
  if (status === 404 || (status === 200 && (!c || c.isActive === false))) return { notFound: true };
  if (status !== 200) return { failed: true };

  const key = c.slug || c.name;
  const canonicalPath = `/category/${encodeURIComponent(key)}`;
  // Category API matches by slug OR name → send the non-canonical one to the slug URL.
  if (c.slug && c.slug !== slug) return { redirect: canonicalPath };

  const { data: products } = await fetchJson(`/categories/${c.id}/products`);
  const list = asArray(products);
  const body =
    `<h1>${escHtml(clean(c.name))}</h1>` +
    `<p>${escHtml(clean(c.metaDescription || c.description, 400))}</p>` +
    linksList(list, productHref, (p) => p.title) +
    `<p><a href="/categories">${escHtml('جميع الفئات')}</a></p>`;

  return {
    title: clean(c.metaTitle) || `منتجات ${clean(c.name)}`,
    description: clean(c.metaDescription, 160) || `تصفح منتجات قسم ${clean(c.name)} في متجر طيب — تسوق بسهولة وبأفضل الأسعار.`,
    canonicalPath,
    image: absUrl(c.imageUrl || c.logoUrl),
    jsonLd: [],
    body,
  };
}

async function buildBrand(slug) {
  const { status, data: b } = await fetchJson(`/brands/slug/${encodeURIComponent(slug)}`);
  if (status === 404 || (status === 200 && !b)) return { notFound: true };
  if (status !== 200) return { failed: true };

  const { data: products } = await fetchJson(`/brands/${b.id}/products`);
  const list = asArray(products);
  const body =
    `<h1>${escHtml(clean(b.name))}</h1>` +
    `<p>${escHtml(clean(b.description, 400))}</p>` +
    linksList(list, productHref, (p) => p.title);

  return {
    title: clean(b.name),
    description: clean(b.description, 160) || `تصفح أحدث منتجات ${clean(b.name)} في متجر طيب.`,
    canonicalPath: `/brand/${encodeURIComponent(b.slug || slug)}`,
    image: absUrl(b.logoUrl),
    jsonLd: [],
    body,
  };
}

async function buildScent(slug) {
  const { status, data: s } = await fetchJson(`/scents/slug/${encodeURIComponent(slug)}`);
  if (status === 404 || (status === 200 && (!s || s.isActive === false))) return { notFound: true };
  if (status !== 200) return { failed: true };

  const { data: products } = await fetchJson(`/scents/${s.id}/products`);
  const list = asArray(products);
  const body =
    `<h1>${escHtml(clean(s.name))}</h1>` +
    `<p>${escHtml(clean(s.description, 400))}</p>` +
    linksList(list, productHref, (p) => p.title) +
    `<p><a href="/scents">${escHtml('عائلات العطور')}</a></p>`;

  return {
    title: clean(s.name),
    description: clean(s.description, 160) || `اكتشف عطور ${clean(s.name)} في متجر طيب.`,
    canonicalPath: `/scents/${encodeURIComponent(s.slug || slug)}`,
    image: absUrl(s.imageUrl),
    jsonLd: [],
    body,
  };
}

async function buildHome() {
  const cfg = await getConfig();
  const brand = cfg.brand || {};
  const seo = cfg.seo || {};
  const media = cfg.media || {};
  const social = cfg.social || {};
  const contact = cfg.contact || {};

  const siteName = clean(seo.title) || clean(brand.siteName) || DEFAULT_SITE_NAME;
  const description = clean(seo.description, 300) || clean(brand.description, 300) || DEFAULT_DESCRIPTION;
  const image = absUrl(seo.ogImageUrl || media.ogImageUrl);
  const shortName = clean(brand.siteShortName) || 'TEEB';
  const alternateNames = [...new Set([...SITE_ALTERNATE_NAMES, shortName, clean(brand.siteName)].filter(Boolean))]
    .filter((n) => n !== shortName);

  const organization = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: shortName,
    alternateName: alternateNames,
    url: SITE,
    logo: absUrl(media.logoUrl || '/Logo_192.png'),
    image,
    description,
    sameAs: [social.instagram, social.facebook, social.twitter, social.tiktok, social.youtube].filter(Boolean),
    ...(contact.phone || contact.email
      ? {
          contactPoint: {
            '@type': 'ContactPoint',
            contactType: 'customer service',
            availableLanguage: ['Arabic', 'English'],
            ...(contact.phone ? { telephone: contact.phone } : {}),
            ...(contact.email ? { email: contact.email } : {}),
          },
        }
      : {}),
  };
  const website = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: shortName,
    alternateName: alternateNames,
    url: SITE,
    inLanguage: 'ar',
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${SITE}/products?search={search_term_string}` },
      'query-input': 'required name=search_term_string',
    },
  };

  const [{ data: cats }, { data: prods }] = await Promise.all([
    fetchJson('/categories'),
    fetchJson('/products?pageSize=24'),
  ]);
  const body =
    `<h1>${escHtml(siteName)}</h1><p>${escHtml(description)}</p>` +
    linksList(asArray(cats), (c) => {
      const k = c.slug || c.name;
      return k && !UUID_REGEX.test(k) ? `/category/${encodeURIComponent(k)}` : null;
    }, (c) => c.name) +
    linksList(asArray(prods), productHref, (p) => p.title);

  return {
    title: '',                       // home title = the site title itself (no "x | site" suffix)
    titleOverride: siteName,
    description,
    ogTitle: clean(seo.ogTitle) || siteName,
    ogDescription: clean(seo.ogDescription, 300) || description,
    canonicalPath: '/',
    image,
    jsonLd: [organization, website],
    replaceStaticJsonLd: true,
    body,
  };
}

async function buildStatic(path) {
  const page = STATIC_PAGES[path];
  if (!page) return { notFound: true };

  let list = '';
  if (page.list === 'products') {
    const { data } = await fetchJson('/products?pageSize=60');
    list = linksList(asArray(data), productHref, (p) => p.title);
  } else if (page.list === 'categories') {
    const { data } = await fetchJson('/categories');
    list = linksList(asArray(data), (c) => {
      const k = c.slug || c.name;
      return k && !UUID_REGEX.test(k) ? `/category/${encodeURIComponent(k)}` : null;
    }, (c) => c.name);
  } else if (page.list === 'scents') {
    const { data } = await fetchJson('/scents');
    list = linksList(asArray(data), (s) => (s.slug ? `/scents/${encodeURIComponent(s.slug)}` : null), (s) => s.name);
  }

  return {
    title: page.title,
    description: page.description,
    canonicalPath: path,
    image: DEFAULT_OG_IMAGE,
    jsonLd: [],
    body: `<h1>${escHtml(page.h1)}</h1><p>${escHtml(page.description)}</p>${list}`,
  };
}

/* ───────────────────────── HTML injection ───────────────────────── */

function renderHtml(shell, meta, siteName, { noIndex }) {
  const title = meta.titleOverride || (meta.title ? `${meta.title} | ${siteName}` : siteName);
  const ogTitle = meta.ogTitle || title;
  const ogDescription = meta.ogDescription || meta.description;
  const canonical = `${SITE}${meta.canonicalPath || '/'}`;
  const image = meta.image || DEFAULT_OG_IMAGE;

  // Remove the generic tags baked into index.html so there are no duplicates.
  let html = shell
    .replace(/<title>[\s\S]*?<\/title>\s*/i, '')
    .replace(/<link\s+[^>]*rel="canonical"[^>]*>\s*/gi, '')
    .replace(/<meta\s+[^>]*(?:name|property)="(?:description|robots|og:[^"]+|twitter:[^"]+)"[^>]*>\s*/gi, '');
  // The home page supplies its own (config-driven) JSON-LD, so drop the hand-written copies in index.html.
  if (meta.replaceStaticJsonLd) {
    html = html.replace(/<script\s+type="application\/ld\+json">[\s\S]*?<\/script>\s*/gi, '');
  }

  const tags = [
    `<title>${escHtml(title)}</title>`,
    `<meta data-rh="true" name="description" content="${escHtml(meta.description)}" />`,
    noIndex
      ? `<meta data-rh="true" name="robots" content="noindex, nofollow" />`
      : `<meta data-rh="true" name="robots" content="index, follow, max-image-preview:large" />`,
    `<link data-rh="true" rel="canonical" href="${escHtml(canonical)}" />`,
    `<meta data-rh="true" property="og:type" content="${meta.ogType || 'website'}" />`,
    `<meta data-rh="true" property="og:url" content="${escHtml(canonical)}" />`,
    `<meta data-rh="true" property="og:title" content="${escHtml(ogTitle)}" />`,
    `<meta data-rh="true" property="og:description" content="${escHtml(ogDescription)}" />`,
    `<meta data-rh="true" property="og:image" content="${escHtml(image)}" />`,
    `<meta data-rh="true" property="og:site_name" content="${escHtml(siteName)}" />`,
    `<meta data-rh="true" property="og:locale" content="ar_YE" />`,
    `<meta data-rh="true" name="twitter:card" content="summary_large_image" />`,
    `<meta data-rh="true" name="twitter:title" content="${escHtml(ogTitle)}" />`,
    `<meta data-rh="true" name="twitter:description" content="${escHtml(ogDescription)}" />`,
    `<meta data-rh="true" name="twitter:image" content="${escHtml(image)}" />`,
    ...(meta.jsonLd || []).map(
      (obj) =>
        `<script data-rh="true" type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`,
    ),
  ].join('\n    ');

  html = html.replace('</head>', `    ${tags}\n  </head>`);

  if (meta.body) {
    const hidden =
      'position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0';
    html = html.replace(
      '<div id="root"></div>',
      `<div id="root"><div id="seo-prerender" style="${hidden}">${meta.body}</div></div>`,
    );
  }
  return html;
}

/* ───────────────────────── handler ───────────────────────── */

export default async function handler(req, res) {
  const q = req.query || {};
  const type = String(q.type || '');
  const rawSlug = String(q.slug || '');
  let slug = rawSlug;
  try { slug = decodeURIComponent(rawSlug); } catch { /* keep raw */ }
  slug = slug.trim();

  const hostHeader = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  const origin = ALLOWED_HOST.test(hostHeader) ? `https://${hostHeader}` : SITE;

  const shell = await getShell(origin);
  if (!shell) {
    res.status(502).setHeader('Cache-Control', 'no-store');
    return res.send('Temporarily unavailable');
  }

  const sendShell = (status = 200, cache = 'no-store') => {
    res.status(status);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', cache);
    return res.send(shell);
  };

  try {
    let meta;
    if (type === 'home') meta = await buildHome();
    else if (type === 'product') meta = await buildProduct(slug);
    else if (type === 'category') meta = await buildCategory(slug);
    else if (type === 'brand') meta = await buildBrand(slug);
    else if (type === 'scent') meta = await buildScent(slug);
    else if (type === 'page') meta = await buildStatic(String(q.path || ''));
    else return sendShell();

    if (meta.redirect) {
      res.setHeader('Cache-Control', 'public, s-maxage=3600');
      return res.redirect(301, meta.redirect);
    }
    if (meta.failed) return sendShell(); // API hiccup: serve the normal app, don't cache

    const siteName = await getSiteName();

    if (meta.notFound) {
      // Real HTTP 404 (not a soft-404). React still shows its own "not found" UI.
      const html = renderHtml(
        shell,
        { title: 'الصفحة غير موجودة', description: 'الصفحة المطلوبة غير موجودة.', canonicalPath: '/', body: '' },
        siteName,
        { noIndex: true },
      );
      res.status(404);
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=600');
      return res.send(html);
    }

    const html = renderHtml(shell, meta, siteName, { noIndex: false });
    res.status(200);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    // 5 min at the CDN, then refresh in the background: edits in the admin reach Google quickly
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=600');
    return res.send(html);
  } catch (err) {
    console.error('[ssr] fallback to plain shell:', err);
    return sendShell();
  }
}
