/** TEEB default configuration — used when DB fields are null/missing */

const DEFAULT_THEME = {
  primary: '#A63B54',
  secondary: '#C25D73',
  accent: '#A63B54',
  background: '#F8F6EF',
  surface: '#FFFFFF',
  text: '#232323',
  textMuted: '#64748b',
  border: '#E6B2BE',
  success: '#22c55e',
  warning: '#f59e0b',
  error: '#ef4444',
};

// Web-only extra colour. Never sent to the mobile client (see toPublicConfig).
const WEB_ONLY_THEME_DEFAULTS = { sale: '#E6533D' };

const DEFAULT_HOMEPAGE = {
  offerBeltVisible: true,
  sections: {
    bestSellers: { title: 'الأكثر مبيعاً', subtitle: '', visible: true },
    newArrivals: { title: 'وصل حديثاً', subtitle: '', visible: true },
    trending: { title: 'الأكثر رواجاً', subtitle: 'منتجات رائجة الآن', visible: true },
    featured: { title: 'منتجات مميزة', subtitle: 'مختارات من أفضل المنتجات', visible: true },
    categories: { title: 'الفئات', subtitle: '', visible: true },
  },
};

const DEFAULT_BRAND = {
  siteName: 'TEEB | طيب',
  siteShortName: 'TEEB',
  appName: 'TEEB | طيب',
  tagline: 'في زمن الكوبي خليك مع طيب',
  siteDescription: 'في زمن الكوبي خليك مع طيب — متجر العطور الفاخرة الأصلية',
  copyrightText: '© TEEB طيب. جميع الحقوق محفوظة.',
};

const DEFAULT_MEDIA = {
  logoUrl: '/Logo_light_192.png',
  logoDarkUrl: '/Logo_dark_192.png',
  logoMobileUrl: '/Logo_light_192.png',
  logoMobileDarkUrl: '/Logo_dark_192.png',
  faviconUrl: '/favicon.png',
  ogImageUrl: '/og-share.png',
};

const DEFAULT_SEO = {
  seoTitle: 'TEEB | طيب',
  seoDescription: 'في زمن الكوبي خليك مع طيب — متجر العطور الفاخرة الأصلية',
  ogTitle: 'TEEB | طيب',
  ogDescription: 'في زمن الكوبي خليك مع طيب — متجر العطور الفاخرة الأصلية',
};

const DEFAULT_FOOTER = {
  footerText: 'متجرك الإلكتروني — منتجات متنوعة بأسعار منافسة وتجربة تسوق سهلة.',
};

const HEX_COLOR = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

function isValidHexColor(value) {
  return typeof value === 'string' && HEX_COLOR.test(value.trim());
}

function mergeTheme(stored) {
  const base = { ...DEFAULT_THEME };
  if (!stored || typeof stored !== 'object') return { ...base, ...WEB_ONLY_THEME_DEFAULTS };
  for (const key of Object.keys(base)) {
    const v = stored[key];
    if (isValidHexColor(v)) base[key] = v.trim();
  }
  for (const [key, fallback] of Object.entries(WEB_ONLY_THEME_DEFAULTS)) {
    const v = stored[key];
    base[key] = isValidHexColor(v) ? v.trim() : fallback;
  }
  return base;
}

function mergeHomepage(stored) {
  const base = JSON.parse(JSON.stringify(DEFAULT_HOMEPAGE));
  if (!stored || typeof stored !== 'object') return base;
  if (typeof stored.offerBeltVisible === 'boolean') base.offerBeltVisible = stored.offerBeltVisible;
  if (stored.sections && typeof stored.sections === 'object') {
    for (const [key, section] of Object.entries(stored.sections)) {
      if (!section || typeof section !== 'object') continue;
      base.sections[key] = {
        ...base.sections[key],
        ...(section.title != null ? { title: String(section.title) } : {}),
        ...(section.subtitle != null ? { subtitle: String(section.subtitle) } : {}),
        ...(typeof section.visible === 'boolean' ? { visible: section.visible } : {}),
      };
    }
  }
  return base;
}

function pickUrl(value, fallback) {
  if (value && typeof value === 'string' && value.trim()) return value.trim();
  return fallback;
}

