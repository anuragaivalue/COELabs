/**
 * Technology Stacks Suite Dataset
 * Derived directly from verified counterpart Multi-Stack Control Matrices (`data/stack-controls.js`).
 * Covers all 5 verified Technology Stack domains with zero fabricated metrics or unvetted copy.
 */

import { stackControlsData, TECHNOLOGY_STACK_SLUGS } from "@/data/stack-controls";

const TECH_UI_META = {
  scoControls: { id: "soc", icon: "ShieldAlert" },
  iamControls: { id: "iam", icon: "KeyRound" },
  endpointControls: { id: "endpoint", icon: "Laptop" },
  cloudSecurityControls: { id: "cloud-security", icon: "Cloud" },
  applicationSecurity: { id: "appsec", icon: "Code" }
};

export const TECHNOLOGY_DOMAINS = TECHNOLOGY_STACK_SLUGS.map((slug) => {
  const stack = stackControlsData[slug];
  const meta = TECH_UI_META[slug] || { id: slug, icon: "Layers" };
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

export const TECHNOLOGY_TOTAL_CONTROLS = TECHNOLOGY_DOMAINS.reduce(
  (sum, d) => sum + d.rows.length,
  0
);

export const TECHNOLOGY_FRAMEWORKS = Array.from(
  new Set(TECHNOLOGY_DOMAINS.flatMap((d) => d.frameworks))
);

export default TECHNOLOGY_DOMAINS;
