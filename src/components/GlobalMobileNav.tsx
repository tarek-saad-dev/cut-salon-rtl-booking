"use client";

import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Menu, ShoppingBag, X } from "lucide-react";
import { useAccountEntry } from "@/context/AccountEntryContext";
import { cartCount, readCart } from "@/lib/store/storeCart";
import { useLanguage } from "@/context/LanguageContext";
import { useMobileNavOptional } from "@/context/MobileNavContext";
import { useMobileNavAppearance } from "@/hooks/useMobileNavAppearance";
import { navigationLabels } from "@/lib/i18n/navigation";
import { localizedPair } from "@/lib/localizedRoutes";
import { CutLogoMark, MOBILE_MENU_ID } from "./CutLogoMark";

const MobileMenuSheet = lazy(() => import("./MobileMenuSheet"));

function LangSwitch({ overlayTransparent }: { overlayTransparent: boolean }) {
  const { lang, setLang } = useLanguage();
  const pair = localizedPair(usePathname());
  // Public pages have an English address of their own: link to the other language's page.
  if (pair) {
    const english = lang === "en";
    return <div role="group" aria-label={english ? "Language" : "اللغة"} className="inline-flex items-center gap-1 text-xs font-black">
      <span className="text-cut-ivory" aria-current="true">{english ? "EN" : "AR"}</span>
      <a href={english ? pair[0] : pair[1]} hrefLang={english ? "ar-EG" : "en"} lang={english ? "ar" : "en"} aria-label={english ? "التبديل إلى العربية" : "Switch to English"} className="inline-flex min-h-9 items-center px-1 text-cut-warm-beige">{english ? "AR" : "EN"}</a>
    </div>;
  }

  const inactive = overlayTransparent ? "text-cut-ivory/45" : "text-cut-ivory/40";
  const active = "text-cut-ivory";
  const dot = overlayTransparent ? "text-cut-ivory/35" : "text-cut-ivory/30";

  return (
    <div
      className="inline-flex items-center gap-0.5 text-[10px] font-black tracking-[0.08em]"
      role="group"
      aria-label={lang === "ar" ? "اللغة" : "Language"}
    >
      <button
        type="button"
        onClick={() => setLang("ar")}
        className={`min-h-9 min-w-7 px-0.5 transition ${lang === "ar" ? active : inactive}`}
        aria-pressed={lang === "ar"}
      >
        AR
      </button>
      <span className={dot} aria-hidden>
        ·
      </span>
      <button
        type="button"
        onClick={() => setLang("en")}
        className={`min-h-9 min-w-7 px-0.5 transition ${lang === "en" ? active : inactive}`}
        aria-pressed={lang === "en"}
      >
        EN
      </button>
    </div>
  );
}

/** «المتجر» in the phone top bar, with the number of items in the cart. Shown only when the store is on. */
function StoreButton({ className, active }: { className: string; active: boolean }) {
  const { lang } = useLanguage();
  const [n, setN] = useState(0);
  useEffect(() => {
    const sync = () => setN(cartCount(readCart()));
    sync();
    window.addEventListener("cut-store-cart", sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener("cut-store-cart", sync); window.removeEventListener("storage", sync); };
  }, []);
  const name = navigationLabels.store[lang];
  return (
    <a href="/store" data-testid="mobile-nav-store" aria-current={active ? "page" : undefined}
      aria-label={n ? `${name} (${n})` : name} className={`relative ${className}`}>
      <ShoppingBag className="h-5 w-5" strokeWidth={1.75} />
      {n > 0 ? <span className="absolute end-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-cut-gold px-1 text-[10px] font-black text-cut-black" aria-hidden>{n}</span> : null}
    </a>
  );
}

