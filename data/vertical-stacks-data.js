/**
 * Vertical Stacks Suite Dataset
 * Derived directly from verified counterpart Vertical Industry Control Matrices (`data/stack-controls.js`).
 * Covers all 8 verified counterpart verticals (434 verified control rows total) with zero fabricated copy,
 * plus links to additional newly added sector Revenue Multipliers (Healthcare, Government, Telecom).
 */

import { stackControlsData, VERTICAL_STACK_SLUGS } from "@/data/stack-controls";

const VERTICAL_UI_META = {
  BFSIControls: { id: "bfsi", icon: "Landmark" },
  Manufacturingcontrols: { id: "manufacturing", icon: "Factory" },
  EnergyPowerControls: { id: "energy-power", icon: "Zap" },
  InsuranceControls: { id: "insurance", icon: "ShieldCheck" },
  EnterpriseControls: { id: "enterprise", icon: "Building2" },
  PharmaControls: { id: "pharma", icon: "Pill" },
  DigitalNativesControls: { id: "digital-natives", icon: "Globe" },
  FintechControls: { id: "fintech", icon: "CreditCard" }
};

export const VERTICAL_DOMAINS = VERTICAL_STACK_SLUGS.map((slug) => {
  const stack = stackControlsData[slug];
  const meta = VERTICAL_UI_META[slug] || { id: slug, icon: "Building2" };
  return {
    id: meta.id,
    slug: stack.slug,
    icon: meta.icon,
    shortTitle: stack.shortTitle,
    title: stack.title,
    category: stack.category,
    overview: stack.overview,
    note: stack.note,
    columns: stack.columns,
    rows: stack.rows,
    frameworks: stack.frameworks,
    relatedCalculators: stack.relatedCalculators,
    relatedMultipliers: stack.relatedMultipliers
  };
});

export const VERTICAL_TOTAL_CONTROLS = VERTICAL_DOMAINS.reduce(
  (sum, d) => sum + d.rows.length,
  0
);

export const REGULATORY_STANDARDS = [
  "All",
  ...Array.from(new Set(VERTICAL_DOMAINS.flatMap((d) => d.frameworks)))
];

/**
 * Additional sector Revenue Multipliers added on this site (preserved & clearly linked
 * with the OEMs, products, and business needs they address).
 */
export const ADDITIONAL_SECTOR_MULTIPLIERS = [
  {
    label: "Healthcare Revenue Multiplier",
    href: "/multiplier/healthcaremultiplier",
    calculatorHref: "/calculator/dpdp",
    calculatorLabel: "DPDP Act & DSPM Calculator",
    relatesTo:
      "Forcepoint DLP/DSPM, Netskope, CyberArk, SentinelOne — HIPAA / EHR privacy, medical IoT & ransomware continuity"
  },
  {
    label: "Government Revenue Multiplier",
    href: "/multiplier/govmultiplier",
    calculatorHref: "/calculator/resilience",
    calculatorLabel: "Cyber Resilience Calculator",
    relatesTo:
      "Entrust HSM, Check Point, Tenable, Splunk — NCIIPC CII protection, sovereign infrastructure & public-sector compliance"
  },
  {
    label: "Telecom Revenue Multiplier",
    href: "/multiplier/telecommultiplier",
    calculatorHref: "/calculator/cnapp",
    calculatorLabel: "CNAPP & Observability Calculator",
    relatesTo:
      "Arista Networks, Akamai, Datadog, Confluent — 5G edge resilience, high-throughput telemetry & DDoS defense"
  }
];

export default VERTICAL_DOMAINS;
