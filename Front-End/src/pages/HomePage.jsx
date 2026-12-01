/**
 * HomePage — الصفحة الرئيسية (نمط Shein — منتجات عمودية)
 */

import React, { useCallback, useEffect, useMemo } from 'react';
import Layout from '../components/Layout';
import SEO from '../components/SEO';
import BrandIntroOverlay from '../components/BrandIntroOverlay';
import CategoryIconGrid from '../components/CategoryIconGrid';
import ScentBelt from '../components/ScentBelt';
import HeroSection from '../components/HeroSection';
import BannerRenderer from '../components/BannerRenderer';
import PromoBannerMosaic from '../components/PromoBannerMosaic';
import ProductVerticalSection from '../components/ProductVerticalSection';
import HomeServiceBar from '../components/HomeServiceBar';
import HomeProductFeed from '../components/HomeProductFeed';
import { useFavorites } from '../context/FavoritesContext';
import { useCart } from '../context/CartContext';
import { useSiteConfig } from '../context/SiteConfigContext';
import { useCategories, useScents, useProductsInfinite } from '../hooks/useProducts';
import { useHomeProducts } from '../hooks/useHomeProducts';
import { mapStorefrontProduct } from '../utils/mapStorefrontProduct';
import { buildOrganizationSchema, buildWebSiteSchema } from '../utils/structuredData';

const SECTION_PREVIEW_COUNT = 6;
const FEED_PAGE_SIZE = 24;

