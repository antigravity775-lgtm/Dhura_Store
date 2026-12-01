-- =====================================================================
-- TEEB database upgrade: old schema -> new schema (20 migrations, in order)
-- Equivalent to `npx prisma migrate deploy`. Use ONLY if migrate deploy is not
-- an option (see DB-UPGRADE.md). Back up first. Run top to bottom, once.
-- Wrapped in ONE transaction: if anything fails, nothing is applied. Run it ONCE
-- (CREATE TYPE / CREATE TABLE are not re-runnable after a successful run).
-- =====================================================================
BEGIN;

-- ---------- 20260901110000_site_customization_config ----------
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

-- ---------- 20260901140000_user_preferred_language ----------
-- Add user-level language preference (Arabic default)
CREATE TYPE "PreferredLanguage" AS ENUM ('ar', 'en');

ALTER TABLE "User" ADD COLUMN "preferredLanguage" "PreferredLanguage" NOT NULL DEFAULT 'ar';

-- ---------- 20260901150000_theme_logo_urls ----------
-- Theme-aware logo defaults: light + dark variants (TEEB)
-- Only replaces null values or legacy /Logo_192.png paths — keeps custom Cloudinary uploads.

UPDATE "SystemSetting"
SET
  "logoUrl" = CASE
    WHEN "logoUrl" IS NULL OR BTRIM("logoUrl") = '' OR "logoUrl" IN ('/Logo_192.png', '/Logo.png')
      THEN '/Logo_light_192.png'
    ELSE "logoUrl"
  END,
  "logoDarkUrl" = CASE
    WHEN "logoDarkUrl" IS NULL OR BTRIM("logoDarkUrl") = '' OR "logoDarkUrl" IN ('/Logo_192.png', '/Logo.png', '/Logo_light_192.png')
      THEN '/Logo_dark_192.png'
    ELSE "logoDarkUrl"
  END,
  "logoMobileUrl" = CASE
    WHEN "logoMobileUrl" IS NULL OR BTRIM("logoMobileUrl") = '' OR "logoMobileUrl" IN ('/Logo_192.png', '/Logo.png')
      THEN '/Logo_light_192.png'
    ELSE "logoMobileUrl"
  END
WHERE "id" = 'global';

-- ---------- 20260901160000_separate_mobile_media ----------
-- Separate mobile branding assets from website assets
ALTER TABLE "SystemSetting" ADD COLUMN IF NOT EXISTS "logoMobileDarkUrl" TEXT;

-- Seed mobile dark logo from existing mobile light or dark web logo when unset
UPDATE "SystemSetting"
SET "logoMobileDarkUrl" = COALESCE(
  NULLIF(BTRIM("logoMobileDarkUrl"), ''),
  NULLIF(BTRIM("logoDarkUrl"), ''),
  '/Logo_dark_192.png'
)
WHERE "id" = 'global';

-- Ensure mobile light logo has its own default (no longer inherits web at DB level)
UPDATE "SystemSetting"
SET "logoMobileUrl" = COALESCE(
  NULLIF(BTRIM("logoMobileUrl"), ''),
  '/Logo_light_192.png'
)
WHERE "id" = 'global';

-- ---------- 20260902120000_add_scent_system ----------
-- Additive migration: Scent catalog + ProductScent junction (many-to-many).
-- Does NOT modify or delete any existing data.

CREATE TABLE "Scent" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "imageUrl" TEXT,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Scent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ProductScent" (
    "productId" UUID NOT NULL,
    "scentId" UUID NOT NULL,

    CONSTRAINT "ProductScent_pkey" PRIMARY KEY ("productId","scentId")
);

CREATE UNIQUE INDEX "Scent_slug_key" ON "Scent"("slug");
CREATE INDEX "Scent_isActive_sortOrder_idx" ON "Scent"("isActive", "sortOrder");
CREATE INDEX "Scent_name_idx" ON "Scent"("name");
CREATE INDEX "ProductScent_scentId_idx" ON "ProductScent"("scentId");

