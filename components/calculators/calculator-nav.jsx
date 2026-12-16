"use client";

import React from "react";
import Link from "next/link";
import {
  LuShieldCheck,
  LuKeyRound,
  LuLock,
  LuCalculator,
  LuDatabase,
  LuServer,
  LuCloud
} from "react-icons/lu";

export function CalculatorNav({ active }) {
  const allCalculators = [
    {
      id: "soc",
      name: "SOC",
      badge: "Security Operations",
      href: "/calculator/soc",
      icon: LuShieldCheck,
    },
    {
      id: "idam",
      name: "IDAM",
      badge: "Identity & Access",
      href: "/calculator/idam",
      icon: LuKeyRound,
    },
    {
      id: "pam",
      name: "PAM",
      badge: "Privileged Access",
      href: "/calculator/pam",
      icon: LuLock,
    },
    {
      id: "dpdp",
      name: "DPDP & DSPM",
      badge: "Data Privacy",
      href: "/calculator/dpdp",
      icon: LuDatabase,
    },
    {
      id: "resilience",
      name: "Cyber Resilience",
      badge: "RTO & Continuity",
      href: "/calculator/resilience",
      icon: LuServer,
    },
    {
      id: "ztna",
      name: "ZTNA / SASE",
      badge: "Zero Trust & MPLS",
      href: "/calculator/ztna",
      icon: LuShieldCheck,
    },
    {
      id: "cnapp",
      name: "CNAPP",
      badge: "Cloud & Telemetry",
      href: "/calculator/cnapp",
      icon: LuCloud,
    },
  ];

  return (
    <div className="mb-8 print:hidden">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5 p-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md shadow-xs">
        {/* Left: ROI Accelerators Label */}
        <Link
          href="/calculator"
          className="flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-neutral-500 dark:text-neutral-400 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors shrink-0 whitespace-nowrap"
        >
          <LuCalculator className="size-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <span className="uppercase tracking-wider font-mono text-[11px]">ROI Accelerators</span>
        </Link>

        {/* Right: All 7 Calculators in a Single Horizontal Line */}
        <nav
          aria-label="Calculator Switcher"
          className="flex items-center gap-1.5 w-full xl:w-auto overflow-x-auto whitespace-nowrap pb-1 xl:pb-0"
        >
          {allCalculators.map((calc) => {
            const Icon = calc.icon;
            const isActive = active === calc.id;
            return (
              <Link
                key={calc.id}
                href={calc.href}
                className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all duration-200 shrink-0 ${
                  isActive
                    ? "bg-indigo-600 text-white shadow-sm ring-1 ring-indigo-500/50"
                    : "text-neutral-600 dark:text-neutral-300 hover:text-indigo-700 dark:hover:text-indigo-300 hover:bg-indigo-500/10 dark:hover:bg-indigo-500/10"
                }`}
              >
                <Icon className={`size-3.5 shrink-0 ${isActive ? "text-white" : "text-indigo-600 dark:text-indigo-400"}`} />
                <div className="flex flex-col text-left leading-tight">
                  <span className="font-bold">{calc.name}</span>
                  <span className={`text-[9px] font-normal hidden sm:inline ${isActive ? "text-indigo-100" : "text-neutral-400"}`}>
                    {calc.badge}
                  </span>
                </div>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