const HomePage = () => {
  const { isFavorite, toggleFavorite } = useFavorites();
  const { config } = useSiteConfig();

  const shippingOfferText = config.content?.shippingOfferText || '';
  const homeSections = config.homepage?.sections || {};

  useEffect(() => {
    if (window.location.search.includes('scrollTo=categories')) {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setTimeout(() => {
        const el = document.getElementById('categories-section');
        if (el) {
          el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
          window.history.replaceState({}, document.title, window.location.pathname);
        }
      }, 100);
    }
  }, []);

  const { data: categories, isLoading: categoriesLoading } = useCategories();
  const { data: scents, isLoading: scentsLoading } = useScents({ limit: 10 });

  const {
    featuredOffers,
    newArrivals,
    featuredProducts,
    trendingProducts,
    categorySections,
    catalogProducts,
    isLoading: productsLoading,
    error: productsError,
  } = useHomeProducts(categories);

  const showSkeleton = productsLoading;

  const mapWithFavorites = useCallback(
    (list) =>
      list.map((p) => ({
        ...mapStorefrontProduct(p),
        isFavorite: isFavorite(p.id),
      })),
    [isFavorite],
  );

  const {
    data: feedRaw,
    isLoading: feedLoading,
    isLoadingMore: feedLoadingMore,
    isReachingEnd: feedReachingEnd,
    setSize: setFeedSize,
  } = useProductsInfinite({ pageSize: FEED_PAGE_SIZE });

  const findOriginalProduct = useCallback(
    (p) =>
      catalogProducts.find((prod) => String(prod.id) === String(p.id)) ||
      feedRaw.find((prod) => String(prod.id) === String(p.id)),
    [catalogProducts, feedRaw],
  );

  const { addToCart } = useCart();
  const handleQuickAdd = useCallback(
    (p) => {
      const originalProduct = findOriginalProduct(p);
      if (originalProduct) addToCart(originalProduct, 1);
    },
    [findOriginalProduct, addToCart],
  );

  const handleFavoriteToggle = useCallback(
    (p) => {
      const originalProduct = findOriginalProduct(p);
      if (originalProduct) toggleFavorite(originalProduct);
    },
    [findOriginalProduct, toggleFavorite],
  );

  const handleLoadMore = useCallback(() => {
    setFeedSize((n) => n + 1);
  }, [setFeedSize]);

  const homeJsonLd = useMemo(
    () => [buildOrganizationSchema(config), buildWebSiteSchema(config)],
    [config],
  );

  const offersTitle = homeSections.bestSellers?.title || 'تخفيضات سريعة';

  // The infinite feed lists the whole catalog, minus what the sections above already show.
  const feedProducts = useMemo(() => {
    const shown = new Set();
    const mark = (list) => (list || []).slice(0, SECTION_PREVIEW_COUNT).forEach((p) => shown.add(String(p.id)));
    mark(featuredOffers);
    mark(newArrivals);
    mark(trendingProducts);
    mark(featuredProducts);
    categorySections.slice(0, 2).forEach((section) => mark(section.products));

    return mapWithFavorites(feedRaw.filter((p) => !shown.has(String(p.id))));
  }, [
    feedRaw,
    categorySections,
    featuredOffers,
    newArrivals,
    featuredProducts,
    trendingProducts,
    mapWithFavorites,
  ]);

  return (
    <Layout homeMarketplace>
      <BrandIntroOverlay />
      <SEO jsonLd={homeJsonLd} />

      <div className="bg-site-bg dark:bg-site-bg-dark">
        <BannerRenderer placement="ticker" />
        <HeroSection />
        <HomeServiceBar
          shippingSubtitle={shippingOfferText.trim() || 'على الطلبات المؤهلة'}
        />

        {homeSections.categories?.visible !== false && (
          <CategoryIconGrid
            categories={categories}
            isLoading={categoriesLoading}
          />
        )}

        <div className="px-2 sm:px-4 lg:px-8 max-w-7xl mx-auto pt-2 pb-4 md:pb-10 space-y-2 sm:space-y-3">
          <PromoBannerMosaic placement="promo_home" maxTiles={3} />

          {productsError && (
            <div className="rounded-sm border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              تعذر تحميل المنتجات حالياً: {productsError.message || 'حدث خطأ غير متوقع'}
            </div>
          )}

          {featuredOffers.length > 0 && homeSections.bestSellers?.visible !== false && (
            <ProductVerticalSection
              variant="flash"
              title={offersTitle}
              viewAllHref="/products?promoted=true"
              products={mapWithFavorites(featuredOffers)}
              isLoading={showSkeleton}
              loadingCount={SECTION_PREVIEW_COUNT}
              limit={SECTION_PREVIEW_COUNT}
              onFavorite={handleFavoriteToggle}
              onQuickAdd={handleQuickAdd}
            />
          )}

          {newArrivals.length > 0 && homeSections.newArrivals?.visible !== false && (
            <ProductVerticalSection
              title={homeSections.newArrivals?.title || 'وصل حديثاً'}
              viewAllHref="/products?sort=newest"
              products={mapWithFavorites(newArrivals)}
              isLoading={showSkeleton}
              loadingCount={SECTION_PREVIEW_COUNT}
              limit={SECTION_PREVIEW_COUNT}
              onFavorite={handleFavoriteToggle}
              onQuickAdd={handleQuickAdd}
            />
          )}

          {trendingProducts.length > 0 && homeSections.trending?.visible !== false && (
            <ProductVerticalSection
              title={homeSections.trending?.title || 'الأكثر رواجاً'}
              viewAllHref="/products?trending=true"
              products={mapWithFavorites(trendingProducts)}
              isLoading={showSkeleton}
              loadingCount={SECTION_PREVIEW_COUNT}
              limit={SECTION_PREVIEW_COUNT}
              onFavorite={handleFavoriteToggle}
              onQuickAdd={handleQuickAdd}
            />
          )}

          {homeSections.scents?.visible !== false && (
            <ScentBelt
              scents={scents}
              isLoading={scentsLoading}
              title={homeSections.scents?.title || 'الروائح'}
              variant="marketplace"
            />
          )}

          {featuredProducts.length > 0 && homeSections.featured?.visible !== false && (
            <ProductVerticalSection
              title={homeSections.featured?.title || 'منتجات مميزة'}
              viewAllHref="/products"
              products={mapWithFavorites(featuredProducts)}
              isLoading={showSkeleton}
              loadingCount={SECTION_PREVIEW_COUNT}
              limit={SECTION_PREVIEW_COUNT}
              onFavorite={handleFavoriteToggle}
              onQuickAdd={handleQuickAdd}
            />
          )}

          {categorySections.length > 0 && (
            <section className="space-y-2" aria-label="منتجات حسب الفئة">
              {categorySections.slice(0, 2).map((section) => (
                <ProductVerticalSection
                  key={section.id}
                  title={section.name}
                  viewAllHref={
                    section.slug
                      ? `/category/${encodeURIComponent(section.slug || section.name)}`
                      : `/category/${encodeURIComponent(section.name)}`
                  }
                  products={mapWithFavorites(section.products)}
                  isLoading={showSkeleton}
                  loadingCount={SECTION_PREVIEW_COUNT}
                  limit={SECTION_PREVIEW_COUNT}
                  onFavorite={handleFavoriteToggle}
              onQuickAdd={handleQuickAdd}
                />
              ))}
            </section>
          )}

          <HomeProductFeed
            title="قد يعجبك"
            products={feedProducts}
            isLoading={feedLoading || showSkeleton}
            loadingCount={FEED_PAGE_SIZE}
            onFavorite={handleFavoriteToggle}
            onQuickAdd={handleQuickAdd}
            viewAllHref="/products"
            isLoadingMore={feedLoadingMore}
            isReachingEnd={feedReachingEnd}
            onLoadMore={handleLoadMore}
          />
        </div>
      </div>
    </Layout>
  );
};

export default HomePage;