ALTER TABLE "ProductScent" ADD CONSTRAINT "ProductScent_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProductScent" ADD CONSTRAINT "ProductScent_scentId_fkey" FOREIGN KEY ("scentId") REFERENCES "Scent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ---------- 20260902193000_add_product_is_trending ----------
-- Add manual trending flag for merchandising (Phase 1)
ALTER TABLE "Product" ADD COLUMN "isTrending" BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX "Product_status_isTrending_createdAt_idx" ON "Product"("status", "isTrending", "createdAt" DESC);

-- ---------- 20260902200000_banner_peek_products ----------
-- Hero banner peek product cards (admin-picked, max 2 per banner)
ALTER TABLE "Banner" ADD COLUMN "peekProductIds" JSONB;

-- ---------- 20260903200000_product_variant_image_url ----------
-- AlterTable
ALTER TABLE "ProductVariant" ADD COLUMN IF NOT EXISTS "imageUrl" TEXT;

-- ---------- 20260903210000_category_attribute_options ----------
-- Add CategoryAttribute.options for SELECT / MULTI_SELECT attribute definitions.
-- Prisma schema had this field but no migration was committed earlier.

ALTER TABLE "CategoryAttribute" ADD COLUMN IF NOT EXISTS "options" TEXT;

-- ---------- 20260903220000_drop_product_seller_id ----------
-- Legacy marketplace column; catalog is single-store and Prisma schema no longer models sellerId.
ALTER TABLE "Product" DROP CONSTRAINT IF EXISTS "Product_sellerId_fkey";
DROP INDEX IF EXISTS "Product_sellerId_createdAt_idx";
DROP INDEX IF EXISTS "Product_sellerId_idx";
ALTER TABLE "Product" DROP COLUMN IF EXISTS "sellerId";

-- ---------- 20260904160000_system_setting_exchange_rates ----------
-- Persist shopper display exchange rates on SystemSetting (was sidecar JSON file).
ALTER TABLE "SystemSetting" ADD COLUMN IF NOT EXISTS "exchangeRates" JSONB;

-- ---------- 20260904180000_push_notifications_foundation ----------
-- Push notification foundation: device tokens, prefs, inbox, delivery outbox

CREATE TYPE "DevicePlatform" AS ENUM ('ios', 'android', 'unknown');
CREATE TYPE "NotificationDeliveryStatus" AS ENUM ('pending', 'sent', 'failed', 'invalid_token');

CREATE TABLE "DeviceToken" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "userId" UUID NOT NULL,
    "token" TEXT NOT NULL,
    "platform" "DevicePlatform" NOT NULL DEFAULT 'unknown',
    "appVersion" TEXT,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DeviceToken_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "DeviceToken_token_key" ON "DeviceToken"("token");
CREATE INDEX "DeviceToken_userId_idx" ON "DeviceToken"("userId");

CREATE TABLE "NotificationPreference" (
    "userId" UUID NOT NULL,
    "ordersEnabled" BOOLEAN NOT NULL DEFAULT true,
    "engagementEnabled" BOOLEAN NOT NULL DEFAULT true,
    "marketingEnabled" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "NotificationPreference_pkey" PRIMARY KEY ("userId")
);

CREATE TABLE "Notification" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "userId" UUID NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "data" JSONB,
    "dedupeKey" TEXT NOT NULL,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Notification_dedupeKey_key" ON "Notification"("dedupeKey");
CREATE INDEX "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt" DESC);
CREATE INDEX "Notification_userId_readAt_idx" ON "Notification"("userId", "readAt");

CREATE TABLE "NotificationDelivery" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "notificationId" UUID NOT NULL,
    "deviceTokenId" UUID NOT NULL,
    "status" "NotificationDeliveryStatus" NOT NULL DEFAULT 'pending',
    "providerResponse" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "NotificationDelivery_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "NotificationDelivery_notificationId_deviceTokenId_key" ON "NotificationDelivery"("notificationId", "deviceTokenId");
CREATE INDEX "NotificationDelivery_status_createdAt_idx" ON "NotificationDelivery"("status", "createdAt");

