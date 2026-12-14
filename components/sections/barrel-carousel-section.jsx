"use client";

/**
 * Full Card Selection Section (homepage, complete self-contained section directly above Hero)
 *
 * HOW TO EDIT:
 * - Tweak speeds, card sizes, 3D stage heights, and redirect URL in the CONFIG block below.
 * - OEMs / products / logos live in @/data/marketplace-oems.js
 * - Follows strict naming: Full Card Selection (FullCardSelection)
 */

import React, { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useMotionValue, useSpring } from "motion/react";
import { ChevronLeft, ChevronRight, Layers3, ArrowUpRight, X, Sparkles, CheckCircle2 } from "lucide-react";
import { IValueEmblem } from "@/components/ui/ivalue-logo";
import { MARKETPLACE_OEMS, TOTAL_AUDITED_PRODUCTS, TOTAL_AUDITED_OEMS } from "@/data/marketplace-oems";

/* ============================================================
   CONFIG — clearly named top-level constants for easy manual editing
   ============================================================ */

// Where a click on a card goes (fallback routes when no matching Marketplace records exist)
const MARKETPLACE_HREF = "/portal/marketplace";
const MARKETPLACE_STACKS_HREF = "/portal/marketplace?tab=stacks#solutions-stack";
const OEM_API_ENDPOINT = "/api/oems";
const MARKETPLACE_STACKS_API_ENDPOINT = "/api/marketplace/solution-stacks";
const MARKETPLACE_CONTENT_API_ENDPOINT = "/api/marketplace/content";
const OEM_API_TIMEOUT_MS = 6000;

/**
 * Normalize text the same way /portal/marketplace filters OEMs & Solution Stacks
 * so we know before navigating whether a prefilled search query will return matches.
 */
