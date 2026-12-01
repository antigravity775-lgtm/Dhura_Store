import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, EyeOff, Loader2, ArrowRight, ChevronDown, ShieldCheck, Truck, Gift } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import SEO from "../components/SEO";
import { useSiteConfig } from "../context/SiteConfigContext";
import { resolveMediaUrl, resolveSiteLogo } from "../config/siteConfigDefaults";

const cities = [
  "صنعاء", "عدن", "تعز", "إب", "المكلا", "الحديدة", "ذمار", "حجة", "صعدة", "مأرب",
];

const slideVariants = {
  enter: (direction) => ({ y: 10, opacity: 0, x: direction > 0 ? 12 : -12 }),
  center: { y: 0, x: 0, opacity: 1, transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] } },
  exit: { opacity: 0, transition: { duration: 0.12 } },
};

const perks = [
  { icon: Truck, text: "توصيل لجميع المدن" },
  { icon: ShieldCheck, text: "تسوق آمن وموثوق" },
  { icon: Gift, text: "عروض للأعضاء" },
];

// Eight-point star lattice (Yemeni / Islamic geometric motif), drawn in gold.
const STAR_TILE = encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='72' height='72' viewBox='0 0 72 72'>" +
  "<g fill='none' stroke='#D6899A' stroke-width='1'>" +
  "<path d='M36 4 44 28 68 36 44 44 36 68 28 44 4 36 28 28Z'/>" +
  "<path d='M36 16 41 31 56 36 41 41 36 56 31 41 16 36 31 31Z' opacity='.55'/>" +
  "<circle cx='36' cy='36' r='3'/></g></svg>"
);
const patternStyle = {
  backgroundImage: `url("data:image/svg+xml,${STAR_TILE}")`,
  backgroundSize: "72px 72px",
};

const rise = (i = 0) => ({
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, delay: 0.08 * i, ease: [0.22, 1, 0.36, 1] },
});

const inputClass =
  "w-full h-12 px-4 rounded-lg text-[15px] transition-colors focus:outline-none " +
  "bg-white border border-stone-300 text-stone-900 placeholder:text-stone-400 " +
  "focus:border-stone-900 focus:ring-4 focus:ring-gold-500/15 " +
  "dark:bg-stone-900 dark:border-stone-700 dark:text-stone-100 dark:placeholder:text-stone-500 " +
  "dark:focus:border-gold-400 dark:focus:ring-gold-400/15";

function Field({ label, hint, optional, children }) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between mb-1.5">
        <span className="text-[13px] font-semibold text-stone-700 dark:text-stone-300">{label}</span>
        {optional && <span className="text-xs text-stone-400 dark:text-stone-500">اختياري</span>}
      </span>
      {children}
      {hint && <span className="block mt-1.5 text-xs text-stone-500 dark:text-stone-500">{hint}</span>}
    </label>
  );
}