function mergeRecord(record) {
  const r = record || {};
  const theme = mergeTheme(r.themeConfig);
  const homepage = mergeHomepage(r.homepageConfig);

  return {
    ...r,
    siteName: r.siteName || DEFAULT_BRAND.siteName,
    siteShortName: r.siteShortName || DEFAULT_BRAND.siteShortName,
    appName: r.appName || DEFAULT_BRAND.appName,
    tagline: r.tagline || DEFAULT_BRAND.tagline,
    siteDescription: r.siteDescription || DEFAULT_SEO.seoDescription,
    copyrightText: r.copyrightText || DEFAULT_BRAND.copyrightText,
    logoUrl: pickUrl(r.logoUrl, DEFAULT_MEDIA.logoUrl),
    logoDarkUrl: pickUrl(r.logoDarkUrl, DEFAULT_MEDIA.logoDarkUrl),
    logoMobileUrl: pickUrl(r.logoMobileUrl, DEFAULT_MEDIA.logoMobileUrl),
    logoMobileDarkUrl: pickUrl(r.logoMobileDarkUrl, DEFAULT_MEDIA.logoMobileDarkUrl),
    faviconUrl: pickUrl(r.faviconUrl, DEFAULT_MEDIA.faviconUrl),
    ogImageUrl: pickUrl(r.ogImageUrl, DEFAULT_MEDIA.ogImageUrl),
    ogTitle: r.ogTitle || r.seoTitle || DEFAULT_SEO.ogTitle,
    ogDescription: r.ogDescription || r.seoDescription || DEFAULT_SEO.ogDescription,
    seoTitle: r.seoTitle || DEFAULT_SEO.seoTitle,
    seoDescription: r.seoDescription || DEFAULT_SEO.seoDescription,
    footerText: r.footerText || DEFAULT_FOOTER.footerText,
    themeConfig: theme,
    homepageConfig: homepage,
  };
}

function toPublicConfig(merged, { client = 'web' } = {}) {
  const isMobile = client === 'mobile';

  const media = isMobile
    ? {
        logoUrl: merged.logoMobileUrl || merged.logoUrl,
        logoDarkUrl: merged.logoMobileDarkUrl || merged.logoDarkUrl,
        logoMobileUrl: merged.logoMobileUrl || merged.logoUrl,
        logoMobileDarkUrl: merged.logoMobileDarkUrl || merged.logoDarkUrl,
      }
    : {
        logoUrl: merged.logoUrl,
        logoDarkUrl: merged.logoDarkUrl,
        faviconUrl: merged.faviconUrl,
        ogImageUrl: merged.ogImageUrl,
      };

  return {
    brand: {
      siteName: merged.siteName,
      siteShortName: merged.siteShortName,
      appName: merged.appName,
      tagline: merged.tagline,
      description: merged.siteDescription,
      copyrightText: merged.copyrightText,
    },
    media,
    // mobile payload stays byte-identical to before: web-only keys are stripped
    theme: isMobile
      ? Object.fromEntries(Object.entries(merged.themeConfig).filter(([k]) => !(k in WEB_ONLY_THEME_DEFAULTS)))
      : merged.themeConfig,
    contact: {
      phone: merged.contactPhone,
      email: merged.contactEmail,
      whatsapp: merged.whatsappUrl,
      address: merged.address || null,
      mapUrl: merged.mapUrl || null,
    },
    social: {
      facebook: merged.facebookUrl || null,
      instagram: merged.instagramUrl || null,
      tiktok: merged.tiktokUrl || null,
      twitter: merged.twitterUrl || null,
      youtube: merged.youtubeUrl || null,
    },
    seo: {
      title: merged.seoTitle,
      description: merged.seoDescription,
      ogTitle: merged.ogTitle,
      ogDescription: merged.ogDescription,
      ogImageUrl: merged.ogImageUrl,
    },
    content: {
      aboutUsText: merged.aboutUsText,
      shippingOfferText: merged.shippingOfferText,
      footerText: merged.footerText,
    },
    homepage: merged.homepageConfig,
    footerLinks: merged.footerLinks || null,
  };
}

function toAbsoluteAssetUrl(url, baseUrl = 'https://www.6eeb.com') {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
  const base = String(baseUrl).replace(/\/$/, '');
  return `${base}${trimmed.startsWith('/') ? trimmed : `/${trimmed}`}`;
}

function buildWebManifest(publicConfig, baseUrl = 'https://www.6eeb.com') {
  const brand = publicConfig?.brand || DEFAULT_BRAND;
  const media = publicConfig?.media || DEFAULT_MEDIA;
  const theme = publicConfig?.theme || DEFAULT_THEME;
  const favicon = media.faviconUrl || DEFAULT_MEDIA.faviconUrl;
  const logo512 = media.logoUrl || '/Logo_512.png';

  return {
    name: brand.siteName || brand.appName || DEFAULT_BRAND.siteName,
    short_name: brand.siteShortName || DEFAULT_BRAND.siteShortName,
    description: brand.description || brand.tagline || DEFAULT_BRAND.siteDescription,
    start_url: '/',
    display: 'standalone',
    background_color: theme.background || DEFAULT_THEME.background,
    theme_color: theme.primary || DEFAULT_THEME.primary,
    icons: [
      {
        src: toAbsoluteAssetUrl(favicon, baseUrl),
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: toAbsoluteAssetUrl(logo512, baseUrl),
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any maskable',
      },
    ].filter((icon) => icon.src),
  };
}

module.exports = {
  DEFAULT_THEME,
  DEFAULT_HOMEPAGE,
  DEFAULT_BRAND,
  DEFAULT_MEDIA,
  DEFAULT_SEO,
  mergeRecord,
  mergeTheme,
  mergeHomepage,
  toPublicConfig,
  toAbsoluteAssetUrl,
  buildWebManifest,
  isValidHexColor,
};
