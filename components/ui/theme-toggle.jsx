"use client";

import React from "react";
import { useTheme } from "@/lib/theme-context";
import { Sun, Moon } from "lucide-react";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className }) {
  const { theme, toggleTheme, mounted } = useTheme();

  if (!mounted) {
    return (
      <button
        aria-label="Toggle theme"
        className={cn(
          "relative inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-xs font-semibold shadow-sm transition-all duration-200",
          "bg-brand-navy text-white border border-indigo-900",
          className
        )}
      >
        <Moon className="size-3.5 text-sky-300" />
      </button>
    );
  }

  const isDark = theme === "dark";

  return (
    <button
      onClick={toggleTheme}
      type="button"
      aria-label={`Switch to ${isDark ? "light" : "dark"} theme`}
      className={cn(
        "group relative inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-xs font-semibold shadow-sm transition-all duration-200 cursor-pointer",
        isDark &&
          "bg-white text-brand-navy border border-slate-200 hover:bg-indigo-50 ring-2 ring-sky-400/25",
        !isDark &&
          "bg-brand-navy text-white border border-indigo-900 hover:bg-brand-deep ring-2 ring-indigo-600/15",
        className
      )}
    >
      <div className="relative flex items-center justify-center">
        {isDark ? (
          <Sun className="size-3.5 text-indigo-600 transition-transform group-hover:rotate-45" />
        ) : (
          <Moon className="size-3.5 text-sky-300 transition-transform group-hover:-rotate-12" />
        )}
      </div>
    </button>
  );
}