const AuthPage = () => {
  const { login, register, isAuthenticated } = useAuth();
  const { isDark } = useTheme();
  const navigate = useNavigate();
  const { config } = useSiteConfig();
  const logo = resolveMediaUrl(resolveSiteLogo(config.media, { dark: isDark })) || '/Logo_192.png';
  const brandName = config.brand?.siteShortName || 'TEEB';
  const tagline = config.brand?.tagline || 'تجربة تسوق فاخرة';

  const [isLogin, setIsLogin] = useState(true);
  const [direction, setDirection] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [showMapLink, setShowMapLink] = useState(false);

  const [form, setForm] = useState({
    password: "",
    name: "",
    phoneNumber: "",
    city: "",
    address: "",
    locationUrl: "",
    role: 3,
  });

  const [lockoutTimeLeft, setLockoutTimeLeft] = useState(0);

  React.useEffect(() => {
    const lockedUntil = localStorage.getItem("auth_lockout_until");
    if (lockedUntil) {
      const remainingMs = parseInt(lockedUntil, 10) - Date.now();
      if (remainingMs > 0) {
        setLockoutTimeLeft(Math.ceil(remainingMs / 1000));
      } else {
        localStorage.removeItem("auth_lockout_until");
      }
    }
  }, []);

  React.useEffect(() => {
    if (lockoutTimeLeft > 0) {
      const timer = setInterval(() => {
        setLockoutTimeLeft((prev) => {
          if (prev <= 1) {
            localStorage.removeItem("auth_lockout_until");
            clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [lockoutTimeLeft]);

  React.useEffect(() => {
    if (isAuthenticated) navigate("/", { replace: true });
  }, [isAuthenticated, navigate]);

  const switchView = (toLogin) => {
    setDirection(toLogin ? -1 : 1);
    setIsLogin(toLogin);
    setShowPassword(false);
    setError("");
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (lockoutTimeLeft > 0) return;
    setIsLoading(true);
    setError("");

    try {
      if (isLogin) {
        await login(form.phoneNumber.trim(), form.password);
      } else {
        await register({
          fullName: form.name.trim(),
          phoneNumber: form.phoneNumber.trim(),
          password: form.password,
          city: form.city,
          address: form.address.trim(),
          locationUrl: form.locationUrl.trim() || null,
        });
      }
      navigate("/", { replace: true });
    } catch (err) {
      if (err.status === 429) {
        const match = err.message.match(/بعد (\d+) دقيقة/);
        const minutes = match ? parseInt(match[1], 10) : 15;
        const lockoutEnd = Date.now() + minutes * 60 * 1000;
        localStorage.setItem("auth_lockout_until", lockoutEnd.toString());
        setLockoutTimeLeft(minutes * 60);
        setError("");
      } else {
        setError(err.message || "حدث خطأ، حاول مرة أخرى");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const lockLabel = `${Math.floor(lockoutTimeLeft / 60)}:${String(lockoutTimeLeft % 60).padStart(2, "0")}`;

  const brandMark = (size) => (
    <span className={`relative inline-flex ${size} shrink-0`}>
      <span className="absolute -inset-1.5 rounded-full bg-[conic-gradient(from_0deg,var(--gold-300),var(--gold-700),var(--gold-200),var(--gold-700),var(--gold-300))] animate-[spin_12s_linear_infinite] motion-reduce:animate-none" aria-hidden="true" />
      <span className="relative w-full h-full rounded-full overflow-hidden bg-white ring-2 ring-[#0D0506]">
        <img src={logo} alt="" className="w-full h-full object-cover scale-[1.14]" />
      </span>
    </span>
  );

  return (
    <div className="min-h-screen bg-site-bg text-site-text dark:bg-site-bg-dark dark:text-site-text-dark" dir="rtl">
      <SEO title="تسجيل الدخول" noIndex />

      <div className="min-h-screen flex flex-col lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        {/* ── Brand panel: desktop side / mobile top band ── */}
        <aside className="relative overflow-hidden text-[#F7E9EC] h-52 sm:h-60 lg:h-auto flex flex-col lg:justify-between p-6 lg:p-12 xl:p-16" style={{ backgroundColor: "color-mix(in srgb, var(--color-secondary) 16%, #0D0506)" }}>
          {/* warm light + star lattice that fades toward the edges */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_0%,color-mix(in_srgb,var(--color-primary)_30%,transparent),transparent_60%),radial-gradient(ellipse_at_100%_100%,color-mix(in_srgb,var(--color-secondary)_32%,transparent),transparent_55%)]" aria-hidden="true" />
          <div
            className="absolute inset-0 opacity-[0.14] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_75%)]"
            style={patternStyle}
            aria-hidden="true"
          />
          <div className="pointer-events-none absolute inset-4 lg:inset-5 border border-gold-300/25 rounded-sm" aria-hidden="true" />
          <div className="pointer-events-none absolute inset-[22px] lg:inset-[26px] border border-gold-300/10 rounded-sm" aria-hidden="true" />

          {/* mobile: centred mark */}
          <div className="relative lg:hidden flex-1 flex flex-col items-center justify-center gap-2.5">
            <Link to="/" className="flex flex-col items-center gap-2.5">
              {brandMark("w-14 h-14")}
              <span className="font-display text-xl font-bold tracking-[0.3em] pr-[0.3em]">{brandName}</span>
            </Link>
          </div>

          {/* desktop */}
          <Link to="/" className="relative hidden lg:inline-flex items-center gap-4 self-start">
            {brandMark("w-12 h-12")}
            <span className="font-display text-3xl font-bold tracking-[0.25em]">{brandName}</span>
          </Link>

          <div className="relative hidden lg:block max-w-sm">
            <motion.h1 {...rise(1)} className="text-4xl xl:text-5xl font-extrabold leading-[1.25]">
              {tagline}
            </motion.h1>
            <motion.div {...rise(2)} className="flex items-center gap-3 my-6" aria-hidden="true">
              <span className="w-10 h-px bg-gold-300/70" />
              <span className="w-1.5 h-1.5 rotate-45 bg-gold-300" />
              <span className="w-10 h-px bg-gold-300/70" />
            </motion.div>
            <motion.p {...rise(3)} className="text-[15px] leading-8 text-[#F7E9EC]/70">
              سجّل دخولك لتتبع طلباتك، وحفظ مفضلتك، وإتمام الشراء بخطوات أقل.
            </motion.p>
          </div>

          <ul className="relative hidden lg:grid grid-cols-3 gap-3">
            {perks.map(({ icon: Icon, text }, i) => (
              <motion.li
                key={text}
                {...rise(4 + i)}
                className="rounded-xl border border-[#F7E9EC]/10 bg-[#F7E9EC]/[0.04] backdrop-blur-sm px-3.5 py-3.5 text-[13px] leading-6 text-[#F7E9EC]/75"
              >
                <Icon className="w-[18px] h-[18px] mb-2 text-gold-300" strokeWidth={1.6} aria-hidden="true" />
                {text}
              </motion.li>
            ))}
          </ul>
        </aside>

        {/* ── Form ── */}
        <main className="relative flex-1 flex flex-col px-5 sm:px-10 pb-10 -mt-7 lg:mt-0 rounded-t-[28px] lg:rounded-none bg-site-bg dark:bg-site-bg-dark lg:py-10">
          <div className="hidden lg:flex items-center">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-white transition-colors"
            >
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
              العودة للمتجر
            </Link>
          </div>

          <div className="flex-1 flex items-center justify-center pt-8 lg:py-8">
            <motion.div {...rise(1)} className="w-full max-w-[420px]">
              <div className="relative rounded-2xl bg-site-surface dark:bg-site-surface-dark ring-1 ring-site-border dark:ring-site-border-dark shadow-[0_30px_70px_-35px_var(--color-secondary)] px-6 sm:px-8 pt-8 pb-7 overflow-hidden">
                <span className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-l from-transparent via-gold-500 to-transparent" aria-hidden="true" />

                <h2 className="text-[28px] font-extrabold leading-tight">
                  {isLogin ? "أهلاً بعودتك" : "أنشئ حسابك"}
                </h2>
                <p className="mt-1.5 text-[15px] text-stone-500 dark:text-stone-400">
                  {isLogin ? "ادخل برقم هاتفك وكلمة المرور." : "دقيقة واحدة وتبدأ التسوق."}
                </p>

                {/* Segmented switch with a gliding thumb */}
                <div className="mt-6 grid grid-cols-2 p-1 rounded-xl bg-stone-100 dark:bg-stone-800" role="tablist">
                  {[
                    { id: true, label: "تسجيل الدخول" },
                    { id: false, label: "حساب جديد" },
                  ].map(({ id, label }) => (
                    <button
                      key={label}
                      type="button"
                      role="tab"
                      aria-selected={isLogin === id}
                      onClick={() => switchView(id)}
                      className={`relative h-10 text-sm font-bold rounded-lg transition-colors ${
                        isLogin === id ? "text-stone-900 dark:text-white" : "text-stone-500 hover:text-stone-800 dark:text-stone-400"
                      }`}
                    >
                      {isLogin === id && (
                        <motion.span
                          layoutId="authThumb"
                          className="absolute inset-0 rounded-lg bg-white dark:bg-stone-700 shadow-[0_1px_3px_rgba(0,0,0,0.12)] ring-1 ring-black/5"
                          transition={{ type: "spring", stiffness: 500, damping: 38 }}
                        />
                      )}
                      <span className="relative">{label}</span>
                    </button>
                  ))}
                </div>

                <AnimatePresence>
                  {(error || lockoutTimeLeft > 0) && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                      role="alert"
                    >
                      <div className="mt-5 rounded-lg border-r-[3px] border-red-600 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm text-red-800 dark:text-red-300">
                        {lockoutTimeLeft > 0 ? (
                          <>
                            تم إيقاف المحاولات مؤقتاً. يمكنك المحاولة بعد{" "}
                            <span className="font-mono font-bold" dir="ltr">{lockLabel}</span>
                          </>
                        ) : (
                          error
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <AnimatePresence mode="wait" custom={direction} initial={false}>
                  <motion.form
                    key={isLogin ? "login" : "register"}
                    custom={direction}
                    variants={slideVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    onSubmit={handleSubmit}
                    className="mt-5 space-y-4"
                  >
                    {!isLogin && (
                      <Field label="الاسم الكامل">
                        <input
                          className={inputClass}
                          type="text"
                          name="name"
                          value={form.name}
                          onChange={handleChange}
                          required
                          autoComplete="name"
                          placeholder="الاسم كما تريده على الطلب"
                        />
                      </Field>
                    )}

                    <Field label="رقم الهاتف">
                      <input
                        className={`${inputClass} text-right`}
                        type="tel"
                        inputMode="tel"
                        name="phoneNumber"
                        value={form.phoneNumber}
                        onChange={handleChange}
                        required
                        autoComplete="tel"
                        dir="ltr"
                        placeholder="77xxxxxxx"
                      />
                    </Field>

                    {!isLogin && (
                      <>
                        <Field label="المدينة">
                          <div className="relative">
                            <select
                              name="city"
                              value={form.city}
                              onChange={handleChange}
                              required
                              className={`${inputClass} appearance-none cursor-pointer pl-10 ${form.city ? "" : "text-stone-400 dark:text-stone-500"}`}
                            >
                              <option value="" disabled>اختر مدينتك</option>
                              {cities.map((city) => (
                                <option key={city} value={city} className="text-stone-900">{city}</option>
                              ))}
                            </select>
                            <ChevronDown className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" aria-hidden="true" />
                          </div>
                        </Field>

                        <Field label="العنوان التفصيلي" hint="الحي، الشارع، أقرب معلم">
                          <textarea
                            name="address"
                            value={form.address}
                            onChange={handleChange}
                            required
                            minLength={5}
                            rows={2}
                            autoComplete="street-address"
                            placeholder="مثال: حي الجامعة، شارع الستين، أمام مدرسة…"
                            className={`${inputClass} h-auto py-3 resize-none leading-7`}
                          />
                        </Field>

                        {showMapLink || form.locationUrl ? (
                          <Field label="رابط الموقع على الخريطة" optional hint="شارك موقعك من خرائط Google لتسهيل التوصيل">
                            <input
                              className={`${inputClass} text-left`}
                              type="url"
                              name="locationUrl"
                              value={form.locationUrl}
                              onChange={handleChange}
                              dir="ltr"
                              placeholder="https://maps.google.com/…"
                            />
                          </Field>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setShowMapLink(true)}
                            className="text-sm font-semibold text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-white underline underline-offset-4 decoration-gold-500/60"
                          >
                            + إضافة رابط موقعك على الخريطة
                          </button>
                        )}
                      </>
                    )}

                    <Field label="كلمة المرور">
                      <div className="relative">
                        <input
                          className={`${inputClass} pl-11`}
                          type={showPassword ? "text" : "password"}
                          name="password"
                          value={form.password}
                          onChange={handleChange}
                          required
                          minLength={6}
                          autoComplete={isLogin ? "current-password" : "new-password"}
                          placeholder={isLogin ? "كلمة المرور" : "6 أحرف على الأقل"}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute inset-y-0 left-0 w-11 flex items-center justify-center text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 transition-colors"
                          aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                        >
                          {showPassword ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
                        </button>
                      </div>
                    </Field>

                    {isLogin && (
                      <div className="-mt-1">
                        <button
                          type="button"
                          className="text-[13px] font-semibold text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-white transition-colors"
                        >
                          نسيت كلمة المرور؟
                        </button>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isLoading || lockoutTimeLeft > 0}
                      className="group relative w-full h-[52px] mt-2 overflow-hidden rounded-xl inline-flex items-center justify-center gap-2 text-[15px] font-extrabold text-stone-950 bg-gradient-to-l from-gold-300 via-gold-500 to-gold-700 shadow-[0_12px_24px_-12px_var(--color-secondary)] transition-[transform,box-shadow] hover:shadow-[0_16px_28px_-12px_var(--color-secondary)] active:scale-[0.985] focus:outline-none focus-visible:ring-4 focus-visible:ring-gold-500/35 disabled:opacity-55 disabled:cursor-not-allowed disabled:shadow-none"
                    >
                      <span
                        className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-white/45 blur-[2px] opacity-0 group-hover:opacity-100 group-hover:translate-x-[420%] transition-[transform,opacity] duration-700 ease-out motion-reduce:hidden"
                        aria-hidden="true"
                      />
                      <span className="relative inline-flex items-center gap-2">
                        {isLoading ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                            لحظات…
                          </>
                        ) : lockoutTimeLeft > 0 ? (
                          <span dir="ltr" className="font-mono">{lockLabel}</span>
                        ) : isLogin ? (
                          "دخول"
                        ) : (
                          "إنشاء الحساب"
                        )}
                      </span>
                    </button>

                    <p className="text-center text-sm text-stone-500 dark:text-stone-400 pt-1">
                      {isLogin ? "ليس لديك حساب؟" : "لديك حساب بالفعل؟"}{" "}
                      <button
                        type="button"
                        onClick={() => switchView(!isLogin)}
                        className="font-bold text-stone-900 dark:text-white underline underline-offset-4 decoration-gold-500"
                      >
                        {isLogin ? "أنشئ حساباً" : "سجّل دخولك"}
                      </button>
                    </p>
                  </motion.form>
                </AnimatePresence>
              </div>

              <div className="mt-5 text-center lg:hidden">
                <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-stone-500 dark:text-stone-400">
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  العودة للمتجر
                </Link>
              </div>
            </motion.div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AuthPage;
