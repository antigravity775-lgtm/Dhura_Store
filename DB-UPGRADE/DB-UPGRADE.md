# TEEB — Database upgrade (old schema → new schema)

Order of work: **backup → check → migrate → generate → verify → seed → deploy backend → deploy front-end.**
All commands run from the `backend/` folder unless stated. Needs `DATABASE_URL` and `DIRECT_URL` in `backend/.env`
(migrations use `DIRECT_URL`, the non-pooled Supabase connection).

## What changes in the database (20 migrations)

| Area | Change |
|---|---|
| **Removed (destructive)** | `Product.sellerId` column + its FK/indexes dropped (seller dashboard no longer exists). Cannot be undone except from a backup. |
| Scents (new feature) | New tables `Scent`, `ProductScent`; new column `Product.isTrending` + indexes |
| Site customization | `SystemSetting` gets branding/theme/logo/homepage/SEO/exchange-rate columns. Existing `global` row is filled with **TEEB** defaults (name, tagline, rose theme) only where values are empty |
| Notifications | New tables `DeviceToken`, `NotificationPreference`, `Notification`, `NotificationCampaign`, `NotificationDelivery` + 4 enums |
| App versions | New table `AppVersionConfig` |
| Orders | `Order.idempotencyKey` + unique index `(buyerId, idempotencyKey)` |
| Users | `User.preferredLanguage` (default `ar`), `User.deletedAt` |
| Banners | `BannerPlacement` enum gets `ticker`; `Banner.peekProductIds`, `Banner.tickerSpeed` |
| Catalog | `ProductVariant.imageUrl`, `CategoryAttribute.options`, new `Product(status, createdAt)` index |

## 0) Back up first (do not skip)

```bash
node scripts/export-app-backup.js      # app-level JSON snapshot  -> backend/backups/
node scripts/pg-dump-backup.js         # full pg_dump via DIRECT_URL (needs pg_dump installed)
```
Also download a copy from the Supabase dashboard if you can. See `backend/docs/BACKUP_AND_RESTORE.md`.
Best practice: run steps 1–4 once on a **throwaway copy** of the database first, then on production.

## 1) Check what the database already knows

Run in the Supabase SQL editor:

```sql
SELECT migration_name, finished_at FROM _prisma_migrations ORDER BY migration_name;
```

* Shows the 3 old migrations (`..._baseline_existing_schema`, `..._upgrade_catalog_v2`, `..._drop_legacy_product_image_columns`) → use **Path A**.
* Table missing or empty → use **Path B**.

## 2) Apply

### Path A — Prisma history exists (preferred)

```bash
npx prisma migrate status      # should list 20 pending migrations
npx prisma migrate deploy      # applies them in order
```

### Path B — no Prisma history

1. Open `DB-UPGRADE/teeb-upgrade.sql`, paste it in the Supabase SQL editor and run it **once**
   (it is one transaction: if anything fails, nothing is applied).
2. Tell Prisma those migrations are already applied.

   PowerShell:
   ```powershell
   $names = @("20260101000000_baseline_existing_schema","20260828110456_upgrade_catalog_v2","20260829133000_drop_legacy_product_image_columns") + (Get-Content ..\DB-UPGRADE\migration-names.txt)
   foreach ($m in $names) { npx prisma migrate resolve --applied $m }
   ```
   bash:
   ```bash
   for m in 20260101000000_baseline_existing_schema 20260828110456_upgrade_catalog_v2 20260829133000_drop_legacy_product_image_columns $(cat ../DB-UPGRADE/migration-names.txt); do
     npx prisma migrate resolve --applied "$m"
   done
   ```

Never use `prisma migrate reset` or `prisma db push` on the live database.

## 3) Regenerate the client and confirm

```bash
npx prisma generate
npx prisma migrate status      # expect: "Database schema is up to date!"
```

## 4) Verify (SQL editor)

```sql
-- 8 new tables expected
SELECT table_name FROM information_schema.tables
WHERE table_schema='public' AND table_name IN
 ('Scent','ProductScent','DeviceToken','Notification','NotificationPreference','NotificationCampaign','NotificationDelivery','AppVersionConfig');

-- expect 0 rows (legacy columns gone)
SELECT column_name FROM information_schema.columns
WHERE table_name='Product' AND column_name IN ('sellerId','mainImageUrl','isHidden');

-- expect TEEB | طيب, TEEB, tagline ending in "طيب", theme primary #A63B54
SELECT "siteName","siteShortName","tagline","logoUrl","logoDarkUrl","themeConfig"->>'primary' AS primary_color
FROM "SystemSetting" WHERE id='global';
```

If the last query returns no row, the store-info row has a different `id`; the branding columns will then
come from the app defaults (already TEEB) and nothing else is needed.

## 5) Seed the new scents list (safe to re-run)

```bash
node src/scripts/seedScents.js
```
Then attach scents to products from Admin → عائلات العطور (to manage families) and Admin → المنتجات (to attach them).

## 6) Deploy

1. **Backend first**, with the environment variables from `backend/.env.example`. New or newly used ones:
   `EXPO_ACCESS_TOKEN` (push notifications), `GEMINI_API_KEY` (chat assistant), `PUBLIC_URL`, `USD_TO_SAR_RATE`.
   Existing `CLOUDINARY_*`, `JWT_*`, `DATABASE_URL`, `DIRECT_URL` stay as they are.
2. **Then the front-end** (`Front-End/`). Build vars used by `api/ssr.js` and the sitemap script:
   `SSR_API_URL`, `SITEMAP_API_URL`.

## Rollback

There are no down-migrations. To roll back, restore the backup from step 0
(`backend/docs/BACKUP_AND_RESTORE.md`) and redeploy the previous code.
