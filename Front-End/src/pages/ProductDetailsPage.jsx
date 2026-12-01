import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Heart,
  Share2,
  ShoppingBag,
  ShoppingCart,
  Truck,
  ChevronDown,
  ShieldCheck,
} from "lucide-react";
import Layout from "../components/Layout";
import SEO from "../components/SEO";
import RelatedProducts from "../components/RelatedProducts";
import BannerRenderer from "../components/BannerRenderer";
import ProductGallery from "../components/product/ProductGallery";
import ProductOptions from "../components/product/ProductOptions";
import PriceBlock from "../components/product/PriceBlock";
import WhatsAppIcon from "../components/WhatsAppIcon";
import Breadcrumbs from "../components/Breadcrumbs";
import ProductInfoSections from "../components/product/ProductInfoSections";
import OrderMethodSelector from "../components/OrderMethodSelector";
import StickyBuyBar from "../components/product/StickyBuyBar";
import ProductReviews, { Stars } from "../components/product/ProductReviews";
import ProductSkeleton from "../components/product/ProductSkeleton";
import {
  FOCUS_RING,
  ICON_BUTTON,
  INK_BUTTON,
  MUTED_TEXT,
} from "../components/product/pdpStyles";
import * as api from "../services/api";
import { useProduct } from "../hooks/useProducts";
import { useProductSelection } from "../hooks/useProductSelection";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { useSiteConfig } from "../context/SiteConfigContext";
import { useLocale } from "../context/LocaleContext";
import { useCart } from "../context/CartContext";
import { useFavorites } from "../context/FavoritesContext";
import { useFormatDisplayPrice } from "../context/CurrencyContext";
import { buildProductSchema } from "../utils/structuredData";
import {
  resolveWhatsAppBaseUrl,
  buildWhatsAppUrl,
  buildProductWhatsAppMessage,
} from "../utils/whatsappOrder";
import { trackViewItem, trackAddToCart } from "../utils/analytics";
import { formatVariantLabel, getVariantOptionsLabelMap } from "../utils/variantOptions";
import {
  buildDisplaySpecs,
  buildGalleryImages,
  findGalleryIndex,
  summarizeReviews,
} from "../utils/productDetails";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function PageShell({ children }) {
  return <main className="min-h-[70vh] text-stone-900 dark:text-stone-100">{children}</main>;
}

function ExpandableDescription({ text, t }) {
  const trimmed = text?.trim() || "";
  const [expanded, setExpanded] = useState(false);
  const [needsToggle, setNeedsToggle] = useState(false);
  const textRef = useRef(null);

  useEffect(() => { setExpanded(false); }, [trimmed]);

  useEffect(() => {
    const el = textRef.current;
    if (!el || expanded) return undefined;
    const check = () => setNeedsToggle(el.scrollHeight > el.clientHeight + 1);
    check();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(check) : null;
    ro?.observe(el);
    window.addEventListener("resize", check);
    return () => { ro?.disconnect(); window.removeEventListener("resize", check); };
  }, [trimmed, expanded]);

  if (!trimmed) return null;
  return (
    <div className="mt-2">
      <p ref={textRef} className={`whitespace-pre-line text-sm leading-relaxed text-stone-700 dark:text-stone-200 ${expanded ? "" : "line-clamp-3"}`}>
        {trimmed}
      </p>
      {needsToggle && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className={`mt-1 rounded-sm text-xs font-semibold text-site-sale hover:underline ${FOCUS_RING}`}
        >
          {expanded ? t("product.showLess") : t("product.showMore")}
        </button>
      )}
    </div>
  );
}

const ProductDetailsPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { isRtl } = useLocale();
  const reducedMotion = useReducedMotion();
  const { addToCart, cartCount } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const formatPrice = useFormatDisplayPrice();
  const { config } = useSiteConfig();

  const reviewsRef = useRef(null);
  const optionsRef = useRef(null);
  const trackedProductIdRef = useRef(null);
  const feedbackTimerRef = useRef(null);
  const addedTimerRef = useRef(null);
  const highlightTimerRef = useRef(null);

  const { product, isLoading, error, isNotFound } = useProduct(slug);

  const [activeIndex, setActiveIndex] = useState(0);
  // Quantity is fixed at 1 on the PDP; customers change it in the cart.
  const quantity = 1;
  const [orderMethod, setOrderMethod] = useState("whatsapp");
  const [addedToCart, setAddedToCart] = useState(false);
  const [toast, setToast] = useState(null);
  const [highlightOptions, setHighlightOptions] = useState(false);

  const contactPhone = config.contact?.phone || "";
  const contactWhatsapp = config.contact?.whatsapp || "";
  const shippingOfferText = config.content?.shippingOfferText || "";

  const BackIcon = isRtl ? ArrowRight : ArrowLeft;

  const {
    variants,
    hasVariants,
    optionGroups,
    isCascading,
    optionSelections,
    selectedVariant,
    selectionComplete,
    missingGroups,
    pricing,
    stockInfo,
    selectOption,
    selectFlatVariant,
    clearSelections,
    flatVariantId,
  } = useProductSelection(product, slug);

  // Canonicalise UUID URLs to the slug URL.
  useEffect(() => {
    if (product?.slug && UUID_REGEX.test(slug) && product.slug !== slug) {
      navigate(`/product/${product.slug}`, { replace: true });
    }
  }, [product, slug, navigate]);

  // Fresh page state for each product.
  useEffect(() => {
    setAddedToCart(false);
    setActiveIndex(0);
    setToast(null);
    trackedProductIdRef.current = null;
  }, [slug]);

  useEffect(() => {
    if (!product?.id || trackedProductIdRef.current === product.id) return;
    trackedProductIdRef.current = product.id;
    trackViewItem(product);
  }, [product]);

  const galleryImages = useMemo(() => buildGalleryImages(product, variants), [product, variants]);

  // Selecting a variant jumps the gallery to that variant's image (gallery order stays stable).
  const selectedVariantImage = selectedVariant?.imageUrl || null;
  useEffect(() => {
    const index = findGalleryIndex(galleryImages, selectedVariantImage);
    if (index >= 0) setActiveIndex(index);
  }, [selectedVariantImage, galleryImages]);

  const displaySpecs = useMemo(
    () => buildDisplaySpecs(product, selectedVariant, t("product.specFallback")),
    [product, selectedVariant, t],
  );
  const reviewSummary = useMemo(() => summarizeReviews(product), [product]);

  const getVariantLabel = useCallback(
    (variant) => formatVariantLabel(variant, t("product.variantFallback")),
    [t],
  );

  const { finalPrice } = pricing;
  const { stock, available, low } = stockInfo;
  const canAddToCart = selectionComplete && stock > 0;
  const favActive = product ? isFavorite(product.id) : false;

  useEffect(() => () => {
    window.clearTimeout(feedbackTimerRef.current);
    window.clearTimeout(addedTimerRef.current);
    window.clearTimeout(highlightTimerRef.current);
  }, []);

  const showToast = useCallback((message, action = null) => {
    window.clearTimeout(feedbackTimerRef.current);
    setToast({ message, action });
    feedbackTimerRef.current = window.setTimeout(() => setToast(null), action ? 4200 : 2800);
  }, []);

  /** Guide the customer to the options they still have to choose. */
  const nudgeOptions = useCallback(() => {
    const node = optionsRef.current;
    if (node) {
      node.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "center" });
    }
    setHighlightOptions(true);
    window.clearTimeout(highlightTimerRef.current);
    highlightTimerRef.current = window.setTimeout(() => setHighlightOptions(false), 1800);
    const first = missingGroups[0];
    showToast(first ? t("product.chooseOption", { name: first.name }) : t("product.selectAllOptions"));
  }, [missingGroups, reducedMotion, showToast, t]);

  const buildCartProduct = () => {
    if (!product) return null;
    if (product.hasVariants && selectedVariant) {
      const label = getVariantLabel(selectedVariant);
      const variantImage = selectedVariant.imageUrl || null;
      return {
        ...product,
        id: `${product.id}::${selectedVariant.id}`,
        productId: product.id,
        variantId: selectedVariant.id,
        options: getVariantOptionsLabelMap(selectedVariant),
        price: selectedVariant.price,
        discountPrice: selectedVariant.discountPrice,
        stockQuantity: selectedVariant.stockQuantity,
        title: `${product.title} (${label})`,
        imageUrl: variantImage || product.imageUrl,
        mainImageUrl: variantImage || product.mainImageUrl,
      };
    }
    return product;
  };

  const handleAddToCart = () => {
    if (!selectionComplete) {
      nudgeOptions();
      return;
    }
    const cartProduct = buildCartProduct();
    if (!cartProduct || stock <= 0) return;

    addToCart(cartProduct, quantity);
    trackAddToCart(cartProduct, quantity);
    setAddedToCart(true);
    showToast(t("product.addedToCart"), { to: "/cart", label: t("product.viewCart") });
    window.clearTimeout(addedTimerRef.current);
    addedTimerRef.current = window.setTimeout(() => setAddedToCart(false), 2600);
  };

  const handleShare = async () => {
    const shareData = {
      title: product?.title || t("product.storeName"),
      text: t("product.shareText", { title: product?.title }),
      url: window.location.href,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
        showToast(t("product.shared"));
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(window.location.href);
        showToast(t("product.linkCopied"));
      }
    } catch {
      // Sharing is optional; the page stays fully usable if it is blocked or cancelled.
    }
  };

  const handleBack = () => {
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate("/");
  };

  const whatsappMessage = useMemo(() => {
    if (!product) return "";
    return buildProductWhatsAppMessage({
      title: product.title,
      quantity,
      price: finalPrice,
      currencySymbol: api.CurrencySymbol[product.currency] || "",
      variantLabel: selectedVariant ? getVariantLabel(selectedVariant) : "",
      productUrl: typeof window !== "undefined" ? window.location.href : "",
    });
  }, [product, quantity, finalPrice, selectedVariant, getVariantLabel]);

  const productWhatsAppUrl = useMemo(() => {
    const base = resolveWhatsAppBaseUrl(contactPhone, contactWhatsapp);
    if (!base || !whatsappMessage) return "";
    return buildWhatsAppUrl(base, whatsappMessage);
  }, [contactWhatsapp, contactPhone, whatsappMessage]);

  const scrollToReviews = () => {
    reviewsRef.current?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  };

  // ── Loading / error states ──────────────────────────────────────────────────
  const notFound = Boolean((isNotFound || (error && !product)) && !isLoading);
  const errorType = isNotFound ? "not_found" : "server_error";

  if (isLoading) {
    return (
      <Layout homeMarketplace hideMobileHeader>
        <PageShell><ProductSkeleton /></PageShell>
      </Layout>
    );
  }

  if (notFound || !product) {
    return (
      <Layout homeMarketplace hideMobileHeader>
        <SEO title={t("product.notFoundTitle")} description={t("product.notFoundDesc")} noIndex />
        <PageShell>
          <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
            <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-stone-100 text-stone-500 dark:bg-stone-800 dark:text-stone-300">
              <AlertCircle className="h-8 w-8" aria-hidden="true" />
            </span>
            <h1 className="text-xl font-extrabold text-stone-900 dark:text-white">
              {errorType === "server_error" ? t("product.connectionError") : t("product.notFoundTitle")}
            </h1>
            {errorType === "not_found" && <p className={`mt-2 text-sm ${MUTED_TEXT}`}>{t("product.notFoundDesc")}</p>}
            <button
              type="button"
              onClick={() => (errorType === "server_error" ? window.location.reload() : navigate("/"))}
              className={`mt-6 inline-flex min-h-12 items-center justify-center rounded-xl px-8 text-sm font-extrabold ${INK_BUTTON} ${FOCUS_RING}`}
            >
              {errorType === "server_error" ? t("product.retry") : t("product.backHome")}
            </button>
          </div>
        </PageShell>
      </Layout>
    );
  }


  // ── Derived view data ───────────────────────────────────────────────────────
  const productSchema = buildProductSchema(product);
  const categorySlug = product.category?.slug || product.categoryName;
  const categoryUrl = product.categoryName ? `/category/${encodeURIComponent(categorySlug)}` : null;
  const brand = product.brand?.name ? product.brand : null;
  const breadcrumbItems = [
    { name: t("nav.home"), url: "/" },
    { name: t("nav.categories"), url: "/categories" },
    ...(product.categoryName ? [{ name: product.categoryName, url: categoryUrl }] : []),
    { name: product.title },
  ];

  const needsSelection = hasVariants && !selectionComplete;

  const ctaState = addedToCart
    ? "added"
    : needsSelection
      ? (available ? "choose" : "unavailable")
      : stock <= 0
        ? "unavailable"
        : "add";

  const ctaLabel = {
    added: t("product.added"),
    unavailable: t("product.outOfStock"),
    choose: missingGroups[0]
      ? t("product.chooseOption", { name: missingGroups[0].name })
      : t("product.chooseOptions"),
    add: t("product.addToCart"),
  }[ctaState];

  const total = finalPrice * quantity;

  const trustItems = [
    shippingOfferText ? { icon: Truck, text: shippingOfferText } : null,
    productWhatsAppUrl ? { icon: WhatsAppIcon, text: t("product.whatsappSupport") } : null,
    available && selectionComplete ? { icon: ShieldCheck, text: t("product.inStock") } : null,
  ].filter(Boolean);

  const chipBase = "px-1.5 py-0.5 text-[10px] font-semibold rounded-sm";
  const stockChip = needsSelection ? (
    <span className={`${chipBase} bg-stone-100 text-stone-500 dark:bg-stone-800 dark:text-stone-400`}>{t("product.chooseOptions")}</span>
  ) : !available ? (
    <span className={`${chipBase} bg-stone-100 text-stone-500 dark:bg-stone-800 dark:text-stone-400`}>{t("product.outOfStock")}</span>
  ) : low ? (
    <span className={`${chipBase} border border-amber-200/70 bg-amber-50 text-amber-800`}>{t("product.lowStock", { count: stock })}</span>
  ) : (
    <span className={`${chipBase} border border-emerald-200/70 bg-emerald-50 text-emerald-700`}>
      {product.showStock !== false ? t("product.remaining", { count: stock }) : t("product.inStock")}
    </span>
  );

  const roundBtn = (extra = "") =>
    `flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border transition-colors ${FOCUS_RING} ${extra}`;

  const overlay = (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between p-2 lg:hidden">
      <button type="button" onClick={handleBack} className={`pointer-events-auto ${ICON_BUTTON}`} aria-label={t("product.back")}>
        <BackIcon className="h-5 w-5" aria-hidden="true" />
      </button>
      <div className="pointer-events-auto flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => toggleFavorite(product)}
          aria-pressed={favActive}
          className={`${ICON_BUTTON} ${favActive ? "!text-rose-500" : ""}`}
          aria-label={favActive ? t("product.removeFromFavorites") : t("product.addToFavorites")}
        >
          <Heart className="h-4 w-4" fill={favActive ? "currentColor" : "none"} aria-hidden="true" />
        </button>
        <button type="button" onClick={handleShare} className={ICON_BUTTON} aria-label={t("product.share")}>
          <Share2 className="h-4 w-4" aria-hidden="true" />
        </button>
        <Link to="/cart" className={`relative ${ICON_BUTTON}`} aria-label={t("nav.cart")}>
          <ShoppingBag className="h-4 w-4" aria-hidden="true" />
          {cartCount > 0 && (
            <span className="absolute -end-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-stone-900 px-1 text-[10px] font-extrabold leading-none text-white" dir="ltr">
              {cartCount > 99 ? "99+" : cartCount}
            </span>
          )}
        </Link>
      </div>
    </div>
  );

  const ctaClass = `flex min-h-12 w-full items-center justify-center gap-2 rounded-sm px-4 py-2.5 text-sm font-bold transition-all ${FOCUS_RING} ${
    ctaState === "added"
      ? "bg-emerald-600 text-white"
      : ctaState === "unavailable"
        ? "cursor-not-allowed bg-stone-200 text-stone-400 dark:bg-stone-800 dark:text-stone-500"
        : "bg-stone-900 text-white hover:bg-stone-800 dark:bg-white dark:text-stone-900"
  }`;

  const waClass = `flex h-11 w-full items-center justify-center gap-2 rounded-sm bg-[#25D366] text-sm font-bold text-white transition-colors hover:bg-[#1fb855] ${FOCUS_RING}`;

  return (
    <Layout homeMarketplace hideMobileHeader>
      <SEO
        title={product.title}
        description={product.metaDescription || product.description?.substring(0, 160) || t("product.seoFallback", { title: product.title })}
        image={galleryImages[0]?.url}
        type="product"
        canonicalPath={`/product/${product.slug}`}
        jsonLd={[productSchema]}
      />

      <div className="min-h-screen bg-white pb-28 dark:bg-stone-950 lg:pb-12">
        <div className="mx-auto hidden max-w-6xl px-3 pt-3 sm:block sm:px-6 lg:px-8">
          <Breadcrumbs compact items={breadcrumbItems} />
        </div>

        <div className="mx-auto max-w-6xl sm:px-6 lg:px-8">
          <div className="flex flex-col gap-0 lg:flex-row lg:items-start lg:gap-8 lg:pt-4">
            <div className="order-1 w-full lg:w-[52%]">
              <ProductGallery
                images={galleryImages}
                activeIndex={activeIndex}
                onIndexChange={setActiveIndex}
                title={product.title}
                isRtl={isRtl}
                overlay={overlay}
                resetKey={product.id}
              />
            </div>

            <div className="order-2 flex w-full flex-col px-3 pt-3 sm:px-0 sm:pt-3 lg:w-[48%] lg:pt-0">
              <div className="mb-3">
                {(brand || product.categoryName) && (
                  <p className="mb-1 flex flex-wrap items-center gap-x-2 text-[11px] font-bold text-stone-500 dark:text-stone-400">
                    {brand && (
                      <Link to={`/brand/${encodeURIComponent(brand.slug || brand.name)}`} className={`rounded-sm hover:underline ${FOCUS_RING}`}>{brand.name}</Link>
                    )}
                    {brand && product.categoryName && <span aria-hidden="true">·</span>}
                    {product.categoryName && categoryUrl && (
                      <Link to={categoryUrl} className={`rounded-sm hover:underline ${FOCUS_RING}`}>{product.categoryName}</Link>
                    )}
                  </p>
                )}
                <h1 className="text-base font-extrabold leading-snug text-stone-900 dark:text-white sm:text-lg">{product.title}</h1>

                <div className="mt-2.5">
                  <PriceBlock pricing={pricing} currency={product.currency} />
                  <ExpandableDescription text={product.description} t={t} />
                </div>
              </div>

              <div className="mb-3 hidden items-center gap-1 lg:flex">
                <button
                  type="button"
                  onClick={() => toggleFavorite(product)}
                  aria-pressed={favActive}
                  className={roundBtn(favActive ? "border-rose-200 bg-rose-50 text-rose-500" : "border-stone-200 text-stone-500 hover:text-rose-500 dark:border-stone-700")}
                  aria-label={favActive ? t("product.removeFromFavorites") : t("product.addToFavorites")}
                >
                  <Heart className="h-4 w-4" fill={favActive ? "currentColor" : "none"} aria-hidden="true" />
                </button>
                <button type="button" onClick={handleShare} className={roundBtn("border-stone-200 text-stone-500 hover:text-stone-800 dark:border-stone-700")} aria-label={t("product.share")}>
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {reviewSummary.showRating && (
                <button
                  type="button"
                  onClick={scrollToReviews}
                  aria-label={`${t("product.goToReviews")} — ${t("product.ratingOutOf", { rating: reviewSummary.average.toFixed(1) })}`}
                  className={`mb-3 inline-flex items-center gap-1.5 self-start rounded-sm text-start transition-opacity hover:opacity-80 ${FOCUS_RING}`}
                >
                  <Stars value={reviewSummary.average} className="h-3.5 w-3.5" />
                  <span className="text-sm font-bold tabular-nums text-stone-800 dark:text-stone-200">{reviewSummary.average.toFixed(1)}</span>
                  {reviewSummary.count > 0 && (
                    <span className="text-xs text-stone-400">{t("product.reviewsCount", { count: reviewSummary.count })}</span>
                  )}
                </button>
              )}

              <div className="mb-4 flex flex-wrap items-center gap-1.5">
                {pricing.hasDiscount && (
                  <span className={`${chipBase} bg-site-sale font-extrabold text-white`}><bdi dir="ltr">-{pricing.discountPercent}%</bdi></span>
                )}
                {stockChip}
              </div>

              {hasVariants && (
                <div className="mb-4">
                  <ProductOptions
                    containerRef={optionsRef}
                    highlight={highlightOptions}
                    currency={product.currency}
                    variants={variants}
                    optionGroups={optionGroups}
                    isCascading={isCascading}
                    optionSelections={optionSelections}
                    flatVariantId={flatVariantId}
                    onSelectOption={selectOption}
                    onSelectFlat={selectFlatVariant}
                    onClear={clearSelections}
                    getVariantLabel={getVariantLabel}
                  />
                </div>
              )}

              <div className="mb-4">
                <ProductInfoSections
                  description=""
                  specs={displaySpecs}
                  sku={selectedVariant?.sku || (!hasVariants ? product.sku : "")}
                  shippingText=""
                />
              </div>

              <div className="mb-4 hidden flex-col gap-2 lg:flex">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={ctaState === "unavailable" || ctaState === "added"}
                  aria-disabled={ctaState === "unavailable" || ctaState === "added"}
                  className={ctaClass}
                >
                  {ctaState === "added" ? <Check className="h-5 w-5 shrink-0" aria-hidden="true" /> : ctaState === "add" ? <ShoppingCart className="h-5 w-5 shrink-0" aria-hidden="true" /> : null}
                  <span>{ctaLabel}</span>
                  {ctaState === "add" && (
                    <bdi className="font-semibold tabular-nums opacity-80">· {formatPrice(total, product.currency)}</bdi>
                  )}
                </button>
                <OrderMethodSelector value={orderMethod} onChange={setOrderMethod} showPaymentOption={false} />
                {orderMethod === "whatsapp" && productWhatsAppUrl ? (
                  needsSelection ? (
                    <button type="button" onClick={nudgeOptions} className={waClass}>
                      <WhatsAppIcon className="h-4 w-4" />
                      {t("product.orderViaWhatsapp")}
                    </button>
                  ) : (
                    <a href={productWhatsAppUrl} target="_blank" rel="noopener noreferrer" className={waClass}>
                      <WhatsAppIcon className="h-4 w-4" />
                      {t("product.orderViaWhatsapp")}
                    </a>
                  )
                ) : null}
              </div>

              {trustItems.length > 0 && (
                <div className="mb-4 grid grid-cols-1 gap-2 border-y border-stone-100 py-3 dark:border-stone-800">
                  {trustItems.map(({ icon: Icon, text }) => (
                    <div key={text} className="flex items-center gap-2 text-xs text-stone-600 dark:text-stone-400">
                      <Icon className="h-3.5 w-3.5 shrink-0 text-stone-500" />
                      <span>{text}</span>
                    </div>
                  ))}
                </div>
              )}

              <BannerRenderer placement="sidebar" className="mb-4 w-full" />
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-6xl px-3 sm:px-6 lg:px-8">
          <BannerRenderer placement="product" className="mt-4 w-full" />
        </div>

        <div className="mx-auto mt-4 max-w-6xl px-3 sm:px-6 lg:px-8">
          {shippingOfferText ? (
            <details className="group border-y border-stone-100 dark:border-stone-800">
              <summary className={`flex min-h-[44px] cursor-pointer list-none items-center justify-between py-3.5 text-sm font-extrabold text-stone-900 marker:hidden dark:text-white [&::-webkit-details-marker]:hidden ${FOCUS_RING}`}>
                {t("product.shipping")}
                <ChevronDown className="h-4 w-4 text-stone-400 transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <p className="pb-4 text-sm leading-relaxed text-stone-600 dark:text-stone-300">{shippingOfferText}</p>
            </details>
          ) : null}

          {reviewSummary.showRating && (
            <div className="mt-6">
              <ProductReviews summary={reviewSummary} sectionRef={reviewsRef} />
            </div>
          )}
        </div>

        {product.categoryName && (
          <div className="mx-auto mt-6 max-w-6xl px-3 pb-4 sm:px-6 lg:px-8">
            <RelatedProducts categoryName={product.categoryName} currentId={product.id} title={t("product.related")} />
          </div>
        )}
      </div>

      <StickyBuyBar
        pricing={pricing}
        currency={product.currency}
        quantity={quantity}
        ctaState={ctaState}
        ctaLabel={ctaLabel}
        onCta={handleAddToCart}
        whatsappUrl={productWhatsAppUrl}
        onWhatsappNudge={needsSelection ? nudgeOptions : null}
        favActive={favActive}
        onToggleFavorite={() => toggleFavorite(product)}
      />

      <p className="sr-only" role="status" aria-live="polite">{addedToCart ? t("product.addedToCart") : ""}</p>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          style={{ bottom: "calc(var(--mobile-product-toast-offset, calc(var(--mobile-bottom-nav-offset, var(--mobile-nav-h, 0px)) + 4.5rem)))" }}
          className="fixed start-1/2 z-50 flex max-w-[min(92vw,26rem)] -translate-x-1/2 items-center gap-4 rounded-sm bg-stone-900/95 px-4 py-2.5 text-sm font-medium text-white shadow-lg rtl:translate-x-1/2 lg:!bottom-8"
        >
          <span>{toast.message}</span>
          {toast.action && (
            <Link to={toast.action.to} className="shrink-0 font-extrabold text-gold-300 underline underline-offset-4">
              {toast.action.label}
            </Link>
          )}
        </div>
      )}

    </Layout>
  );
};

export default ProductDetailsPage;