ALTER TABLE "DeviceToken" ADD CONSTRAINT "DeviceToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "NotificationPreference" ADD CONSTRAINT "NotificationPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "NotificationDelivery" ADD CONSTRAINT "NotificationDelivery_notificationId_fkey" FOREIGN KEY ("notificationId") REFERENCES "Notification"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "NotificationDelivery" ADD CONSTRAINT "NotificationDelivery_deviceTokenId_fkey" FOREIGN KEY ("deviceTokenId") REFERENCES "DeviceToken"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ---------- 20260905120000_order_idempotency_key ----------
-- AlterTable
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "idempotencyKey" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Order_buyerId_idempotencyKey_key" ON "Order"("buyerId", "idempotencyKey");

-- ---------- 20260905140000_product_status_created_at_index ----------
-- CreateIndex
CREATE INDEX IF NOT EXISTS "Product_status_createdAt_idx" ON "Product"("status", "createdAt" DESC);

-- ---------- 20260905150000_notification_channels_campaigns ----------
-- CreateEnum
CREATE TYPE "NotificationChannel" AS ENUM ('orders', 'engagement', 'marketing', 'system');

-- CreateEnum
CREATE TYPE "NotificationCampaignAudience" AS ENUM ('all_customers', 'admins');

-- AlterTable
ALTER TABLE "Notification" ADD COLUMN "channel" "NotificationChannel" NOT NULL DEFAULT 'orders';

-- CreateIndex
CREATE INDEX "Notification_channel_createdAt_idx" ON "Notification"("channel", "createdAt" DESC);

-- CreateTable
CREATE TABLE "NotificationCampaign" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "data" JSONB,
    "channel" "NotificationChannel" NOT NULL,
    "audience" "NotificationCampaignAudience" NOT NULL,
    "createdById" UUID NOT NULL,
    "sentCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NotificationCampaign_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "NotificationCampaign_createdAt_idx" ON "NotificationCampaign"("createdAt" DESC);

-- AddForeignKey
ALTER TABLE "NotificationCampaign" ADD CONSTRAINT "NotificationCampaign_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ---------- 20260905160000_notification_marketing_default_on ----------
-- Default marketing channel ON for new preference rows (customer can opt out in app settings).
ALTER TABLE "NotificationPreference" ALTER COLUMN "marketingEnabled" SET DEFAULT true;

-- ---------- 20260910120000_banner_placement_ticker ----------
-- Add dedicated scrolling belt placement above the hero
ALTER TYPE "BannerPlacement" ADD VALUE IF NOT EXISTS 'ticker';

-- ---------- 20260911183000_app_version_config ----------
-- CreateTable
CREATE TABLE "AppVersionConfig" (
    "id" UUID NOT NULL,
    "platform" TEXT NOT NULL,
    "latestVersion" TEXT NOT NULL,
    "minimumVersion" TEXT NOT NULL,
    "forceUpdate" BOOLEAN NOT NULL DEFAULT false,
    "storeUrl" TEXT,
    "releaseNotes" TEXT,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AppVersionConfig_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AppVersionConfig_platform_key" ON "AppVersionConfig"("platform");

-- CreateIndex
CREATE INDEX "AppVersionConfig_platform_enabled_idx" ON "AppVersionConfig"("platform", "enabled");

-- Safe seed aligned with current Mobile app.json version 1.1.0 (no force)
INSERT INTO "AppVersionConfig" ("id", "platform", "latestVersion", "minimumVersion", "forceUpdate", "storeUrl", "releaseNotes", "enabled", "createdAt", "updatedAt")
VALUES
  (gen_random_uuid(), 'android', '1.1.0', '1.1.0', false, NULL, NULL, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'ios', '1.1.0', '1.1.0', false, NULL, NULL, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("platform") DO NOTHING;

-- ---------- 20260915220000_banner_ticker_speed ----------
-- Ticker marquee speed (pixels per second). Ignored for non-ticker placements.
ALTER TABLE "Banner" ADD COLUMN IF NOT EXISTS "tickerSpeed" INTEGER NOT NULL DEFAULT 55;

-- ---------- 20260919200000_user_deleted_at ----------
-- AlterTable
ALTER TABLE "User" ADD COLUMN "deletedAt" TIMESTAMP(3);

COMMIT;
