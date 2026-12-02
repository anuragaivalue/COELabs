import React from "react";
import { cn } from "@/lib/utils";
import { ArrowUpRight } from "lucide-react";

export function Button({
  children,
  className,
  variant = "soft",
  size = "md",
  iconRight = true,
  asChild = false,
  href,
  ...props
}) {
  const baseStyles =
    "inline-flex items-center justify-center gap-2 rounded-xl font-display text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-200 dark:focus-visible:ring-sky-500/30 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-60 cursor-pointer";

  const sizeStyles = {
    sm: "h-8 px-3 text-xs",
    md: "h-10 px-4 text-sm",
    lg: "h-11 px-6 text-sm sm:text-base",
    icon: "h-9 w-9 p-0",
  };

  const variantStyles = {
    solid:
      "bg-brand-gradient text-white shadow-lg shadow-indigo-600/20 hover:brightness-110",
    outline:
      "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-indigo-700 hover:border-indigo-200 dark:border-indigo-400/25 dark:bg-brand-ink/70 dark:text-slate-200 dark:hover:bg-indigo-950/60 dark:hover:text-sky-300 dark:hover:border-sky-400/40",
    soft:
      "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-100 hover:bg-indigo-100/80 dark:bg-indigo-500/15 dark:text-sky-300 dark:ring-indigo-400/20 dark:hover:bg-indigo-500/25",
    ghost:
      "text-slate-700 hover:bg-slate-100 hover:text-indigo-700 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-sky-300",
    cardAction:
      "bg-brand-gradient text-white text-xs font-semibold shadow-md shadow-indigo-600/20 hover:brightness-110",
  };

  const Comp = href ? "a" : "button";

  return (
    <Comp
      href={href}
      className={cn(baseStyles, sizeStyles[size], variantStyles[variant], className)}
      {...props}
    >
      {children}
      {iconRight && variant === "solid" && (
        <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      )}
    </Comp>
  );
}
