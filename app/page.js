import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { FullCardSelection } from "@/components/sections/barrel-carousel-section";
import { HeroSection } from "@/components/sections/hero-section";
import { StatsStrip } from "@/components/sections/stats-strip";
import { AsymmetricBento } from "@/components/sections/asymmetric-bento";
import { OemShowcase } from "@/components/sections/oem-showcase";
import { SpecializedBento } from "@/components/sections/specialized-bento";
import { AudienceBenefits } from "@/components/sections/audience-benefits";
import { StacksExplorer } from "@/components/sections/stacks-explorer";
import { AcceleratorsSection } from "@/components/sections/accelerators-section";
import { InsightsSection } from "@/components/sections/insights-section";
import { ContactSection } from "@/components/sections/contact-section";
import { ScrollEffects } from "@/components/ui/scroll-effects";
import { AmbientTelemetry } from "@/components/ui/ambient-telemetry";
import {
  ChevronBladeSection,
  DualGateLaserSection,
  EditorialMaskSection,
  FocusGlideSection,
  RadialApertureSection,
  SmokyMistSection,
  ThermalHazeSection
} from "@/components/ui/section-transitions";

export default function Home() {
  return (
    <div className="relative min-h-screen flex flex-col overflow-x-clip bg-transparent text-foreground transition-colors duration-900">
      <ScrollEffects />
      <Navbar />

      {/* Interactive Outer Side Gutters: Ambient Telemetry & Navigation Orbit */}
      {/* <AmbientTelemetry /> */}

      <main className="flex-1">
        {/* 1. Hero Section with dynamic tag search (unwrapped for instant above-the-fold LCP) */}
        <HeroSection />

        {/* Transition: RadialApertureSection (Soft) — Interactive 3D OEM Barrel Carousel spotlight */}
        <RadialApertureSection>
          <FullCardSelection />
        </RadialApertureSection>

        {/* Transition: DualGateLaserSection (Sharp) — Metrics & KPIs symmetrical center-out reveal */}
        <DualGateLaserSection>
          <StatsStrip />
        </DualGateLaserSection>

        {/* Transition: ThermalHazeSection (Soft) — Cloud, Security & Engineering architecture overview (alternates after DualGateLaser) */}
        <ThermalHazeSection>
          <AsymmetricBento />
        </ThermalHazeSection>

        {/* Transition: ChevronBladeSection (Sharp) — OEM Partner Ecosystem showcase */}
        <ChevronBladeSection>
          <OemShowcase />
        </ChevronBladeSection>

        {/* Transition: RadialApertureSection (Soft) — Specialized technical domain spotlights (alternates after ChevronBlade) */}
        <RadialApertureSection>
          <SpecializedBento />
        </RadialApertureSection>

        {/* Transition: FocusGlideSection (Soft) — Executive audience advantages summary */}
        <FocusGlideSection>
          <AudienceBenefits />
        </FocusGlideSection>

        {/* Transition: ThermalHazeSection (Soft) — 34 Solution Stacks engineering explorer (non-clipping to keep +N more popovers unclipped) */}
        <ThermalHazeSection>
          <StacksExplorer />
        </ThermalHazeSection>

        {/* Transition: FocusGlideSection (Soft) — Revenue Multiplier executive accelerator cards */}
        <FocusGlideSection>
          <AcceleratorsSection />
        </FocusGlideSection>

        {/* Transition: EditorialMaskSection (Sharp) — Cyber Security News & technical guides reading-order reveal */}
        <EditorialMaskSection>
          <InsightsSection />
        </EditorialMaskSection>

        {/* Transition: SmokyMistSection (Soft) — Contact & executive briefing CTA (alternates after EditorialMask) */}
        <SmokyMistSection>
          <ContactSection />
        </SmokyMistSection>
      </main>
      <Footer />
    </div>
  );
}
