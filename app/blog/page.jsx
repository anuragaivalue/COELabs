import React, { Suspense } from "react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { BlogArchiveClient } from "@/components/blog/blog-archive-client";

export const metadata = {
  title: "Blog & Engineering Insights | iValue Center of Excellence",
  description:
    "Published cybersecurity architectures, multi-vendor solution blueprints, and lab walkthroughs from the iValue Center of Excellence team.",
  alternates: {
    canonical: "https://coe.ivaluegroup.com/blog",
  },
  openGraph: {
    title: "Blog & Engineering Insights | iValue Center of Excellence",
    description:
      "Published cybersecurity architectures, multi-vendor solution blueprints, and lab walkthroughs from the iValue Center of Excellence team.",
    type: "website",
    url: "https://coe.ivaluegroup.com/blog",
  },
};

export default function PublicBlogArchivePage() {
  return (
    <div className="relative min-h-screen flex flex-col bg-transparent text-foreground transition-colors duration-900">
      <Navbar />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-7xl px-6 sm:px-10 py-16 font-mono text-xs text-slate-500">
              Loading blog archive...
            </div>
          }
        >
          <BlogArchiveClient />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
