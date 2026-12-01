-- Ticker marquee speed (pixels per second). Ignored for non-ticker placements.
ALTER TABLE "Banner" ADD COLUMN IF NOT EXISTS "tickerSpeed" INTEGER NOT NULL DEFAULT 55;