function normalizeMarketplaceText(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function hasMatchingPartnerSolution(name, livePartners) {
  const q = String(name || "").toLowerCase().trim();
  if (!q || !Array.isArray(livePartners) || livePartners.length === 0) return false;
  const qNorm = normalizeMarketplaceText(q);
  return livePartners.some((item) => {
    const oem = String(item?.oem || "");
    const head = String(item?.head || "");
    const headDetails = String(item?.headDetails || "");
    return (
      oem.toLowerCase().includes(q) ||
      head.toLowerCase().includes(q) ||
      headDetails.toLowerCase().includes(q) ||
      (qNorm.length > 0 &&
        (normalizeMarketplaceText(oem).includes(qNorm) ||
          normalizeMarketplaceText(head).includes(qNorm)))
    );
  });
}

function hasMatchingSolutionStack(name, liveStacks) {
  const q = String(name || "").toLowerCase().trim();
  if (!q || !Array.isArray(liveStacks) || liveStacks.length === 0) return false;
  const qNorm = normalizeMarketplaceText(q);
  return liveStacks.some((item) => {
    const oem = String(item?.oem || "");
    const head = String(item?.head || "");
    const headDetails = String(item?.headDetails || "");
    const subs = Array.isArray(item?.subCategories) ? item.subCategories : [];
    return (
      oem.toLowerCase().includes(q) ||
      head.toLowerCase().includes(q) ||
      headDetails.toLowerCase().includes(q) ||
      subs.some((s) => String(s).toLowerCase().includes(q)) ||
      (qNorm.length > 0 &&
        (normalizeMarketplaceText(oem).includes(qNorm) ||
          normalizeMarketplaceText(head).includes(qNorm) ||
          subs.some((s) => normalizeMarketplaceText(s).includes(qNorm))))
    );
  });
}

/**
 * Barrel Carousel -> Marketplace URL Mapping (Solution Stack & Partner Cards):
 * - Cards with no product preview list (`products.length === 0`) display "Solution Stacks".
 * - Clicking a card body routes to `/portal/marketplace?partner=<Name>#oem-partners` ONLY
 *   when matching OEM Partner records exist; otherwise it checks for matching Solution Stacks
 *   and falls back cleanly to `/portal/marketplace?tab=stacks#solutions-stack` (for Solution
 *   Stack cards) or `/portal/marketplace` rather than landing on an empty search result.
 * - Clicking the "Solution Stacks" button/popover routes to `/portal/marketplace?oem=<Name>#solutions-stack`
 *   ONLY when matching Solution Stacks exist; otherwise it opens `/portal/marketplace?tab=stacks#solutions-stack`
 *   with the populated "Solution Stacks" tab pre-selected.
 * To override a specific card manually, set a custom `href` or `stacksHref` that does not
 * use the default `?partner=` / `?oem=` search params.
 */
function getPartnerSolutionsHref(oem, catalog) {
  const name = String(oem?.name || "").trim();
  const isSolutionStackCard = !Array.isArray(oem?.products) || oem.products.length === 0;
  if (!name) return isSolutionStackCard ? MARKETPLACE_STACKS_HREF : MARKETPLACE_HREF;

  if (catalog?.partnersLoaded) {
    if (hasMatchingPartnerSolution(name, catalog.partners)) {
      return `${MARKETPLACE_HREF}?partner=${encodeURIComponent(name)}#oem-partners`;
    }
    if (catalog?.stacksLoaded && hasMatchingSolutionStack(name, catalog.stacks)) {
      return `${MARKETPLACE_HREF}?oem=${encodeURIComponent(name)}#solutions-stack`;
    }
    return isSolutionStackCard ? MARKETPLACE_STACKS_HREF : MARKETPLACE_HREF;
  }

  // While live catalog metadata is still loading, avoid sending Solution Stack cards to an unverified search query
  if (isSolutionStackCard) return MARKETPLACE_STACKS_HREF;
  if (oem?.href && oem.href !== "#") return oem.href;
  return `${MARKETPLACE_HREF}?partner=${encodeURIComponent(name)}#oem-partners`;
}

function getSolutionStacksHref(oem, catalog) {
  const name = String(oem?.name || "").trim();
  const isSolutionStackCard = !Array.isArray(oem?.products) || oem.products.length === 0;
  if (!name) return MARKETPLACE_STACKS_HREF;

  if (catalog?.stacksLoaded) {
    if (hasMatchingSolutionStack(name, catalog.stacks)) {
      return `${MARKETPLACE_HREF}?oem=${encodeURIComponent(name)}#solutions-stack`;
    }
    return MARKETPLACE_STACKS_HREF;
  }

  // While live Solution Stacks are loading, default Solution Stack cards to the populated tab view
  if (isSolutionStackCard) return MARKETPLACE_STACKS_HREF;
  if (oem?.stacksHref && oem.stacksHref !== "#") return oem.stacksHref;
  return `${MARKETPLACE_HREF}?oem=${encodeURIComponent(name)}#solutions-stack`;
}

// Continuous glide speed in degrees per second (increased for smooth, dynamic motion)
const AUTO_ROTATE_DEG_PER_SEC = 2.0;

// Arrow navigation controls: how many cards one click advances
const BUTTON_STEP_CARDS = 1;
// Arrow navigation controls: while held, advance again every N milliseconds
const BUTTON_HOLD_REPEAT_MS = 1100;
// Arrow navigation controls: spring physics for smooth glide
const BUTTON_SPRING = { stiffness: 55, damping: 18, mass: 0.9 };

// Pointer drag / trackpad wheel sensitivity
const DRAG_DEG_PER_PX = 0.2;
const WHEEL_DEG_PER_PX = 0.08;
const DRAG_CLICK_THRESHOLD_PX = 6; // movement above this counts as drag, not click

// Total cards rendered around the visible front arc (odd number)
const VISIBLE_CARD_COUNT = 11;

// Responsive sizing: card dimensions, stage height, and cylinder radius (px)
// Reduced card height for sleek, proportionate cards with compact vertical footprint
const SIZES = {
  mobile: {
    cardWidth: 160,
    cardHeight: 240,
    radius: 680,
    stageHeight: 350,
    perspective: 1100
  },
  tablet: {
    cardWidth: 195,
    cardHeight: 285,
    radius: 860,
    stageHeight: 400,
    perspective: 1200
  },
  desktop: {
    cardWidth: 235,
    cardHeight: 320,
    radius: 1040,
    stageHeight: 460,
    perspective: 1300
  }
};

// Products popover dimensions & timing (rendered with highest z-index directly over the cards)
const POPOVER_WIDTH_PX = 380;
const POPOVER_CLOSE_DELAY_MS = 220;

/* ============================================================
   Helpers
   ============================================================ */

function getSizeForWidth(width) {
  if (width < 640) return SIZES.mobile;
  if (width < 1024) return SIZES.tablet;
  return SIZES.desktop;
}

/** Shortest distance (in cards) between two indexes on the ring */
function ringDistance(a, b, total) {
  const diff = Math.abs(a - b);
  return Math.min(diff, total - diff);
}

/* ============================================================
   Logo Badge (clean high-contrast tile for light & dark mode)
   ============================================================ */

function OemLogo({ oem, imgClassName = "max-h-11 sm:max-h-12 w-auto max-w-[135px] object-contain transition-transform duration-300 group-hover:scale-105", fallbackNode = null }) {
  const candidates = [
    ...(oem?.logo ? [oem.logo] : []),
    ...(Array.isArray(oem?.fallbackLogos) ? oem.fallbackLogos : [])
  ].filter(Boolean);

  const candidateKey = candidates.join("|");
  const [srcState, setSrcState] = useState({ key: candidateKey, index: 0 });
  const srcIndex = srcState.key === candidateKey ? srcState.index : 0;

  const currentSrc = candidates[srcIndex];

  if (!currentSrc) {
    if (fallbackNode) return fallbackNode;
    return (
      <span className="font-display text-sm sm:text-base font-extrabold text-neutral-800 dark:text-neutral-900 text-center leading-tight line-clamp-2">
        {oem.name}
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={currentSrc}
      alt={`${oem.name} logo`}
      loading="lazy"
      draggable={false}
      onError={() =>
        setSrcState((prev) => ({
          key: candidateKey,
          index: (prev.key === candidateKey ? prev.index : 0) + 1
        }))
      }
      className={imgClassName}
    />
  );
}

/* ============================================================
   Individual Card: [ 1. Logo ]  [ 2. OEM Name ]  [ 3. Hover Section ]
   Theme: Warm Off-White in Light Mode (#FAF8F5) with Gold/Amber Accents
   ============================================================ */

function SelectionCard({
  oem,
  isFront,
  onCardClick,
  onHoverSectionClick,
  onProductsEnter,
  onProductsLeave
}) {
  const cardRef = useRef(null);
  const productCount = Array.isArray(oem.products) ? oem.products.length : 0;

  return (
    <div
      ref={cardRef}
      role="link"
      tabIndex={0}
      aria-label={`${oem.name} - search Partner Solutions in Marketplace`}
      onClick={(e) => onCardClick(oem, e)}
      onKeyDown={(e) => {
        if (e.key === "Enter") onCardClick(oem, e);
      }}
      className={`group flex h-full w-full cursor-pointer flex-col justify-between rounded-2xl border p-3.5 sm:p-4 shadow-md transition-all duration-200 ${isFront
        ? "border-indigo-500 ring-2 ring-indigo-500/30 shadow-xl scale-[1.01] bg-[#FBF9F5] dark:bg-neutral-900/95 dark:border-sky-500 dark:ring-sky-500/30"
        : "border-neutral-200/90 bg-[#FAF8F5] dark:border-sky-500/20 dark:bg-neutral-950/85 hover:border-indigo-500 dark:hover:border-sky-500/60"
        } hover:shadow-xl`}
    >
      {/* 1. TOP: OEM Emblem / Logo Stage */}
      <div className="flex h-20 sm:h-22 items-center justify-center rounded-xl border border-neutral-200/80 bg-white px-5 py-3 shadow-xs dark:border-indigo-400/30 dark:bg-[#F5F5F7] dark:ring-1 dark:ring-white/20 transition-colors">
        <OemLogo oem={oem} />
      </div>

      {/* 2. MIDDLE: OEM Name & Category */}
      <div className="text-center px-1 my-1.5 sm:my-2">
        <h3 className="font-display text-sm sm:text-base font-extrabold leading-tight text-neutral-900 dark:text-white truncate">
          {oem.name}
        </h3>
        {oem.category && (
          <p className="mt-0.5 text-[11px] sm:text-xs text-neutral-500 dark:text-neutral-400 font-medium truncate">
            {oem.category}
          </p>
        )}
      </div>

      {/* 3. BOTTOM: Hover Section (hover reveals preview popover; click redirects to Solution Stacks search prefilled with OEM name) */}
      <button
        type="button"
        aria-label={`${oem.name} - view Solution Stacks in Marketplace`}
        onMouseEnter={(e) => onProductsEnter(oem, cardRef.current || e.currentTarget)}
        onMouseLeave={onProductsLeave}
        onFocus={(e) => onProductsEnter(oem, cardRef.current || e.currentTarget)}
        onBlur={onProductsLeave}
        onClick={(e) => {
          e.stopPropagation(); // do not trigger the card's Partner Solutions redirect
          onHoverSectionClick(oem, e);
        }}
        className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-indigo-500/40 bg-indigo-50/90 px-3 py-1.5 sm:py-2 text-xs font-bold text-neutral-900 transition-colors hover:bg-indigo-500 hover:text-white dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300 dark:hover:bg-sky-500 dark:hover:text-black"
      >
        <span className="inline-flex items-center gap-1.5 truncate">
          <Layers3 className="size-3.5 shrink-0 text-indigo-600 dark:text-sky-400 group-hover:text-white dark:group-hover:text-black transition-colors" />
          <span className="truncate">
            {productCount > 0 ? `Products (${productCount})` : "Solution Stacks"}
          </span>
        </span>
        <ArrowUpRight className="size-3.5 shrink-0 text-indigo-600 dark:text-sky-400 group-hover:text-white dark:group-hover:text-black transition-colors" />
      </button>
    </div>
  );
}

/* ============================================================
   Products Popover (Rendered directly OVER the cards with z-index 999999)
   Clicking inside routes to /portal/marketplace Solution Stacks prefilled with OEM name
   ============================================================ */

function ProductsPopover({ popover, marketplaceCatalog, onEnter, onLeave, onClose, onSelectStacks }) {
  if (typeof document === "undefined" || !document.body) return null;

  const { oem, rect } = popover;
  const products = Array.isArray(oem.products) ? oem.products : [];
  const stacksHref = getSolutionStacksHref(oem, marketplaceCatalog);

  const viewportW = window.innerWidth;
  const viewportH = window.innerHeight;

  const width = Math.min(POPOVER_WIDTH_PX, viewportW - 24);
  const left = Math.min(
    Math.max(rect.left + rect.width / 2 - width / 2, 12),
    viewportW - width - 12
  );

  // Position directly OVER the card in the viewport, clamped within screen bounds
  const targetTop = Math.max(16, Math.min(rect.top, viewportH - 420));
  const maxHeight = Math.min(viewportH - targetTop - 24, 420);

  const handleStacksClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    onSelectStacks(oem);
  };

  return createPortal(
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: -6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ type: "spring", stiffness: 320, damping: 24 }}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      role="dialog"
      aria-modal="false"
      aria-label={`${oem.name} products and solution stacks`}
      style={{
        width,
        left,
        top: targetTop,
        maxHeight,
        zIndex: 999999,
        isolation: "isolate"
      }}
      className="fixed z-[999999] flex flex-col overflow-hidden rounded-2xl border-2 border-indigo-500/80 bg-[#FAF8F5] shadow-2xl ring-4 ring-indigo-500/15 backdrop-blur-xl dark:border-sky-500/80 dark:bg-neutral-950/95 dark:ring-sky-500/20 text-neutral-900 dark:text-white"
    >
      {/* 1. Header with OEM logo, name, product count, and close button */}
      <div className="flex items-center justify-between border-b border-neutral-200/90 bg-white/90 px-4 py-3 dark:border-sky-500/20 dark:bg-neutral-900/90">
        <a
          href={stacksHref}
          onClick={handleStacksClick}
          className="flex items-center gap-3 min-w-0 flex-1 group/header"
        >
          <div className="size-10 rounded-xl bg-white dark:bg-[#F5F5F7] border border-indigo-500/30 dark:border-indigo-400/40 p-1.5 flex items-center justify-center shrink-0 shadow-2xs">
            <OemLogo
              oem={oem}
              imgClassName="max-h-7 max-w-7 object-contain"
              fallbackNode={<Layers3 className="size-5 text-indigo-600 dark:text-indigo-500" />}
            />
          </div>
          <div className="min-w-0">
            <p className="font-display text-sm font-extrabold text-neutral-900 dark:text-white leading-tight truncate group-hover/header:text-indigo-700 dark:group-hover/header:text-sky-400 transition-colors">
              {oem.name}
            </p>
            <p className="text-[11px] font-semibold text-indigo-700 dark:text-sky-400 truncate">
              {products.length > 0
                ? `${products.length} Lab-Verified Product${products.length > 1 ? "s" : ""}`
                : "View Solution Stacks"}
            </p>
          </div>
        </a>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          aria-label="Close products preview"
          className="flex size-7 cursor-pointer items-center justify-center rounded-full bg-neutral-200/70 text-neutral-700 hover:bg-neutral-300 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700 transition-colors shrink-0 ml-2"
        >
          <X className="size-4" />
        </button>
      </div>

      {/* 2. Scrollable Products List (each item routes to Solution Stacks prefilled with OEM name) */}
      <ul className="overflow-y-auto p-2.5 space-y-1.5 divide-y divide-neutral-100 dark:divide-white/5">
        {products.length > 0 ? (
          products.map((product, pIdx) => (
            <li key={`${product.name}-${pIdx}`} className="pt-1.5 first:pt-0">
              <a
                href={stacksHref}
                onClick={handleStacksClick}
                className="group/item flex items-center justify-between rounded-xl p-2.5 text-xs font-semibold text-neutral-800 hover:bg-indigo-500/10 hover:text-indigo-800 dark:text-neutral-100 dark:hover:bg-sky-500/15 dark:hover:text-sky-300 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0 pr-2">
                  <span className="size-5 rounded-full bg-indigo-500/15 text-indigo-700 dark:bg-sky-500/20 dark:text-sky-300 text-[11px] font-mono font-bold flex items-center justify-center shrink-0">
                    {pIdx + 1}
                  </span>
                  <div className="min-w-0">
                    <span className="block truncate text-neutral-900 dark:text-white font-medium">
                      {product.name}
                    </span>
                    {product.tag && (
                      <span className="block text-[10px] text-neutral-500 dark:text-neutral-400 truncate">
                        {product.tag}
                      </span>
                    )}
                  </div>
                </div>
                <ArrowUpRight className="size-4 shrink-0 text-indigo-600 dark:text-sky-400 group-hover/item:translate-x-0.5 group-hover/item:-translate-y-0.5 transition-transform" />
              </a>
            </li>
          ))
        ) : (
          <li>
            <a
              href={stacksHref}
              onClick={handleStacksClick}
              className="group/item flex items-center justify-between rounded-xl p-3 text-xs font-semibold text-neutral-800 hover:bg-indigo-500/10 hover:text-indigo-800 dark:text-neutral-100 dark:hover:bg-sky-500/15 dark:hover:text-sky-300 transition-colors"
            >
              <span className="truncate">
                Explore {oem.name} in Solution Stacks
              </span>
              <ArrowUpRight className="size-4 shrink-0 text-indigo-600 dark:text-sky-400 group-hover/item:translate-x-0.5 group-hover/item:-translate-y-0.5 transition-transform" />
            </a>
          </li>
        )}
      </ul>

      {/* 3. Footer with direct Solution Stacks CTA */}
      <div className="border-t border-neutral-200/80 bg-white/90 px-4 py-2.5 dark:border-sky-500/20 dark:bg-neutral-900/90 flex items-center justify-between text-[11px]">
        <a
          href={stacksHref}
          onClick={handleStacksClick}
          className="inline-flex items-center gap-1.5 font-semibold text-indigo-700 dark:text-sky-400 hover:underline"
        >
          <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>View Solution Stacks</span>
          <ArrowUpRight className="size-3" />
        </a>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          className="font-bold text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
        >
          Dismiss
        </button>
      </div>
    </motion.div>,
    document.body
  );
}

