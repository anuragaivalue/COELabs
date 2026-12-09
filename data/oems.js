/**
 * Homepage OEM's Section Dataset (`components/sections/oem-showcase.jsx`)
 *
 * URL MAPPING GUIDE (for future manual edits):
 * - Verified links below are copied directly from the live `coe.ivaluegroup.com`
 *   homepage `#clients` ("OEM's") section (no guessed/unverified external URLs).
 * - OEMs without a verified link on `coe.ivaluegroup.com` or `ivaluegroup.com/en-in/oems/`
 *   use a clean blank `url: ""` (handled safely by `OemShowcase` so clicking never
 *   opens a blank/404 page). Paste any verified external (`https://...`) or internal
 *   (`/portal/marketplace/...`) URL into `url: ""` later to enable navigation.
 */
export const oemPartners = [
  {
    name: "Arista Networks",
    category: "Cloud Networking",
    logo: "https://cdn.ivaluetv.com/oem/Arista-networks-logo.svg.png",
    // Blank href="" — no link on coe.ivaluegroup.com OEM grid; paste verified OEM URL here later
    url: "",
    description: "Cognitive cloud networking and ultra-low latency routing for large datacentre environments."
  },
  {
    name: "Check Point",
    category: "Quantum & Network Security",
    logo: "https://cdn.ivaluetv.com/oem/Check_Point_logo_2022.svg",
    // Verified counterpart URL from coe.ivaluegroup.com homepage OEM's section
    url: "https://ivalue-apac.cyberint.io/argos/account/users",
    description: "Comprehensive cybersecurity architecture preventing zero-day cyber threats across perimeter and cloud."
  },
  {
    name: "CyberArk",
    category: "Identity Security & PAM",
    logo: "https://cdn.ivaluetv.com/oem/cyberark.svg",
    // Verified counterpart URL from coe.ivaluegroup.com homepage OEM's section
    url: "https://demo-ivalue-in.cyberark.cloud/",
    description: "Privileged Access Management (PAM) and intelligent identity security across modern workloads."
  },
  {
    name: "Tenable",
    category: "Exposure Management",
    logo: "https://cdn.ivaluetv.com/oem/Tenable.svg",
    // Verified counterpart URL from coe.ivaluegroup.com homepage OEM's section
    url: "https://cloud.tenable.com/tio/app.html#/",
    description: "Vulnerability management and continuous exposure management across modern attack surfaces."
  },
  {
    name: "Entrust",
    category: "PKI & Digital Identity",
    logo: "https://cdn.ivaluetv.com/oem/entrust.png",
    // Verified counterpart URL from coe.ivaluegroup.com homepage OEM's section
    url: "https://ivalueinfosol.us.trustedauth.com/#/",
    description: "Trusted identities, cryptographic key management, and digital certificates."
  },
  {
    name: "Forcepoint",
    category: "Data-First SASE",
    logo: "https://cdn.ivaluetv.com/oem/forcepoint.svg",
    // Verified counterpart URL from coe.ivaluegroup.com homepage OEM's section
    url: "https://ivalue.dup.forcepoint.com/",
    description: "Human-centric cybersecurity with zero-trust web gateways, DLP, and cloud access security."
  },
  {
    name: "Google Cloud",
    category: "Cloud Infrastructure & SecOps",
    logo: "https://cdn.ivaluetv.com/oem/googlecloud.svg",
    // Verified counterpart URL from coe.ivaluegroup.com homepage OEM's section
    url: "https://splnfl-asia-south1.backstory.chronicle.security/",
    description: "Enterprise cloud infrastructure, Mandiant threat intelligence, and Chronicle SecOps."
  },
  {
    name: "HyperView",
    category: "Data Center Infrastructure Management",
    logo: "https://cdn.ivaluetv.com/oem/hv-logo.svg",
    // Blank href="" — no link on coe.ivaluegroup.com OEM grid; paste verified OEM URL here later
    url: "",
    description: "Next-generation cloud DCIM platform for asset tracking, capacity planning, and power optimization."
  },
  {
    name: "Netskope",
    category: "SASE & Zero Trust",
    logo: "https://cdn.ivaluetv.com/oem/Netskope-Stacked-Logo-Full-Color-RGB.png",
    // Verified counterpart URL from coe.ivaluegroup.com homepage OEM's section
    url: "https://ivalueind.goskope.com/ns#/",
    description: "Next-gen SASE, Zero Trust Network Access, and data protection across web, cloud, and private apps."
  },
  {
    name: "RSA",
    category: "Identity & Governance",
    logo: "https://cdn.ivaluetv.com/oem/RSA-Red-Logo_fb8e2b2e.svg",
    // Blank href="" — no link on coe.ivaluegroup.com OEM grid; paste verified OEM URL here later
    url: "",
    description: "AI-powered identity risk management, authentication, and compliance governance."
  },
  {
    name: "OpenText",
    category: "Information Management",
    logo: "https://cdn.ivaluetv.com/oem/OpenText_logo.svg",
    // Blank href="" — no link on coe.ivaluegroup.com OEM grid; paste verified OEM URL here later
    url: "",
    description: "Enterprise content management, digital forensics, and cybersecurity compliance."
  },
  {
    name: "SentinelOne",
    category: "Autonomous Endpoint & XDR",
    logo: "https://cdn.ivaluetv.com/oem/sentinelone-logo-bgwhite.jpg",
    // Verified counterpart URL from coe.ivaluegroup.com homepage OEM's section
    url: "https://apne1-1101-nfr.sentinelone.net/login",
    description: "Autonomous endpoint, cloud, and identity defense powered by Singularity XDR."
  },
  {
    name: "Thales",
    category: "Data Protection & Encryption",
    logo: "https://cdn.ivaluetv.com/oem/thales.png",
    // Blank href="" — no link on coe.ivaluegroup.com OEM grid; paste verified OEM URL here later
    url: "",
    description: "Hardware security modules (HSM), data encryption, and access management solutions."
  },
  {
    name: "Confluent",
    category: "Data Streaming",
    logo: "https://cdn.ivaluetv.com/oem/Confluent.png",
    // Blank href="" — no link on coe.ivaluegroup.com OEM grid; paste verified OEM URL here later
    url: "",
    description: "Data-in-motion platform built on Apache Kafka for real-time security event telemetry pipelines."
  },
  {
    name: "Chronicle",
    category: "Security Telemetry Analytics",
    logo: "https://cdn.ivaluetv.com/oem/Chronicle-RGB-Horz-Color.webp",
    // Verified counterpart URL from coe.ivaluegroup.com homepage OEM's section
    url: "https://splnfl-asia-south1.backstory.chronicle.security/",
    description: "Petabyte-scale security telemetry search, threat detection, and automated investigation."
  },
  {
    name: "Datadog",
    category: "Cloud Observability & Security",
    logo: "/assets/img/oems/datadog.svg",
    logoDark: "/assets/img/oems/datadog-dark.svg",
    // Blank href="" — no verified counterpart URL; paste verified OEM URL here later
    url: "",
    description: "Cloud infrastructure monitoring, APM, and unified security telemetry for modern hybrid workloads."
  },
  {
    name: "EDB",
    category: "Enterprise Database",
    logo: "/assets/img/oems/edb.svg",
    logoDark: "/assets/img/oems/edb-dark.svg",
    // Blank href="" — no verified counterpart URL; paste verified OEM URL here later
    url: "",
    description: "Enterprise PostgreSQL database high-availability, mission-critical security, and hybrid cloud deployment."
  },
  {
    name: "Gambit Cyber",
    category: "Threat Management & Adversary Defense",
    logo: "/assets/img/oems/gambit-cyber.svg",
    logoDark: "/assets/img/oems/gambit-cyber-dark.svg",
    // Blank href="" — no verified counterpart URL; paste verified OEM URL here later
    url: "",
    description: "Proactive adversary emulation, continuous attack surface reduction, and cyber threat telemetry."
  },
  {
    name: "Virtuozzo",
    category: "Hybrid Cloud Infrastructure",
    logo: "/assets/img/oems/virtuozzo.svg",
    logoDark: "/assets/img/oems/virtuozzo-dark.svg",
    // Blank href="" — no verified counterpart URL; paste verified OEM URL here later
    url: "",
    description: "High-density cloud virtualization, hyperconverged compute, and software-defined storage."
  }
];
