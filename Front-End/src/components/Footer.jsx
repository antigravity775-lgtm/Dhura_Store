/**
 * Footer — تذييل متجر طيب
 *
 * EN: Premium two-tier footer — brand + navigation + legal.
 *     Mobile accordions, desktop columns. Uses only real store data/routes.
 *
 * AR: تذييل احترافي من مستويين — العلامة + التنقل + القانوني.
 *     أكورديون على الجوال، أعمدة على سطح المكتب.
 */

import React, { useState, useId } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ChevronDown,
  Phone,
  Mail,
  Instagram,
  Facebook,
  Youtube,
  MapPin,
  Truck,
} from "lucide-react";
import { useSiteConfig } from "../context/SiteConfigContext";
import { useTheme } from "../context/ThemeContext";
import { useLocale } from "../context/LocaleContext";
import { DEFAULT_SITE_CONFIG, resolveSiteLogo, resolveMediaUrl } from "../config/siteConfigDefaults";

// Labels are i18n keys (resolved with t() inside the component) so the footer follows the site language.
const SHOP_LINKS = [
  { to: "/", labelKey: "footer.home" },
  { to: "/categories", labelKey: "footer.categories" },
  { to: "/products", labelKey: "footer.allProducts" },
  { to: "/products?promoted=true", labelKey: "footer.offers" },
];

const HELP_LINKS = [
  { to: "/contact", labelKey: "footer.contact" },
  { to: "/branches", labelKey: "footer.branches" },
  { to: "/my-orders", labelKey: "footer.orders" },
  { to: "/favorites", labelKey: "footer.favorites" },
];

const ABOUT_LINKS = [
  { to: "/about", labelKey: "footer.about" },
  { to: "/privacy-policy", labelKey: "footer.privacy" },
];

function FooterNavLink({ to, label }) {
  return (
    <li>
      <Link
        to={to}
        className="text-sm leading-relaxed text-slate-400 hover:text-gold-400 transition-colors py-1.5 inline-block focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/50 rounded"
      >
        {label}
      </Link>
    </li>
  );
}

function FooterColumn({ title, links, t }) {
  return (
    <nav aria-label={title}>
      <h3 className="text-sm font-bold leading-relaxed text-white mb-3">
        {title}
      </h3>
      <ul className="space-y-1">
        {links.map((link) => (
          <FooterNavLink key={link.to} to={link.to} label={t(link.labelKey)} />
        ))}
      </ul>
    </nav>
  );
}