export default function GlobalMobileNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { lang, dir } = useLanguage();
  const mobileNav = useMobileNavOptional();
  const { overlayTransparent, hasHeroOverlay } = useMobileNavAppearance();
  const { store } = useAccountEntry();
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuRequested, setMenuRequested] = useState(false);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);

  const BackIcon = dir === "rtl" ? ChevronRight : ChevronLeft;
  const label = (key: keyof typeof navigationLabels) => navigationLabels[key][lang];

  const isHome = pathname === "/" || pathname === "" || pathname === "/en";
  const showBack = mobileNav?.back.visible ?? !isHome;

  const handleBack = () => {
    if (mobileNav?.back.action) {
      mobileNav.back.action();
      return;
    }
    router.back();
  };

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const toggleMenu = () => {
    setMenuRequested(true);
    setMenuOpen(v => !v);
  };
  // Escape also works while the optional chunk is still downloading.
  useEffect(() => {
    if (!menuOpen) return;
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMenu();
        menuTriggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, [menuOpen, closeMenu]);

  const navBg = overlayTransparent
    ? "bg-[rgba(0,0,0,0.25)] border-b border-transparent"
    : "bg-[rgba(5,5,5,0.94)] backdrop-blur-md border-b border-cut-bronze/15";

  const iconBtn =
    "inline-flex h-10 w-10 items-center justify-center rounded-lg text-cut-ivory transition hover:bg-cut-ivory/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cut-warm-beige";

  return (
    <>
      <header
        className={`fixed inset-x-0 z-[55] transition-[background-color,backdrop-filter,border-color] duration-200 xl:hidden ${navBg}`}
        style={{
          top: "var(--cut-campaign-bar-height, 0px)",
          paddingTop: "env(safe-area-inset-top, 0px)",
        }}
        dir={dir}
        data-global-mobile-nav
      >
        <div className="relative mx-auto flex h-[3.25rem] max-w-[100vw] items-center px-2 sm:px-3">
          <div className="flex min-w-[5.5rem] items-center gap-0.5">
            {showBack ? (
              <button
                type="button"
                onClick={handleBack}
                aria-label={lang === "ar" ? "رجوع" : "Back"}
                className={iconBtn}
              >
                <BackIcon className="h-5 w-5" strokeWidth={1.75} />
              </button>
            ) : null}
            <LangSwitch overlayTransparent={overlayTransparent} />
          </div>

          <div className="pointer-events-none absolute inset-x-0 flex justify-center">
            <div className="pointer-events-auto">
              <CutLogoMark />
            </div>
          </div>

          <div className="ms-auto flex min-w-[2.5rem] items-center justify-end gap-0.5">
            {store ? <StoreButton className={iconBtn} active={pathname === "/store" || pathname?.startsWith("/store/") === true} /> : null}
            <button
              ref={menuTriggerRef}
              type="button"
              onClick={toggleMenu}
              aria-label={menuOpen ? label("closeMenu") : label("openMenu")}
              aria-expanded={menuOpen}
              aria-controls={MOBILE_MENU_ID}
              className={iconBtn}
            >
              {menuOpen ? (
                <X className="h-5 w-5" strokeWidth={1.75} />
              ) : (
                <Menu className="h-5 w-5" strokeWidth={2} />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Flow spacer — skipped when a hero pulls content under the fixed bar */}
      {!hasHeroOverlay ? (
        <div
          className="pointer-events-none shrink-0 xl:hidden"
          aria-hidden
          style={{ height: "var(--cut-mobile-nav-total, 3.25rem)" }}
        />
      ) : null}

      {menuRequested && (
        <Suspense fallback={menuOpen ? (
          <p role="status" className="fixed inset-x-4 bottom-6 z-[57] mx-auto w-fit rounded-xl bg-cut-espresso px-4 py-3 text-sm text-cut-ivory">
            {lang === "ar" ? "جارٍ تحميل القائمة…" : "Loading menu…"}
          </p>
        ) : null}>
          <MobileMenuSheet open={menuOpen} onClose={closeMenu} returnFocusRef={menuTriggerRef} />
        </Suspense>
      )}
    </>
  );
}