/* ============================================================
   Main Full Card Selection Component (Complete Section)
   ============================================================ */

export function FullCardSelection({ oems: initialOems = MARKETPLACE_OEMS }) {
  const router = useRouter();
  const [oems, setOems] = useState(
    Array.isArray(initialOems) && initialOems.length > 0 ? initialOems : MARKETPLACE_OEMS
  );
  const [marketplaceCatalog, setMarketplaceCatalog] = useState({
    stacks: [],
    partners: [],
    stacksLoaded: false,
    partnersLoaded: false
  });

  // Primary source: Read-only MySQL `oem` table via /api/oems
  // Also reads existing Marketplace catalog endpoints so Solution Stack cards never route to empty searches
  // Secondary fallback: local MARKETPLACE_OEMS array if DB/API fails, times out, or is empty
  useEffect(() => {
    let isActive = true;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), OEM_API_TIMEOUT_MS);

    async function loadOemsFromDb() {
      try {
        const [oemsRes, stacksRes, partnersRes] = await Promise.allSettled([
          fetch(OEM_API_ENDPOINT, {
            method: "GET",
            signal: controller.signal,
            cache: "no-store"
          }),
          fetch(MARKETPLACE_STACKS_API_ENDPOINT, {
            method: "GET",
            signal: controller.signal,
            cache: "no-store"
          }),
          fetch(MARKETPLACE_CONTENT_API_ENDPOINT, {
            method: "GET",
            signal: controller.signal,
            cache: "no-store"
          })
        ]);

        if (oemsRes.status === "fulfilled" && oemsRes.value.ok) {
          const data = await oemsRes.value.json();
          if (isActive && Array.isArray(data?.oems) && data.oems.length > 0) {
            setOems(data.oems);
          }
        }

        let nextStacks = [];
        let stacksLoaded = false;
        if (stacksRes.status === "fulfilled" && stacksRes.value.ok) {
          const stacksData = await stacksRes.value.json();
          if (stacksData?.success && Array.isArray(stacksData.stacks)) {
            nextStacks = stacksData.stacks;
            stacksLoaded = true;
          }
        }

        let nextPartners = [];
        let partnersLoaded = false;
        if (partnersRes.status === "fulfilled" && partnersRes.value.ok) {
          const partnersData = await partnersRes.value.json();
          if (partnersData?.success && Array.isArray(partnersData.solutions)) {
            nextPartners = partnersData.solutions;
            partnersLoaded = true;
          }
        }

        if (isActive && (stacksLoaded || partnersLoaded)) {
          setMarketplaceCatalog({
            stacks: nextStacks,
            partners: nextPartners,
            stacksLoaded,
            partnersLoaded
          });
        }
      } catch {
        // Keep local/static fallback array seamlessly on DB/network error or timeout
      } finally {
        clearTimeout(timeoutId);
      }
    }

    loadOemsFromDb();
    return () => {
      isActive = false;
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, []);

  const total = Math.max(oems.length, 1);
  const angleStep = 360 / total;

  const [size, setSize] = useState(SIZES.desktop);
  const [frontIndex, setFrontIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [popover, setPopover] = useState(null); // { oem, rect } | null

  // Dynamically expand cylinder radius when DB returns extra OEM rows so cards never overlap
  const effectiveRadius = Math.max(
    size.radius,
    Math.ceil(((size.cardWidth + 26) * total) / (2 * Math.PI))
  );
  const safeFrontIndex = ((frontIndex % total) + total) % total;

  // rotation = target angle, smoothRotation = spring-eased angle that is drawn
  const rotation = useMotionValue(0);
  const smoothRotation = useSpring(rotation, BUTTON_SPRING);
  const cylinderRef = useRef(null);

  const dragRef = useRef({ startX: 0, startRotation: 0, moved: 0 });
  const closeTimerRef = useRef(null);
  const holdTimerRef = useRef(null);

  const isPaused = isHovered || isDragging || popover !== null;

  /* ---- responsive size updates ---- */
  useEffect(() => {
    const update = () => setSize(getSizeForWidth(window.innerWidth));
    update();
    window.addEventListener("resize", update, { passive: true });
    return () => window.removeEventListener("resize", update);
  }, []);

  /* ---- update 3D cylinder transform & active center index ---- */
  useEffect(() => {
    const unsubscribe = smoothRotation.on("change", (angle) => {
      if (cylinderRef.current) {
        cylinderRef.current.style.transform = `translateZ(-${effectiveRadius}px) rotateY(${angle}deg)`;
      }
      const normalized = ((-angle % 360) + 360) % 360;
      setFrontIndex(Math.round(normalized / angleStep) % total);
    });
    if (cylinderRef.current) {
      cylinderRef.current.style.transform = `translateZ(-${effectiveRadius}px) rotateY(${smoothRotation.get()}deg)`;
    }
    return unsubscribe;
  }, [smoothRotation, effectiveRadius, angleStep, total]);

  /* ---- continuous auto-glide ---- */
  useEffect(() => {
    let frameId;
    let last = performance.now();
    const tick = (now) => {
      const deltaSeconds = (now - last) / 1000;
      last = now;
      if (!isPaused) {
        rotation.set(rotation.get() - AUTO_ROTATE_DEG_PER_SEC * deltaSeconds);
      }
      frameId = requestAnimationFrame(tick);
    };
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [isPaused, rotation]);

  /* ---- popover hover handlers ---- */
  const openPopover = useCallback((oem, element) => {
    clearTimeout(closeTimerRef.current);
    setPopover({ oem, rect: element.getBoundingClientRect() });
  }, []);

  const scheduleClosePopover = useCallback(() => {
    clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => setPopover(null), POPOVER_CLOSE_DELAY_MS);
  }, []);

  const cancelClosePopover = useCallback(() => {
    clearTimeout(closeTimerRef.current);
  }, []);

  /* ---- arrow navigation controls (click = 1 step, hold = slow repeat) ---- */
  const stepCards = useCallback(
    (direction) => {
      const snapped = Math.round(rotation.get() / angleStep) * angleStep;
      rotation.set(snapped + direction * BUTTON_STEP_CARDS * angleStep);
    },
    [rotation, angleStep]
  );

  const startHold = (direction) => {
    stepCards(direction);
    const repeat = () => {
      holdTimerRef.current = setTimeout(() => {
        stepCards(direction);
        repeat();
      }, BUTTON_HOLD_REPEAT_MS);
    };
    repeat();
  };
  const stopHold = () => clearTimeout(holdTimerRef.current);

  useEffect(() => () => {
    clearTimeout(holdTimerRef.current);
    clearTimeout(closeTimerRef.current);
  }, []);

  /* ---- dismiss popover on Escape ---- */
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setPopover(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  /* ---- pointer drag handlers ---- */
  const handlePointerDown = (e) => {
    setPopover(null);
    setIsDragging(true);
    dragRef.current = { startX: e.clientX, startRotation: rotation.get(), moved: 0 };
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    const dx = e.clientX - dragRef.current.startX;
    dragRef.current.moved = Math.max(dragRef.current.moved, Math.abs(dx));
    rotation.set(dragRef.current.startRotation + dx * DRAG_DEG_PER_PX);
  };

  const endDrag = () => {
    if (!isDragging) return;
    setIsDragging(false);
    // settle cleanly on the nearest card
    rotation.set(Math.round(rotation.get() / angleStep) * angleStep);
  };

  const handleWheel = (e) => {
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : 0;
    if (delta) rotation.set(rotation.get() - delta * WHEEL_DEG_PER_PX);
  };

  /* ---- card click -> Marketplace Partner Solutions (or Solution Stacks / Marketplace fallback if unmatched) ---- */
  const handleCardClick = useCallback(
    (oem) => {
      if (dragRef.current.moved > DRAG_CLICK_THRESHOLD_PX) return;
      setPopover(null);
      router.push(getPartnerSolutionsHref(oem, marketplaceCatalog));
    },
    [router, marketplaceCatalog]
  );

  /* ---- hover section click -> Marketplace Solution Stacks (filtered when matched, else populated Solution Stacks tab) ---- */
  const handleHoverSectionClick = useCallback(
    (oem) => {
      if (dragRef.current.moved > DRAG_CLICK_THRESHOLD_PX) return;
      setPopover(null);
      router.push(getSolutionStacksHref(oem, marketplaceCatalog));
    },
    [router, marketplaceCatalog]
  );

  // Jump directly to a specific card
  const handleJumpToIndex = (idx) => {
    const current = rotation.get();
    const target = -idx * angleStep;
    const diff = ((target - current + 180) % 360) - 180;
    rotation.set(current + diff);
  };

  const halfVisible = Math.floor(VISIBLE_CARD_COUNT / 2);

  return (
    <section
      id="full-card-selection"
      aria-labelledby="partner-ecosystem-heading"
      /* Dedicated Barrel Carousel section spacing: adjust `mt-*` / `py-*` to tune breathing room between Hero video, this section, and StatsStrip below */
      className="section-divider relative z-10 w-full mt-10 sm:mt-14 lg:mt-16 py-14 sm:py-16 lg:py-20 select-none bg-transparent"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Background ambient lighting */}
      <div className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center overflow-hidden">
        <div className="h-[460px] w-full max-w-6xl rounded-full bg-[radial-gradient(ellipse_60%_50%_at_50%_50%,rgba(0, 194, 242,0.11),transparent_70%)] blur-3xl dark:bg-[radial-gradient(ellipse_60%_50%_at_50%_50%,rgba(0, 194, 242,0.2),transparent_70%)]" />
      </div>

      <div className="mx-auto w-full max-w-7xl px-4 sm:px-8">
        {/* ========================================================
            DEDICATED SECTION HEADER & TOP-RIGHT "SEE ALL" ACTION
           ======================================================== */}
        <div className="relative mb-8 sm:mb-10 flex flex-col items-center gap-4 text-center sm:px-28">
          {/* Barrel Carousel Section Heading — edit this title text anytime to rename the section */}
          <h2
            id="partner-ecosystem-heading"
            className="font-sans text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white"
          >
            Partner & Solution Ecosystem
          </h2>

          {/* Top-Right "See All" Button (Redirects to Marketplace; centers cleanly under heading on mobile) */}
          <div className="sm:absolute sm:right-0 sm:top-1/2 sm:-translate-y-1/2 z-20">
            <Link
              href={MARKETPLACE_HREF}
              className="group inline-flex items-center gap-1.5 rounded-full border border-black bg-black px-3 py-1 sm:px-3.5 sm:py-1.5 text-xs sm:text-sm font-bold text-white transition-all hover:bg-neutral-800 hover:border-neutral-800 hover:shadow-sm dark:border-white dark:bg-white dark:text-black dark:hover:bg-neutral-200 dark:hover:border-neutral-200 cursor-pointer shadow-2xs"
            >
              <span>See All</span>
              <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>
        </div>

        {/* ========================================================
            3D STAGE CONTAINER (Explicit pixel height guarantees zero collapsing)
           ======================================================== */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerLeave={endDrag}
          onPointerCancel={endDrag}
          onWheel={handleWheel}
          style={{
            height: `${size.stageHeight}px`,
            perspective: `${size.perspective}px`
          }}
          className={`relative mx-auto flex w-full max-w-[1500px] items-center justify-center touch-pan-y ${isDragging ? "cursor-grabbing" : "cursor-grab"
            }`}
        >
          {/* 3D Cylinder Ring Container */}
          <div
            ref={cylinderRef}
            className="relative"
            style={{ width: 0, height: 0, transformStyle: "preserve-3d" }}
          >
            {oems.map((oem, index) => {
              const distance = ringDistance(index, safeFrontIndex, total);
              if (distance > halfVisible) return null; // windowed arc: render only visible cards

              // smooth opacity falloff for outer rim cards
              const opacity = distance === halfVisible ? 0.35 : distance === halfVisible - 1 ? 0.75 : 1;

              return (
                <div
                  key={oem.id}
                  style={{
                    position: "absolute",
                    width: size.cardWidth,
                    height: size.cardHeight,
                    left: -size.cardWidth / 2,
                    top: -size.cardHeight / 2,
                    opacity,
                    backfaceVisibility: "hidden",
                    WebkitBackfaceVisibility: "hidden",
                    transform: `rotateY(${index * angleStep}deg) translateZ(${effectiveRadius}px)`
                  }}
                >
                  <SelectionCard
                    oem={oem}
                    isFront={index === safeFrontIndex}
                    onCardClick={handleCardClick}
                    onHoverSectionClick={handleHoverSectionClick}
                    onProductsEnter={openPopover}
                    onProductsLeave={scheduleClosePopover}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* ========================================================
            CENTERED CONTROLS: ARROW NAVIGATION & SCRUB PILLS
           ======================================================== */}
        <div className="mt-3 sm:mt-4 flex flex-col items-center justify-center gap-2.5">
          {/* Centered Arrow Navigation Controls (< and >) */}
          <div className="flex items-center justify-center gap-3">
            {[
              { direction: 1, label: "Previous", Icon: ChevronLeft },
              { direction: -1, label: "Next", Icon: ChevronRight }
            ].map(({ direction, label, Icon }) => (
              <button
                key={label}
                type="button"
                aria-label={`${label} OEM`}
                onPointerDown={(e) => {
                  e.stopPropagation(); // prevent initiating a drag
                  startHold(direction);
                }}
                onPointerUp={stopHold}
                onPointerLeave={stopHold}
                onPointerCancel={stopHold}
                className="flex size-9 sm:size-10 cursor-pointer items-center justify-center rounded-full border border-neutral-200/90 bg-[#FAF8F5]/95 text-neutral-800 shadow-md backdrop-blur-md transition-all hover:scale-105 hover:border-indigo-500 hover:bg-white dark:border-sky-500/30 dark:bg-neutral-900/95 dark:text-neutral-100 dark:hover:border-sky-400 dark:hover:bg-neutral-800 active:scale-95"
              >
                <Icon className="size-4 sm:size-5" />
              </button>
            ))}
          </div>

          {/* Interactive Scrub Pills */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 max-w-4xl mx-auto px-2">
            {oems.map((oem, idx) => {
              const isCenter = safeFrontIndex === idx;
              const pCount = Array.isArray(oem.products) ? oem.products.length : 0;
              return (
                <button
                  key={oem.id}
                  onClick={() => handleJumpToIndex(idx)}
                  title={`${oem.name}${pCount > 0 ? ` (${pCount} products)` : ""}`}
                  aria-label={`Jump to ${oem.name}`}
                  className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${isCenter
                    ? "w-8 bg-indigo-600 dark:bg-indigo-400"
                    : "w-2 bg-neutral-300 hover:bg-neutral-400 dark:bg-neutral-700 dark:hover:bg-neutral-600"
                    }`}
                />
              );
            })}
          </div>


        </div>
      </div>

      {/* Subtle section divider below */}
      <div className="mt-4 sm:mt-5 mx-auto max-w-6xl border-b border-neutral-200/60 dark:border-white/10" />

      {/* Unclipped Products Popover Overlay */}
      {popover && (
        <ProductsPopover
          popover={popover}
          marketplaceCatalog={marketplaceCatalog}
          onEnter={cancelClosePopover}
          onLeave={scheduleClosePopover}
          onClose={() => setPopover(null)}
          onSelectStacks={handleHoverSectionClick}
        />
      )}
    </section>
  );
}

export default FullCardSelection;
