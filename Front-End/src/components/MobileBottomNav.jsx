import React, { useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, LayoutGrid, ShoppingCart, User, TrendingUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

/**
 * Content height of the bar (excluding safe-area inset).
 * The real, rendered height is `--mobile-nav-h` (see index.css) = this + safe-area inset.
 */
export const MOBILE_BOTTOM_NAV_CONTENT_HEIGHT = '3.75rem';

/** Routes where the bottom tab bar is not rendered (keep in sync with the component below). */
export function hasMobileBottomNav(pathname = '') {
  return !(pathname.startsWith('/admin') || pathname.startsWith('/checkout'));
}

const MOBILE_TABS = (t) => ([
  { to: '/', icon: Home, label: t('nav.shop'), id: 'nav-home' },
  { to: '/categories', icon: LayoutGrid, label: t('nav.categories'), id: 'nav-categories' },
  { to: '/products?trending=true', icon: TrendingUp, label: t('nav.trendingShort'), id: 'nav-trending', featured: true },
  { to: '/cart', icon: ShoppingCart, label: t('nav.cart'), id: 'nav-cart', badge: 'cart' },
  { to: '/profile', icon: User, label: t('nav.account'), id: 'nav-account', authRequired: true },
]);

const MobileBottomNav = React.memo(() => {
  const { pathname, search } = useLocation();
  const { cartCount } = useCart();
  const { isAuthenticated } = useAuth();
  const { t } = useTranslation();

  const tabs = useMemo(() => MOBILE_TABS(t), [t]);

  if (!hasMobileBottomNav(pathname)) {
    return null;
  }

  function getBadge(badge) {
    if (badge === 'cart') return cartCount;
    return 0;
  }

  function isTabActive(to) {
    if (to === '/') return pathname === '/' && !search;
    if (to === '/categories') {
      return pathname.startsWith('/categories') || pathname.startsWith('/category/');
    }
    if (to.includes('trending=true')) {
      return pathname === '/products' && search.includes('trending=true');
    }
    if (to === '/profile') {
      return pathname.startsWith('/profile') || pathname.startsWith('/auth') || pathname.startsWith('/my-orders');
    }
    return pathname.startsWith(to.split('?')[0]);
  }

  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-50 box-border bg-white/95 dark:bg-stone-950/95 backdrop-blur-md border-t border-stone-200/80 dark:border-stone-800"
      // Exact height (content + safe-area) so sticky bars / footer can sit flush against it.
      style={{
        height: 'var(--mobile-nav-h, calc(3.75rem + env(safe-area-inset-bottom, 0px)))',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
      aria-label={t('nav.mainNavigation')}
    >
      <div className="grid grid-cols-5 h-full max-w-lg mx-auto px-1 gap-0">
        {tabs.map(({ to, icon: Icon, label, id, badge, authRequired, featured }) => {
          const count = getBadge(badge);
          const isActive = isTabActive(to);
          const destination = authRequired && !isAuthenticated ? '/auth' : to;

          return (
            <Link
              key={id}
              to={destination}
              className={`relative flex flex-col items-center justify-center gap-0.5 min-w-0 h-full px-0.5 transition-colors duration-200 ${
                isActive
                  ? 'text-gold-600 dark:text-gold-400'
                  : 'text-stone-500 dark:text-stone-400 hover:text-stone-700 dark:hover:text-stone-300'
              }`}
              aria-label={label}
              aria-current={isActive ? 'page' : undefined}
            >
              {isActive && !featured && (
                <span
                  className="absolute top-0 inset-x-2 h-0.5 bg-gradient-to-r from-transparent via-gold-500 to-transparent rounded-b-full"
                  aria-hidden="true"
                />
              )}

              {/* Fixed 36px icon slot: the featured (36px) tile no longer overflows its box */}
              <div className="relative flex items-center justify-center h-9 shrink-0">
                {featured ? (
                  <span
                    className={`flex items-center justify-center w-9 h-9 rounded-2xl shadow-md transition-all ${
                      isActive
                        ? 'bg-gradient-to-br from-gold-500 to-gold-700 text-white shadow-gold-500/30'
                        : 'bg-stone-900 text-gold-300 dark:bg-stone-800'
                    }`}
                  >
                    <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                  </span>
                ) : (
                  <Icon className={`w-5 h-5 ${isActive ? 'scale-105' : ''} transition-transform`} aria-hidden="true" />
                )}
                {count > 0 && (
                  <span className="absolute top-0 -end-1.5 min-w-[14px] h-[14px] px-0.5 bg-site-sale rounded-full text-[8px] font-bold leading-none text-white flex items-center justify-center border border-white dark:border-stone-950 pointer-events-none">
                    {count > 99 ? '99+' : count}
                  </span>
                )}
              </div>

              {/* Line-height 1.6 keeps Arabic ascenders/descenders inside the box (truncate = overflow:hidden).
                  10px < 360px wide screens so English "Categories" / "Trending" never collide. */}
              <span className="block w-full max-w-full truncate text-center font-bold text-[10px] min-[360px]:text-[11px] leading-[1.6]">
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
});

MobileBottomNav.displayName = 'MobileBottomNav';
export default MobileBottomNav;
