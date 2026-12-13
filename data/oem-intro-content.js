/**
 * Verified OEM Page Content Dataset
 * Source of truth: https://coe.ivaluegroup.com/oem (verbatim extraction)
 *
 * Powers all 8 sections of /oem (`COELabs/app/oem/page.js`).
 * Edit values here to update headings, copy, steps, KPIs, or CTA links cleanly.
 */

export const oemPageContent = {
  meta: {
    title: "OEM Partners - iValue Center of Excellence",
    description:
      "The iValue Center of Excellence operationalizes OEM technology by embedding it into real enterprise stacks — creating repeatable demos that accelerate customer conviction and drive larger, faster deals."
  },

  // Section 1: #oem-hero
  hero: {
    id: "oem-hero",
    eyebrow: "iValue Center of Excellence",
    title: "Your Technology. Proven. Positioned. Sold.",
    description:
      "The iValue Center of Excellence operationalizes OEM technology by embedding it into real enterprise stacks — creating repeatable demos that accelerate customer conviction and drive larger, faster deals.",
    // Hero primary CTA links directly to the public OEM Onboarding form (/oem/onboarding)
    primaryCta: {
      label: "OEM Onboarding",
      href: "/oem/onboarding"
    },
    secondaryCta: {
      label: "View OEM Benefits",
      href: "#oem-benefits"
    },
    subline: "Sell outcomes, not features"
  },

  // Section 2: #oem-benefits
  benefits: {
    id: "oem-benefits",
    title: "What's in It for OEMs",
    subtitle: "A GTM acceleration platform — not a distributor competing for MDF.",
    items: [
      {
        id: "pipeline-acceleration",
        title: "Pipeline Acceleration",
        description: "Customers experience your technology working in real architectures.",
        icon: "Zap"
      },
      {
        id: "reduced-presales-load",
        title: "Reduced Pre-Sales Load",
        description: "Fewer custom demos and fewer one-off POCs.",
        icon: "SlidersHorizontal"
      },
      {
        id: "larger-deal-sizes",
        title: "Larger Deal Sizes",
        description: "Your product positioned as part of a broader stack — not a point solution.",
        icon: "Layers"
      },
      {
        id: "higher-win-rates",
        title: "Higher Win Rates",
        description: "Trust is built before commercial negotiation begins.",
        icon: "Trophy"
      },
      {
        id: "early-buying-cycle-influence",
        title: "Early Buying-Cycle Influence",
        description: "Engage customers before RFPs and pricing pressure.",
        icon: "Compass"
      }
    ]
  },

  // Section 3: #oem-flow
  flow: {
    id: "oem-flow",
    title: "How iValue CoE Multiplies OEM Impact",
    stages: [
      {
        id: "oem",
        title: "OEM",
        subtitle: "Demo standardization",
        description: "Build once. Reuse across field motions.",
        icon: "Cpu"
      },
      {
        id: "ivalue-coe",
        title: "iValue CoE",
        subtitle: "Architecture validation",
        description: "Compliance readiness and outcome-led storytelling.",
        icon: "ShieldCheck"
      },
      {
        id: "enterprise-customer",
        title: "Enterprise Customer",
        subtitle: "Decision acceleration",
        description: "iValue turns OEM capability into enterprise confidence.",
        icon: "Building2"
      }
    ]
  },

  // Section 4: #oem-cocreation
  cocreation: {
    id: "oem-cocreation",
    title: "Built With OEMs. Scaled by iValue.",
    items: [
      {
        id: "joint-reference-architectures",
        title: "Joint Reference Architectures",
        description: "Industry-specific and regulation-aware.",
        icon: "Network"
      },
      {
        id: "integrated-stack-demos",
        title: "Integrated Stack Demos",
        description: "Your product working with complementary technologies.",
        icon: "Boxes"
      },
      {
        id: "co-branded-use-cases",
        title: "Co-Branded Use Cases",
        description: "BFSI, Government, OT, Digital Native, Defence.",
        icon: "Briefcase"
      },
      {
        id: "field-ready-playbooks",
        title: "Field-Ready Playbooks",
        description: "Sales, pre-sales, and technical enablement.",
        icon: "BookOpenCheck"
      }
    ]
  },

  // Section 5: #oem-kpis
  kpis: {
    id: "oem-kpis",
    title: "Value Proposition.",
    items: [
      {
        id: "sales-cycle-time",
        direction: "down",
        symbol: "↓",
        label: "Sales Cycle Time"
      },
      {
        id: "win-rate",
        direction: "up",
        symbol: "↑",
        label: "Win Rate"
      },
      {
        id: "deal-size",
        direction: "up",
        symbol: "↑",
        label: "Deal Size"
      },
      {
        id: "cost-per-poc",
        direction: "down",
        symbol: "↓",
        label: "Cost per POC"
      },
      {
        id: "pipeline-predictability",
        direction: "up",
        symbol: "↑",
        label: "Pipeline Predictability"
      }
    ],
    caption: "The CoE transforms OEM innovation into measurable sales outcomes."
  },

  // Section 6: #oem-price-wars
  priceWars: {
    id: "oem-price-wars",
    title: "Win on Value. Not Discounts.",
    description:
      "When customers see your technology solving real problems in a validated stack, price becomes secondary."
  },

  // Section 7: #oem-onboarding
  onboarding: {
    id: "oem-onboarding",
    title: "OEM Onboarding Journey",
    steps: [
      { step: 1, label: "Align" },
      { step: 2, label: "Integrate" },
      { step: 3, label: "Validate" },
      { step: 4, label: "Demonstrate" },
      { step: 5, label: "Enable" },
      { step: 6, label: "Scale" }
    ],
    cta: {
      label: "Start OEM Onboarding",
      href: "/oem/onboarding"
    }
  },

  // Section 8: #oem-final-cta
  finalCta: {
    id: "oem-final-cta",
    title: "Build Once. Sell Everywhere. Scale with iValue CoE.",
    primaryCta: {
      label: "Become a CoE Partner",
      href: "/contact?type=oem"
    },
    secondaryCta: {
      label: "Schedule OEM Strategy Session",
      href: "/contact?type=oem-session"
    }
  }
};

export default oemPageContent;
