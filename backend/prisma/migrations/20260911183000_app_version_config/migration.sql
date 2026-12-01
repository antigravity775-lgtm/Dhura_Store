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
