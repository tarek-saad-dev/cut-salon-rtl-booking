"use client";

import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence } from "framer-motion";
import { getActiveCampaign } from "@/config/campaigns";
import { markCampaignDismissed } from "@/lib/campaignStorage";
import { trackCampaignEvent } from "@/lib/campaignAnalytics";
import { useIsMobile } from "@/hooks/use-mobile";
import { useCampaignPageLoadCelebration } from "@/hooks/useCampaignPageLoadCelebration";
import CampaignAnnouncement from "./CampaignAnnouncement";
import { useLanguage } from "@/context/LanguageContext";
const CampaignPageLoadCelebration = lazy(() => import("./CampaignPageLoadCelebration"));

const CampCaesarOpeningSheet = lazy(() => import("./CampCaesarOpeningSheet"));
const CampCaesarExperience = lazy(() => import("./CampCaesarExperience"));

function CampaignLoading() {
  const { isArabic } = useLanguage();
  return (
    <p role="status" className="pointer-events-none fixed bottom-20 inset-x-4 z-[60] mx-auto w-fit rounded-xl bg-cut-espresso px-4 py-2 text-sm text-cut-ivory">
      {isArabic ? "جارٍ تحميل التفاصيل…" : "Loading details…"}
    </p>
  );
}

const HISTORY_EXPERIENCE = "cut-camp-caesar-experience";
const HISTORY_OPENING = "cut-camp-caesar-opening";

import { dispatchCampCaesarBook } from "@/lib/campaignEvents";

export default function CampCaesarCampaign() {
  const config = getActiveCampaign();
  const isMobile = useIsMobile();
  const pathname = usePathname();
  const router = useRouter();
  const isBookRoute = pathname?.startsWith("/book") ?? false;
  const {
    active: celebrationActive,
    variant,
    introPhase,
    introActive,
    loadKey,
  } = useCampaignPageLoadCelebration(Boolean(config) && !isBookRoute);

  const [openingOpen, setOpeningOpen] = useState(false);
  const [experienceOpen, setExperienceOpen] = useState(false);
  const [blockingCount, setBlockingCount] = useState(0);

  const manualOpenRef = useRef(false);
  const blockingRef = useRef(false);

  const isBlocked = blockingCount > 0;
  blockingRef.current = isBlocked;

  // Listen for booking modal / other blocking overlays
  useEffect(() => {
    const handler = (e: Event) => {
      const { open } = (e as CustomEvent<{ open: boolean }>).detail ?? {};
      setBlockingCount((c) => (open ? c + 1 : Math.max(0, c - 1)));
    };
    window.addEventListener("cut:blocking-overlay", handler);
    return () => window.removeEventListener("cut:blocking-overlay", handler);
  }, []);

  // Browser back closes campaign layers
  useEffect(() => {
    const onPopState = () => {
      if (experienceOpen) setExperienceOpen(false);
      else if (openingOpen) setOpeningOpen(false);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [experienceOpen, openingOpen]);

  const dismissOpening = useCallback(() => {
    if (!config) return;
    markCampaignDismissed(config.campaignId);
    trackCampaignEvent("camp_caesar_campaign_dismiss");
    setOpeningOpen(false);
    if (window.history.state?.[HISTORY_OPENING]) {
      window.history.back();
    }
  }, [config]);

  const openExperience = useCallback(
    (source: string) => {
      manualOpenRef.current = true;
      setOpeningOpen(false);
      setExperienceOpen(true);
      trackCampaignEvent("camp_caesar_explore_click", { source });
      window.history.pushState({ [HISTORY_EXPERIENCE]: true }, "");
    },
    [],
  );

  const closeExperience = useCallback(() => {
    setExperienceOpen(false);
    if (window.history.state?.[HISTORY_EXPERIENCE]) {
      window.history.back();
    }
  }, []);

  const openCampBooking = useCallback(
    (source: string) => {
      if (!config) return;
      trackCampaignEvent("camp_caesar_booking_click", { source });
      markCampaignDismissed(config.campaignId);
      setExperienceOpen(false);
      setOpeningOpen(false);
      // Clear campaign history markers without history.back() racing router.push
      if (
        typeof window !== "undefined" &&
        (window.history.state?.[HISTORY_OPENING] || window.history.state?.[HISTORY_EXPERIENCE])
      ) {
        window.history.replaceState({}, "");
      }

      const targetHref = `/book?mode=nearest&branch=${encodeURIComponent(config.branchCode)}`;

      if (typeof window !== "undefined" && window.location.pathname.startsWith("/book")) {
        dispatchCampCaesarBook(config.branchCode);
        const current = `${window.location.pathname}${window.location.search}`;
        if (current !== targetHref) {
          router.replace(targetHref);
        } else {
          router.refresh();
        }
        return;
      }

      router.push(targetHref);
    },
    [config, router],
  );

  const handleBookCampCaesar = useCallback(() => {
    openCampBooking("experience");
  }, [openCampBooking]);

  const handleOpeningBook = useCallback(() => {
    openCampBooking("opening_sheet");
  }, [openCampBooking]);

  const handleCampaignDiscover = useCallback(
    (source: string) => {
      manualOpenRef.current = true;
      if (isBookRoute) {
        openCampBooking(`${source}_on_book`);
        return;
      }
      openExperience(source);
    },
    [isBookRoute, openCampBooking, openExperience],
  );

  if (!config) return null;

  return (
    <>
      {celebrationActive && (
        <Suspense fallback={null}>
          <CampaignPageLoadCelebration
            key={loadKey}
            active={true}
            variant={variant}
            loadKey={loadKey}
          />
        </Suspense>
      )}

      <CampaignAnnouncement
        config={config}
        onDiscover={() => handleCampaignDiscover("announcement_bar")}
        introPhase={introPhase}
        introActive={introActive}
      />

      <Suspense fallback={<CampaignLoading />}>
      <AnimatePresence>
        {openingOpen && (
          <CampCaesarOpeningSheet
            key="opening"
            config={config}
            open={openingOpen}
            isMobile={isMobile}
            onExplore={() => openExperience("opening_sheet")}
            onBook={handleOpeningBook}
            onContinue={dismissOpening}
            onClose={dismissOpening}
          />
        )}
      </AnimatePresence>
      </Suspense>

      <Suspense fallback={<CampaignLoading />}>
      <AnimatePresence>
        {experienceOpen && (
          <CampCaesarExperience
            key="experience"
            config={config}
            open={experienceOpen}
            isMobile={isMobile}
            onClose={closeExperience}
            onBook={handleBookCampCaesar}
          />
        )}
      </AnimatePresence>
      </Suspense>
    </>
  );
}