function FooterAccordion({ title, links, t, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = `footer-panel-${useId()}`;

  return (
    <div className="border-b border-white/10">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between py-3.5 text-start focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/50 rounded"
        aria-expanded={open}
        aria-controls={panelId}
      >
        <span className="text-sm font-bold text-white">{title}</span>
        <ChevronDown
          className={`w-4 h-4 text-slate-500 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>
      <div
        id={panelId}
        role="region"
        aria-labelledby={undefined}
        className={`overflow-hidden transition-all duration-200 ${open ? "max-h-48 pb-3" : "max-h-0"}`}
        aria-hidden={!open}
      >
        <ul className="space-y-1 ps-1">
          {links.map((link) => (
            <FooterNavLink key={link.to} to={link.to} label={t(link.labelKey)} />
          ))}
        </ul>
      </div>
    </div>
  );
}

function TikTokIcon({ className }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
    </svg>
  );
}

function SocialLinks({ social, t, className = "" }) {
  const links = [
    social?.instagram && { href: social.instagram, label: t("footer.instagram"), Icon: Instagram },
    social?.facebook && { href: social.facebook, label: t("footer.facebook"), Icon: Facebook },
    social?.tiktok && { href: social.tiktok, label: t("footer.tiktok"), Icon: TikTokIcon },
    social?.youtube && { href: social.youtube, label: t("footer.youtube"), Icon: Youtube },
  ].filter(Boolean);

  if (!links.length) return null;

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {links.map(({ href, label, Icon }) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={label}
          className="w-9 h-9 flex items-center justify-center rounded-lg border border-white/15 text-slate-400 hover:text-gold-400 hover:border-gold-600/50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/50"
        >
          <Icon className="w-4 h-4" />
        </a>
      ))}
    </div>
  );
}

const Footer = () => {
  const { t } = useTranslation();
  const { dir } = useLocale();
  const { config } = useSiteConfig();
  const { isDark } = useTheme();
  const phone = (config.contact?.phone || "").trim();
  const phoneDigits = phone.replace(/[^\d]/g, "");
  const email = (config.contact?.email || "").trim();
  const shippingOffer = (config.content?.shippingOfferText || "").trim();
  const tagline = (config.content?.footerText || config.seo?.description || DEFAULT_SITE_CONFIG.content.footerText).trim();
  const logo = resolveMediaUrl(resolveSiteLogo(config.media, { dark: isDark })) || '/Logo_light_192.png';
  const siteName = config.brand?.siteShortName || DEFAULT_SITE_CONFIG.brand.siteShortName;
  const siteNameAr = config.brand?.siteName?.includes('طيب') ? 'طيب' : (config.brand?.appName || '').split('|').pop()?.trim() || 'طيب';
  const copyright = (config.brand?.copyrightText || `© ${new Date().getFullYear()} ${siteName} ${siteNameAr}. ${t("footer.rights")}`).replace('{year}', String(new Date().getFullYear()));

  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-auto bg-black border-t border-white/10" dir={dir}>
      {shippingOffer && (
        <div className="bg-black border-b border-white/10">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 flex items-center justify-center gap-2 text-xs font-medium text-slate-400">
            <Truck className="w-3.5 h-3.5 text-gold-400 flex-shrink-0" />
            <span className="text-center">{shippingOffer}</span>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-8 pb-6 md:pb-8 md:pt-10">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6 mb-8">
          <div className="max-w-sm">
            <Link to="/" className="inline-flex items-center gap-2.5 mb-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/50 rounded-lg">
              <img
                src={logo}
                alt={t("footer.logoAlt", { name: siteName })}
                width="36"
                height="36"
                className="w-9 h-9 rounded-lg bg-white object-cover object-center scale-[1.12] border border-gold-200/80 dark:border-gold-800/60 shadow-sm"
                loading="lazy"
              />
              <span className="font-extrabold text-white text-base leading-relaxed">
                {siteName} <span className="text-gold-400 font-bold">{siteNameAr}</span>
              </span>
            </Link>
            <p className="text-[13px] leading-[1.9] text-slate-400 line-clamp-3">
              {tagline}
            </p>
            <SocialLinks social={config.social} t={t} className="mt-4 md:hidden" />
          </div>

          <SocialLinks social={config.social} t={t} className="hidden md:flex" />
        </div>

        <div className="hidden md:grid md:grid-cols-3 gap-8 lg:gap-12 mb-8">
          <FooterColumn title={t("footer.shop")} links={SHOP_LINKS} t={t} />
          <FooterColumn title={t("footer.help")} links={HELP_LINKS} t={t} />
          <FooterColumn title={t("footer.aboutStore")} links={ABOUT_LINKS} t={t} />
        </div>

        <div className="md:hidden mb-6" role="navigation" aria-label={t("footer.navLabel")}>
          <FooterAccordion title={t("footer.shop")} links={SHOP_LINKS} t={t} defaultOpen />
          <FooterAccordion title={t("footer.help")} links={HELP_LINKS} t={t} />
          <FooterAccordion title={t("footer.aboutStore")} links={ABOUT_LINKS} t={t} />
        </div>

        {(phoneDigits || email) && (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mb-6 text-xs">
            {phoneDigits && (
              <a
                href={`tel:${phoneDigits}`}
                className="inline-flex items-center gap-1.5 text-slate-400 hover:text-gold-400 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/50 rounded"
              >
                <Phone className="w-3.5 h-3.5 flex-shrink-0" />
                <span dir="ltr">{phone}</span>
              </a>
            )}
            {email && (
              <a
                href={`mailto:${email}`}
                className="inline-flex items-center gap-1.5 text-slate-400 hover:text-gold-400 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/50 rounded"
              >
                <Mail className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="truncate max-w-[200px]">{email}</span>
              </a>
            )}
            <Link
              to="/branches"
              className="inline-flex items-center gap-1.5 text-slate-400 hover:text-gold-400 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/50 rounded"
            >
              <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
              {t("footer.branches")}
            </Link>
          </div>
        )}

        <div className="pt-4 border-t border-white/10 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-xs leading-relaxed text-slate-500 text-center sm:text-start">
            {copyright.includes('©') ? copyright : `© ${currentYear} ${copyright}`}
          </p>
          <div className="flex items-center justify-center sm:justify-end gap-5 text-xs leading-relaxed">
            <Link
              to="/privacy-policy"
              className="text-slate-400 hover:text-gold-400 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/50 rounded"
            >
              {t("footer.privacyShort")}
            </Link>
            <Link
              to="/contact"
              className="text-slate-400 hover:text-gold-400 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/50 rounded"
            >
              {t("footer.support")}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
