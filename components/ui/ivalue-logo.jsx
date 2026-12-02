"use client";

import React from "react";

/**
 * Official iValue Square Mark ("iV") from iValue Virtual Labs CoE Design Kit.
 */
export function IValueEmblem({ className = "size-6", alt = "iValue Mark" }) {
  return (
    <div className={`relative inline-flex items-center justify-center shrink-0 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/assets/img/design-kit/ivalue-mark.png"
        alt={alt}
        className="h-full w-full rounded-md object-contain select-none"
        onError={(e) => {
          e.currentTarget.style.display = "none";
          const fallback = e.currentTarget.nextElementSibling;
          if (fallback) fallback.style.display = "inline-block";
        }}
      />
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="hidden h-full w-full"
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="8" fill="url(#ivalue-brand-grad)" />
        <circle cx="16" cy="10" r="3.2" fill="#ffffff" />
        <path
          d="M13 16C13 14.8954 13.8954 14 15 14H17C18.1046 14 19 14.8954 19 16V24C19 25.1046 18.1046 26 17 26H15C13.8954 26 13 25.1046 13 24V16Z"
          fill="#ffffff"
        />
        <defs>
          <linearGradient id="ivalue-brand-grad" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
            <stop stopColor="#071a5c" />
            <stop offset="0.6" stopColor="#0b63d6" />
            <stop offset="1" stopColor="#00c2f2" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

/**
 * Official iValue Full Brand Wordmark + CoE Lockup
 * Light mode: full colour `ivalue-logo.png`
 * Dark mode : white `ivalue-logo-white.png`
 */
export function IValueLogo({ className = "h-7 sm:h-8", showCoe = true }) {
  return (
    <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 select-none">
      {/* Light mode full-colour iValue logo */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/assets/img/design-kit/ivalue-logo.png"
        alt="iValue Group"
        className={`w-auto shrink-0 object-contain dark:hidden ${className}`}
        onError={(e) => {
          e.currentTarget.src = "/assets/img/ivalue.png";
        }}
      />
      {/* Dark mode white iValue logo */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/assets/img/design-kit/ivalue-logo-white.png"
        alt="iValue Group"
        className={`hidden w-auto shrink-0 object-contain dark:block ${className}`}
        onError={(e) => {
          e.currentTarget.src = "/assets/img/ivalue.png";
          e.currentTarget.classList.add("brightness-0", "invert");
        }}
      />

      {showCoe && (
        <span className="shrink-0 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 font-display text-[10px] sm:text-xs font-bold tracking-[0.14em] text-indigo-600 uppercase dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300">
          COE
        </span>
      )}
    </div>
  );
}
