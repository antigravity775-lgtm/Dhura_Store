-- Site customization: extend SystemSetting (additive, preserves existing data)
ALTER TABLE "SystemSetting" ADD COLUMN IF NOT EXISTS "siteName" TEXT NOT NULL DEFAULT 'TEEB | طيب';
ALTER TABLE "SystemSetting" ADD COLUMN IF NOT EXISTS "siteShortName" TEXT NOT NULL DEFAULT 'TEEB';
ALTER TABLE "SystemSetting" ADD COLUMN IF NOT EXISTS "appName" TEXT NOT NULL DEFAULT 'TEEB | طيب';
ALTER TABLE "SystemSetting" ADD COLUMN IF NOT EXISTS "tagline" TEXT NOT NULL DEFAULT 'في زمن الكوبي خليك مع طيب';
ALTER TABLE "SystemSetting" ADD COLUMN IF NOT EXISTS "siteDescription" TEXT;
ALTER TABLE "SystemSetting" ADD COLUMN IF NOT EXISTS "copyrightText" TEXT;
ALTER TABLE "SystemSetting" ADD COLUMN IF NOT EXISTS "logoUrl" TEXT;
ALTER TABLE "SystemSetting" ADD COLUMN IF NOT EXISTS "logoDarkUrl" TEXT;
ALTER TABLE "SystemSetting" ADD COLUMN IF NOT EXISTS "logoMobileUrl" TEXT;
ALTER TABLE "SystemSetting" ADD COLUMN IF NOT EXISTS "faviconUrl" TEXT;
ALTER TABLE "SystemSetting" ADD COLUMN IF NOT EXISTS "ogImageUrl" TEXT;
ALTER TABLE "SystemSetting" ADD COLUMN IF NOT EXISTS "ogTitle" TEXT;
ALTER TABLE "SystemSetting" ADD COLUMN IF NOT EXISTS "ogDescription" TEXT;
ALTER TABLE "SystemSetting" ADD COLUMN IF NOT EXISTS "address" TEXT;
ALTER TABLE "SystemSetting" ADD COLUMN IF NOT EXISTS "mapUrl" TEXT;
ALTER TABLE "SystemSetting" ADD COLUMN IF NOT EXISTS "youtubeUrl" TEXT;
ALTER TABLE "SystemSetting" ADD COLUMN IF NOT EXISTS "footerText" TEXT;
ALTER TABLE "SystemSetting" ADD COLUMN IF NOT EXISTS "footerLinks" JSONB;
ALTER TABLE "SystemSetting" ADD COLUMN IF NOT EXISTS "themeConfig" JSONB;
ALTER TABLE "SystemSetting" ADD COLUMN IF NOT EXISTS "homepageConfig" JSONB;

-- Seed TEEB defaults on existing global row (only fills nulls / empty branding)
UPDATE "SystemSetting"
SET
  "siteName" = COALESCE(NULLIF("siteName", ''), 'TEEB | طيب'),
  "siteShortName" = COALESCE(NULLIF("siteShortName", ''), 'TEEB'),
  "appName" = COALESCE(NULLIF("appName", ''), 'TEEB | طيب'),
  "tagline" = COALESCE(NULLIF("tagline", ''), 'في زمن الكوبي خليك مع طيب'),
  "seoTitle" = COALESCE("seoTitle", 'TEEB | طيب'),
  "seoDescription" = COALESCE("seoDescription", 'في زمن الكوبي خليك مع طيب — متجر العطور الفاخرة الأصلية'),
  "copyrightText" = COALESCE("copyrightText", '© TEEB طيب. جميع الحقوق محفوظة.'),
  "themeConfig" = COALESCE("themeConfig", '{"primary":"#A63B54","secondary":"#C25D73","accent":"#A63B54","background":"#F8F6EF","surface":"#FFFFFF","text":"#232323","textMuted":"#64748b","border":"#E6B2BE","success":"#22c55e","warning":"#f59e0b","error":"#ef4444"}'::jsonb),
  "homepageConfig" = COALESCE("homepageConfig", '{"offerBeltVisible":true,"sections":{"bestSellers":{"title":"الأكثر مبيعاً","subtitle":"","visible":true},"newArrivals":{"title":"وصل حديثاً","subtitle":"","visible":true},"featured":{"title":"منتجات مميزة","subtitle":"مختارات من أفضل المنتجات","visible":true},"categories":{"title":"الفئات","subtitle":"","visible":true}}}'::jsonb)
WHERE "id" = 'global';
