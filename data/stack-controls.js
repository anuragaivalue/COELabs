/**
 * Verified Multi-Stack Control Matrices & Related Function Links
 * Source of truth: https://coe.ivaluegroup.com/stack/<slug> (verbatim extraction)
 *
 * Covers all 5 Technology Stacks and 8 Vertical Industry Stacks (576 verified control rows total).
 * Zero fabricated claims; includes verified ROI Calculator & Revenue Multiplier mappings.
 */

export const stackControlsData = {
  "scoControls": {
    "slug": "scoControls",
    "shortTitle": "Security Operations Center",
    "title": "SoC Upsell Stack with Controls",
    "category": "Technology Stack",
    "overview": "The Security Operations Center (SoC) Stack Controls encompass a comprehensive set of tools and technologies designed to enhance an organization's ability to detect, respond to, and mitigate cybersecurity threats. These controls are essential for maintaining robust security posture and ensuring compliance with industry regulations.",
    "note": "Note:- Excludes Log Sources e.g. EDR, DLP, Firewall Logs etc.",
    "columns": [
      "#",
      "SoC Control Area",
      "Consolidated Requirement",
      "CERT-In",
      "RBI",
      "SEBI CSCRF",
      "IRDAI",
      "DPDP",
      "NCIIPC",
      "Technology",
      "iValue Stack Required (Multi-Stack by Design)"
    ],
    "rows": [
      [
        "1",
        "Central SIEM Platform",
        "Correlation, detection & alerting",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "SIEM",
        "Google Chronicle / Splunk / ArcSight"
      ],
      [
        "2",
        "Detection Engineering",
        "Custom detection logic & tuning",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "Detection Engineering",
        "Chronicle / Splunk / ArcSight"
      ],
      [
        "3",
        "MITRE ATT&CK Alignment",
        "Threat-aligned detections",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "ATT&CK Framework",
        "SIEM + Detection Engineering"
      ],
      [
        "4",
        "UEBA",
        "Insider threat & anomaly detection",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "UEBA",
        "Chronicle UEBA / Splunk UBA / Gurucul"
      ],
      [
        "5",
        "Identity Threat Detection",
        "AD & identity-based attack detection",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "ITDR",
        "Tenable.AD / SentinelOne"
      ],
      [
        "6",
        "Threat Intelligence Platform",
        "Intel ingestion & enrichment",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "TIP",
        "Check Point TI / Recorded Future / Google Threat Intelligence"
      ],
      [
        "7",
        "External Threat Feeds",
        "IOCs, APT, campaigns",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "Threat Feeds",
        "Check Point / Recorded Future / Google TI"
      ],
      [
        "8",
        "Dark Web Monitoring",
        "Credential & data leak monitoring",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "Digital Risk Protection",
        "CloudSEK"
      ],
      [
        "9",
        "Brand Monitoring",
        "Phishing, spoofing, impersonation",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "Brand Protection",
        "CloudSEK"
      ],
      [
        "10",
        "Threat Hunting",
        "Proactive attacker hunting",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "Threat Hunting",
        "SIEM + UEBA + TIP"
      ],
      [
        "11",
        "SOAR Platform",
        "Automated response & orchestration",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "SOAR",
        "Chronicle SOAR (Siemplify) / Splunk SOAR / OpenText SOAR"
      ],
      [
        "12",
        "Incident Case Management",
        "Alert-to-closure lifecycle",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "Case Management",
        "SOAR Platforms"
      ],
      [
        "13",
        "Playbook Management",
        "Standard IR procedures",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "IR Playbooks",
        "Chronicle SOAR / Splunk SOAR / OpenText SOAR"
      ],
      [
        "14",
        "Incident Orchestration",
        "Cross-tool containment",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "Orchestration",
        "SOAR Platforms"
      ],
      [
        "15",
        "Breach & Attack Simulation",
        "Validate detection coverage",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "BAS",
        "Keysight Threat Simulator"
      ],
      [
        "16",
        "Continuous Control Validation",
        "Detect detection drift",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "Detection Validation",
        "Keysight"
      ],
      [
        "17",
        "Deception Technology",
        "Early attacker engagement",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "✅",
        "Deception",
        "Attivo Networks /. Threacle"
      ],
      [
        "18",
        "Network Packet Capture (PCAP)",
        "Full-fidelity traffic capture",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "PCAP / Taps",
        "Keysight Network Taps"
      ],
      [
        "19",
        "Network Packet Broker",
        "Traffic aggregation & distribution",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "NPB",
        "Keysight Vision / Netscout"
      ],
      [
        "20",
        "Network Behaviour Analytics",
        "Traffic anomaly detection",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "NBAD",
        "Arista"
      ],
      [
        "21",
        "Malware Analysis",
        "File & payload analysis",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "Sandbox",
        "VirusTotal"
      ],
      [
        "22",
        "Digital Forensics",
        "Evidence acquisition & analysis",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "DFIR",
        "OpenText EnCase"
      ],
      [
        "23",
        "DFIR Services",
        "Court-defensible investigations",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "DFIR Services",
        "KapurGaurai (Retainer)"
      ],
      [
        "24",
        "Threat Attribution",
        "Actor & campaign mapping",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "Threat Research",
        "Recorded Future / Google TI / MISP"
      ],
      [
        "25",
        "SOC Dashboards",
        "Operational & exec visibility",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "SOC Dashboards",
        "SIEM / SOAR Dashboards"
      ],
      [
        "26",
        "Compliance Evidence Management",
        "Audit-ready artefacts",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "Compliance Mgmt",
        "SIEM / SOAR / GRC Platform"
      ],
      [
        "27",
        "CERT-In Reporting",
        "Mandatory incident reporting",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "Regulatory Reporting",
        "SOC Process + SIEM/SOAR"
      ],
      [
        "28",
        "XDR Platform",
        "Unified endpoint, network & cloud detection",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "XDR",
        "SentinelOne"
      ],
      [
        "30",
        "Attack Surface Management",
        "External asset discovery & risk scoring",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "ASM",
        "Mandiant"
      ],
      [
        "31",
        "PAM for SOC Analysts",
        "SOC credential vaulting & session recording",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "PAM",
        "CyberArk / Delinea"
      ],
      [
        "32",
        "NAC",
        "Quarantine & network isolation",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "NAC",
        "Arista"
      ],
      [
        "33",
        "GRC",
        "Policy, risk & regulatory governance",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "GRC",
        "Whitehats / ICA"
      ],
      [
        "34",
        "Network Performance Monitoring/ Policy Manager (NPM)",
        "Network Performance Monitoring/ Policy Manager (NPM)",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "NPM",
        "Algosec"
      ]
    ],
    "frameworks": [
      "CERT-In",
      "RBI",
      "SEBI CSCRF",
      "IRDAI",
      "DPDP",
      "NCIIPC"
    ],
    "compliance": [
      {
        "name": "CERT-In",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "RBI",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "SEBI CSCRF",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "IRDAI",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "DPDP",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "NCIIPC",
        "desc": "Mapped in verified iValue CoE control matrix"
      }
    ],
    "controls": [
      {
        "id": "1",
        "name": "Central SIEM Platform",
        "desc": "Correlation, detection & alerting"
      },
      {
        "id": "2",
        "name": "Detection Engineering",
        "desc": "Custom detection logic & tuning"
      },
      {
        "id": "3",
        "name": "MITRE ATT&CK Alignment",
        "desc": "Threat-aligned detections"
      },
      {
        "id": "4",
        "name": "UEBA",
        "desc": "Insider threat & anomaly detection"
      },
      {
        "id": "5",
        "name": "Identity Threat Detection",
        "desc": "AD & identity-based attack detection"
      },
      {
        "id": "6",
        "name": "Threat Intelligence Platform",
        "desc": "Intel ingestion & enrichment"
      },
      {
        "id": "7",
        "name": "External Threat Feeds",
        "desc": "IOCs, APT, campaigns"
      },
      {
        "id": "8",
        "name": "Dark Web Monitoring",
        "desc": "Credential & data leak monitoring"
      },
      {
        "id": "9",
        "name": "Brand Monitoring",
        "desc": "Phishing, spoofing, impersonation"
      },
      {
        "id": "10",
        "name": "Threat Hunting",
        "desc": "Proactive attacker hunting"
      },
      {
        "id": "11",
        "name": "SOAR Platform",
        "desc": "Automated response & orchestration"
      },
      {
        "id": "12",
        "name": "Incident Case Management",
        "desc": "Alert-to-closure lifecycle"
      },
      {
        "id": "13",
        "name": "Playbook Management",
        "desc": "Standard IR procedures"
      },
      {
        "id": "14",
        "name": "Incident Orchestration",
        "desc": "Cross-tool containment"
      },
      {
        "id": "15",
        "name": "Breach & Attack Simulation",
        "desc": "Validate detection coverage"
      },
      {
        "id": "16",
        "name": "Continuous Control Validation",
        "desc": "Detect detection drift"
      },
      {
        "id": "17",
        "name": "Deception Technology",
        "desc": "Early attacker engagement"
      },
      {
        "id": "18",
        "name": "Network Packet Capture (PCAP)",
        "desc": "Full-fidelity traffic capture"
      },
      {
        "id": "19",
        "name": "Network Packet Broker",
        "desc": "Traffic aggregation & distribution"
      },
      {
        "id": "20",
        "name": "Network Behaviour Analytics",
        "desc": "Traffic anomaly detection"
      },
      {
        "id": "21",
        "name": "Malware Analysis",
        "desc": "File & payload analysis"
      },
      {
        "id": "22",
        "name": "Digital Forensics",
        "desc": "Evidence acquisition & analysis"
      },
      {
        "id": "23",
        "name": "DFIR Services",
        "desc": "Court-defensible investigations"
      },
      {
        "id": "24",
        "name": "Threat Attribution",
        "desc": "Actor & campaign mapping"
      },
      {
        "id": "25",
        "name": "SOC Dashboards",
        "desc": "Operational & exec visibility"
      },
      {
        "id": "26",
        "name": "Compliance Evidence Management",
        "desc": "Audit-ready artefacts"
      },
      {
        "id": "27",
        "name": "CERT-In Reporting",
        "desc": "Mandatory incident reporting"
      },
      {
        "id": "28",
        "name": "XDR Platform",
        "desc": "Unified endpoint, network & cloud detection"
      },
      {
        "id": "30",
        "name": "Attack Surface Management",
        "desc": "External asset discovery & risk scoring"
      },
      {
        "id": "31",
        "name": "PAM for SOC Analysts",
        "desc": "SOC credential vaulting & session recording"
      },
      {
        "id": "32",
        "name": "NAC",
        "desc": "Quarantine & network isolation"
      },
      {
        "id": "33",
        "name": "GRC",
        "desc": "Policy, risk & regulatory governance"
      },
      {
        "id": "34",
        "name": "Network Performance Monitoring/ Policy Manager (NPM)",
        "desc": "Network Performance Monitoring/ Policy Manager (NPM)"
      }
    ],
    "oemEntriesCount": 30,
    "relatedCalculators": [
      {
        "label": "SoC ROI Calculator",
        "href": "/calculator/soc",
        "verifiedOnCounterpart": true,
        "relatesTo": "Splunk ES, Google Chronicle, Check Point, SentinelOne — SOC alert triage, MTTD/MTTR & ROSI"
      }
    ],
    "relatedMultipliers": [
      {
        "label": "SoC Revenue Multiplier",
        "href": "/multiplier/SoCmultiplier",
        "verifiedOnCounterpart": true,
        "relatesTo": "SIEM, SOAR, NDR & UEBA multi-stack expansion for Security Operations Centers"
      }
    ]
  },
  "iamControls": {
    "slug": "iamControls",
    "shortTitle": "IAM",
    "title": "IAM Upsell Stack with Controls",
    "category": "Technology Stack",
    "overview": "Leverage pre-built Identity and Access Management (IAM) stack controls to demonstrate secure access, compliance, and governance in real-world enterprise scenarios.",
    "note": "",
    "columns": [
      "#",
      "IDAM Control Area",
      "Consolidated Requirement",
      "CERT-In",
      "RBI",
      "SEBI CSCRF",
      "IRDAI",
      "DPDP",
      "NCIIPC",
      "Technology",
      "iValue Stack Required (Multi-Stack by Design)"
    ],
    "rows": [
      [
        "1",
        "Identity Uniqueness",
        "Unique identity, no shared IDs",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "IDAM",
        "RSA / OpenText NetIQ / Entrust IDaaS"
      ],
      [
        "2",
        "Central Identity Repository",
        "Central IAM / directory",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "IDAM",
        "RSA / NetIQ / Entrust"
      ],
      [
        "3",
        "Identity Lifecycle (JML)",
        "Joiner–Mover–Leaver",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "IDAM",
        "RSA / NetIQ"
      ],
      [
        "4",
        "Strong Authentication",
        "Secure authentication mechanisms",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "IDAM",
        "IDAM + RSA / Entrust + Yubico"
      ],
      [
        "5",
        "Multi-Factor Authentication",
        "MFA for admins, remote, cloud",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "MFA",
        "Yubico (mandatory)"
      ],
      [
        "6",
        "Adaptive / Risk Auth",
        "Context-based access",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "UEBA",
        "Gurucul (risk signals feeding IAM)"
      ],
      [
        "7",
        "Password Policy",
        "Complexity & rotation",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "IDAM",
        "RSA / NetIQ"
      ],
      [
        "8",
        "RBAC",
        "Role-based access",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "IDAM",
        "RSA / NetIQ"
      ],
      [
        "9",
        "Least Privilege",
        "Minimum required access",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "IDAM",
        "IDAM + RSA + CyberArk / ARCON"
      ],
      [
        "10",
        "Segregation of Duties",
        "Maker-Checker, Admin-Auditor",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "IDAM",
        "IDAM + RSA / NetIQ + CyberArk"
      ],
      [
        "11",
        "Privileged Account Discovery",
        "Identify privileged identities",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "ITDR",
        "ITDR: Tenable.AD"
      ],
      [
        "12",
        "Privileged Access Control",
        "JIT, approvals",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "PAM",
        "CyberArk / ARCON"
      ],
      [
        "13",
        "Privileged Session Monitoring",
        "Record privileged actions",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "PAM",
        "PAM + CyberArk + Chronicle / Splunk"
      ],
      [
        "14",
        "Credential Rotation",
        "Rotate admin & service creds",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "PAM",
        "CyberArk / ARCON"
      ],
      [
        "15",
        "Dormant Accounts",
        "Disable inactive IDs",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "IDAM",
        "IDAM + ITDR: RSA + Tenable.AD"
      ],
      [
        "16",
        "Access Reviews",
        "Periodic certification",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "IDAM",
        "RSA / NetIQ"
      ],
      [
        "17",
        "Third-Party Access",
        "Time-bound vendor access",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "IDAM",
        "IDAM + PAM + RSA + CyberArk + Yubico"
      ],
      [
        "18",
        "Service / Machine IDs",
        "Secure non-human identities",
        "⬜",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "✅",
        "PAM",
        "PAM + ITDR: CyberArk + Tenable.AD"
      ],
      [
        "19",
        "Auth Event Logging",
        "Log all auth events",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "SIEM",
        "Google Chronicle / Splunk / ArcSight"
      ],
      [
        "20",
        "Privileged Activity Logging",
        "Log admin actions",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "SIEM",
        "SIEM + Chronicle + CyberArk"
      ],
      [
        "21",
        "Log Retention",
        "Retention per mandate",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "SIEM",
        "Chronicle / ArcSight"
      ],
      [
        "22",
        "Identity Threat Detection",
        "Detect misuse, escalation",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "UEBA",
        "UEBA + ITDR: Gurucul + Tenable.AD"
      ],
      [
        "23",
        "Incident Access Revocation",
        "Kill compromised identity",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "IDAM",
        "IDAM + RSA + CyberArk"
      ],
      [
        "24",
        "Data Access Governance",
        "Need-to-know data access",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "IDAM",
        "IDAM + UEBA + RSA + Gurucul + Chronicle"
      ],
      [
        "25",
        "Audit Evidence",
        "Evidence for audits",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "SIEM",
        "SIEM + IAM Logs: Chronicle / Splunk"
      ],
      [
        "26",
        "IAM Governance",
        "Policies & oversight",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "IDAM",
        "IDAM + GRC workflows (process-driven)"
      ]
    ],
    "frameworks": [
      "CERT-In",
      "RBI",
      "SEBI CSCRF",
      "IRDAI",
      "DPDP",
      "NCIIPC"
    ],
    "compliance": [
      {
        "name": "CERT-In",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "RBI",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "SEBI CSCRF",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "IRDAI",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "DPDP",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "NCIIPC",
        "desc": "Mapped in verified iValue CoE control matrix"
      }
    ],
    "controls": [
      {
        "id": "1",
        "name": "Identity Uniqueness",
        "desc": "Unique identity, no shared IDs"
      },
      {
        "id": "2",
        "name": "Central Identity Repository",
        "desc": "Central IAM / directory"
      },
      {
        "id": "3",
        "name": "Identity Lifecycle (JML)",
        "desc": "Joiner–Mover–Leaver"
      },
      {
        "id": "4",
        "name": "Strong Authentication",
        "desc": "Secure authentication mechanisms"
      },
      {
        "id": "5",
        "name": "Multi-Factor Authentication",
        "desc": "MFA for admins, remote, cloud"
      },
      {
        "id": "6",
        "name": "Adaptive / Risk Auth",
        "desc": "Context-based access"
      },
      {
        "id": "7",
        "name": "Password Policy",
        "desc": "Complexity & rotation"
      },
      {
        "id": "8",
        "name": "RBAC",
        "desc": "Role-based access"
      },
      {
        "id": "9",
        "name": "Least Privilege",
        "desc": "Minimum required access"
      },
      {
        "id": "10",
        "name": "Segregation of Duties",
        "desc": "Maker-Checker, Admin-Auditor"
      },
      {
        "id": "11",
        "name": "Privileged Account Discovery",
        "desc": "Identify privileged identities"
      },
      {
        "id": "12",
        "name": "Privileged Access Control",
        "desc": "JIT, approvals"
      },
      {
        "id": "13",
        "name": "Privileged Session Monitoring",
        "desc": "Record privileged actions"
      },
      {
        "id": "14",
        "name": "Credential Rotation",
        "desc": "Rotate admin & service creds"
      },
      {
        "id": "15",
        "name": "Dormant Accounts",
        "desc": "Disable inactive IDs"
      },
      {
        "id": "16",
        "name": "Access Reviews",
        "desc": "Periodic certification"
      },
      {
        "id": "17",
        "name": "Third-Party Access",
        "desc": "Time-bound vendor access"
      },
      {
        "id": "18",
        "name": "Service / Machine IDs",
        "desc": "Secure non-human identities"
      },
      {
        "id": "19",
        "name": "Auth Event Logging",
        "desc": "Log all auth events"
      },
      {
        "id": "20",
        "name": "Privileged Activity Logging",
        "desc": "Log admin actions"
      },
      {
        "id": "21",
        "name": "Log Retention",
        "desc": "Retention per mandate"
      },
      {
        "id": "22",
        "name": "Identity Threat Detection",
        "desc": "Detect misuse, escalation"
      },
      {
        "id": "23",
        "name": "Incident Access Revocation",
        "desc": "Kill compromised identity"
      },
      {
        "id": "24",
        "name": "Data Access Governance",
        "desc": "Need-to-know data access"
      },
      {
        "id": "25",
        "name": "Audit Evidence",
        "desc": "Evidence for audits"
      },
      {
        "id": "26",
        "name": "IAM Governance",
        "desc": "Policies & oversight"
      }
    ],
    "oemEntriesCount": 22,
    "relatedCalculators": [
      {
        "label": "IDAM ROI & NHI Calculator",
        "href": "/calculator/idam",
        "relatesTo": "RSA, OpenText NetIQ, Entrust IDaaS, CyberArk — automated JML provisioning & NHI governance"
      },
      {
        "label": "PAM ROI & Machine Secrets Calculator",
        "href": "/calculator/pam",
        "relatesTo": "CyberArk PAM / P-Cloud / EPM, Entrust — privileged credential vaulting & JIT session control"
      }
    ],
    "relatedMultipliers": [
      {
        "label": "IDAM Revenue Multiplier",
        "href": "/multiplier/idammultiplier",
        "relatesTo": "Identity governance, adaptive MFA & privileged access stack expansion"
      }
    ]
  },
  "endpointControls": {
    "slug": "endpointControls",
    "shortTitle": "Endpoint",
    "title": "Endpoint Upsell Stack with Controls",
    "category": "Technology Stack",
    "overview": "Comprehensive Endpoint Security Stack Controls Aligned with Indian Regulatory Mandates",
    "note": "",
    "columns": [
      "#",
      "Endpoint Control Area",
      "Consolidated Requirement",
      "CERT-In",
      "RBI",
      "SEBI CSCRF",
      "IRDAI",
      "DPDP",
      "NCIIPC",
      "Technology",
      "iValue Stack Required (Multi-Stack by Design)"
    ],
    "rows": [
      [
        "1",
        "Endpoint Inventory",
        "Discover & track all endpoints",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "EDR / Asset Visibility",
        "SentinelOne"
      ],
      [
        "2",
        "Endpoint Protection Platform (EPP)",
        "Signature-based malware protection",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "EPP",
        "SentinelOne"
      ],
      [
        "3",
        "Endpoint Detection & Response (EDR)",
        "Behavioural & zero-day detection",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "EDR / XDR",
        "SentinelOne"
      ],
      [
        "4",
        "Application Whitelisting",
        "Allow only approved applications",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "Application Control",
        "SentinelOne"
      ],
      [
        "5",
        "OS Hardening",
        "Secure OS baseline configuration",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "OS Hardening",
        "SentinelOne"
      ],
      [
        "6",
        "Endpoint Privilege Management",
        "Remove local admin rights",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "EPM",
        "CyberArk EPM"
      ],
      [
        "7",
        "Credential Theft Protection",
        "Prevent credential dumping",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "EPM + MFA",
        "CyberArk EPM + Yubico"
      ],
      [
        "8",
        "Vulnerability Management",
        "Detect endpoint vulnerabilities",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "Vulnerability Mgmt",
        "Tenable VM"
      ],
      [
        "9",
        "Patch Management",
        "Ensure timely patching",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "Patch Mgmt",
        "Tenable VM (integration-led), Opentext"
      ],
      [
        "10",
        "Identity Threat Detection",
        "AD-based endpoint abuse",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "ITDR",
        "Tenable.AD"
      ],
      [
        "11",
        "Lateral Movement Detection",
        "Detect endpoint-to-endpoint spread",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "EDR + UEBA",
        "SentinelOne + Gurucul"
      ],
      [
        "12",
        "Endpoint UEBA",
        "Detect anomalous endpoint behaviour",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "UEBA",
        "Gurucul"
      ],
      [
        "13",
        "Central Alerting & Monitoring",
        "Central security visibility",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "SIEM",
        "Google Chronicle / Splunk / ArcSight"
      ],
      [
        "14",
        "Log Retention",
        "Retain endpoint logs",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "SIEM",
        "Chronicle / ArcSight"
      ],
      [
        "15",
        "Endpoint Data Loss Prevention",
        "Prevent data leakage",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "Endpoint DLP",
        "Forcepoint DLP"
      ],
      [
        "16",
        "Data Classification",
        "Identify & label sensitive data",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "Data Classification",
        "Forcepoint"
      ],
      [
        "17",
        "Device Control",
        "Control USB & peripherals",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "Device Control",
        "Forcepoint"
      ],
      [
        "18",
        "Email Security (BEC)",
        "Protect against phishing & BEC",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "Email Security",
        "Forcepoint Email Security"
      ],
      [
        "19",
        "Browser Security",
        "Secure browser-based access",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "Browser Security",
        "Google SecOps"
      ],
      [
        "20",
        "Remote Browser Isolation",
        "Isolate risky web sessions",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "RBI",
        "Google SecOps"
      ],
      [
        "21",
        "Zero Trust Endpoint Access",
        "Continuous user/device verification",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "Zero Trust",
        "SentinelOne + CyberArk + Yubico"
      ],
      [
        "22",
        "Third-Party Endpoint Control",
        "Secure vendor endpoints",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "EDR + EPM",
        "SentinelOne + CyberArk"
      ],
      [
        "23",
        "Incident Response (Endpoint)",
        "Containment & remediation",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "EDR + SIEM",
        "SentinelOne + Chronicle"
      ],
      [
        "24",
        "Forensics Readiness",
        "Endpoint investigation",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "EDR + SIEM",
        "SentinelOne + Splunk"
      ],
      [
        "25",
        "Deception Technology",
        "Lure & detect attackers",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "Deception",
        "Threacle"
      ],
      [
        "26",
        "User Awareness & Training",
        "Reduce human risk",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "Security Awareness",
        "Progist"
      ],
      [
        "27",
        "Audit Evidence & Reporting",
        "Audit-ready endpoint evidence",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "SIEM / Reporting",
        "Chronicle / Splunk"
      ]
    ],
    "frameworks": [
      "CERT-In",
      "RBI",
      "SEBI CSCRF",
      "IRDAI",
      "DPDP",
      "NCIIPC"
    ],
    "compliance": [
      {
        "name": "CERT-In",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "RBI",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "SEBI CSCRF",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "IRDAI",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "DPDP",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "NCIIPC",
        "desc": "Mapped in verified iValue CoE control matrix"
      }
    ],
    "controls": [
      {
        "id": "1",
        "name": "Endpoint Inventory",
        "desc": "Discover & track all endpoints"
      },
      {
        "id": "2",
        "name": "Endpoint Protection Platform (EPP)",
        "desc": "Signature-based malware protection"
      },
      {
        "id": "3",
        "name": "Endpoint Detection & Response (EDR)",
        "desc": "Behavioural & zero-day detection"
      },
      {
        "id": "4",
        "name": "Application Whitelisting",
        "desc": "Allow only approved applications"
      },
      {
        "id": "5",
        "name": "OS Hardening",
        "desc": "Secure OS baseline configuration"
      },
      {
        "id": "6",
        "name": "Endpoint Privilege Management",
        "desc": "Remove local admin rights"
      },
      {
        "id": "7",
        "name": "Credential Theft Protection",
        "desc": "Prevent credential dumping"
      },
      {
        "id": "8",
        "name": "Vulnerability Management",
        "desc": "Detect endpoint vulnerabilities"
      },
      {
        "id": "9",
        "name": "Patch Management",
        "desc": "Ensure timely patching"
      },
      {
        "id": "10",
        "name": "Identity Threat Detection",
        "desc": "AD-based endpoint abuse"
      },
      {
        "id": "11",
        "name": "Lateral Movement Detection",
        "desc": "Detect endpoint-to-endpoint spread"
      },
      {
        "id": "12",
        "name": "Endpoint UEBA",
        "desc": "Detect anomalous endpoint behaviour"
      },
      {
        "id": "13",
        "name": "Central Alerting & Monitoring",
        "desc": "Central security visibility"
      },
      {
        "id": "14",
        "name": "Log Retention",
        "desc": "Retain endpoint logs"
      },
      {
        "id": "15",
        "name": "Endpoint Data Loss Prevention",
        "desc": "Prevent data leakage"
      },
      {
        "id": "16",
        "name": "Data Classification",
        "desc": "Identify & label sensitive data"
      },
      {
        "id": "17",
        "name": "Device Control",
        "desc": "Control USB & peripherals"
      },
      {
        "id": "18",
        "name": "Email Security (BEC)",
        "desc": "Protect against phishing & BEC"
      },
      {
        "id": "19",
        "name": "Browser Security",
        "desc": "Secure browser-based access"
      },
      {
        "id": "20",
        "name": "Remote Browser Isolation",
        "desc": "Isolate risky web sessions"
      },
      {
        "id": "21",
        "name": "Zero Trust Endpoint Access",
        "desc": "Continuous user/device verification"
      },
      {
        "id": "22",
        "name": "Third-Party Endpoint Control",
        "desc": "Secure vendor endpoints"
      },
      {
        "id": "23",
        "name": "Incident Response (Endpoint)",
        "desc": "Containment & remediation"
      },
      {
        "id": "24",
        "name": "Forensics Readiness",
        "desc": "Endpoint investigation"
      },
      {
        "id": "25",
        "name": "Deception Technology",
        "desc": "Lure & detect attackers"
      },
      {
        "id": "26",
        "name": "User Awareness & Training",
        "desc": "Reduce human risk"
      },
      {
        "id": "27",
        "name": "Audit Evidence & Reporting",
        "desc": "Audit-ready endpoint evidence"
      }
    ],
    "oemEntriesCount": 21,
    "relatedCalculators": [
      {
        "label": "Cyber Resilience & Ransomware Calculator",
        "href": "/calculator/resilience",
        "relatesTo": "SentinelOne EDR/XDR, Check Point Harmony, Forcepoint — ransomware RTO recovery & downtime avoidance"
      }
    ],
    "relatedMultipliers": [
      {
        "label": "Cyber Resilience Revenue Multiplier",
        "href": "/multiplier/cyberresiliencemultiplier",
        "relatesTo": "Autonomous endpoint defense, rollback & ransomware continuity architectures"
      },
      {
        "label": "ZTNA Revenue Multiplier",
        "href": "/multiplier/ztnamultiplier",
        "relatesTo": "Zero-trust device posture & secure remote endpoint access"
      }
    ]
  },
  "cloudSecurityControls": {
    "slug": "cloudSecurityControls",
    "shortTitle": "Cloud Security",
    "title": "Cloud Security Upsell Stack with Controls",
    "category": "Technology Stack",
    "overview": "Comprehensive mapping of cloud security controls to Indian regulatory mandates, ensuring robust compliance and protection across multi-cloud environments.",
    "note": "",
    "columns": [
      "#",
      "Cloud Security Control Area",
      "Consolidated Requirement",
      "CERT-In",
      "RBI",
      "SEBI CSCRF",
      "IRDAI",
      "DPDP",
      "NCIIPC",
      "Technology",
      "iValue Stack Required (Multi-Stack by Design)"
    ],
    "rows": [
      [
        "1",
        "Cloud Asset Inventory",
        "Discover all IaaS / PaaS / SaaS assets",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "CSPM / CAASM",
        "Wiz"
      ],
      [
        "2",
        "Cloud Configuration Management",
        "Detect cloud misconfigurations",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "CSPM",
        "Wiz"
      ],
      [
        "3",
        "Cloud Risk Prioritisation",
        "Risk-based exposure analysis",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "CNAPP",
        "Wiz"
      ],
      [
        "4",
        "Cloud IAM Governance",
        "Least privilege & access hygiene",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "CIEM / IDAM",
        "RSA / OpenText NetIQ"
      ],
      [
        "5",
        "Privileged Cloud Access",
        "Secure cloud admin access",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "PAM",
        "CyberArk"
      ],
      [
        "6",
        "Cloud MFA",
        "Phishing-resistant authentication",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "MFA",
        "Yubico"
      ],
      [
        "7",
        "Cloud Network Firewall",
        "Control north-south traffic",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "CNFW / Firewall",
        "Check Point"
      ],
      [
        "8",
        "Cloud WAF",
        "Protect cloud applications",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "WAF",
        "Check Point"
      ],
      [
        "9",
        "Cloud Workload Protection",
        "Secure VMs & cloud workloads",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "CWPP",
        "Wiz"
      ],
      [
        "10",
        "Container Security",
        "Image & runtime security",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "CNAPP",
        "Wiz"
      ],
      [
        "11",
        "Kubernetes Security",
        "K8s posture & runtime protection",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "CNAPP",
        "Wiz"
      ],
      [
        "12",
        "Cloud Vulnerability Management",
        "VM & image vulnerability detection",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "Cloud VM",
        "Tenable Cloud Security"
      ],
      [
        "13",
        "Patch Hygiene (Cloud)",
        "OS & workload patch visibility",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "VM / Patch Mgmt",
        "Tenable"
      ],
      [
        "14",
        "Cloud Network Traffic Visibility",
        "East-west traffic monitoring",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "NDR",
        "Arista"
      ],
      [
        "15",
        "Network Behaviour Analytics",
        "Detect anomalous cloud traffic",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "NBAD",
        "Arista"
      ],
      [
        "16",
        "SaaS Security Posture",
        "SaaS configuration & risk",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "SSPM",
        "Wiz"
      ],
      [
        "17",
        "CASB",
        "Control SaaS access & data",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "✅",
        "⬜",
        "CASB",
        "Check Point / Forcepoint"
      ],
      [
        "18",
        "Cloud Data Discovery",
        "Identify sensitive cloud data",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "DSPM",
        "Forcepoint DSPM"
      ],
      [
        "19",
        "Cloud Data Protection",
        "Prevent cloud data leakage",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "Cloud DLP",
        "Forcepoint"
      ],
      [
        "20",
        "API Security",
        "Secure cloud & SaaS APIs",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "API Security",
        "Levo + Wiz"
      ],
      [
        "21",
        "Cloud Threat Detection",
        "Detect cloud-native attacks",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "CDR",
        "Wiz"
      ],
      [
        "22",
        "Cloud UEBA",
        "Detect anomalous cloud usage",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "UEBA",
        "Gurucul"
      ],
      [
        "23",
        "SASE",
        "Secure cloud access & ZTNA",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "SASE",
        "Check Point SASE"
      ],
      [
        "24",
        "Cloud Log Collection",
        "Centralised cloud logging",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "SIEM",
        "Splunk / Google Chronicle"
      ],
      [
        "25",
        "Log Retention (Cloud)",
        "Retain logs per mandate",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "SIEM",
        "Splunk / Chronicle"
      ],
      [
        "26",
        "Incident Response (Cloud)",
        "Containment & response",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "SIEM / SOAR",
        "Splunk / Chronicle"
      ],
      [
        "27",
        "Compliance & Audit Reporting",
        "Audit-ready cloud evidence",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "GRC / SIEM",
        "Wiz + Splunk"
      ]
    ],
    "frameworks": [
      "CERT-In",
      "RBI",
      "SEBI CSCRF",
      "IRDAI",
      "DPDP",
      "NCIIPC"
    ],
    "compliance": [
      {
        "name": "CERT-In",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "RBI",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "SEBI CSCRF",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "IRDAI",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "DPDP",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "NCIIPC",
        "desc": "Mapped in verified iValue CoE control matrix"
      }
    ],
    "controls": [
      {
        "id": "1",
        "name": "Cloud Asset Inventory",
        "desc": "Discover all IaaS / PaaS / SaaS assets"
      },
      {
        "id": "2",
        "name": "Cloud Configuration Management",
        "desc": "Detect cloud misconfigurations"
      },
      {
        "id": "3",
        "name": "Cloud Risk Prioritisation",
        "desc": "Risk-based exposure analysis"
      },
      {
        "id": "4",
        "name": "Cloud IAM Governance",
        "desc": "Least privilege & access hygiene"
      },
      {
        "id": "5",
        "name": "Privileged Cloud Access",
        "desc": "Secure cloud admin access"
      },
      {
        "id": "6",
        "name": "Cloud MFA",
        "desc": "Phishing-resistant authentication"
      },
      {
        "id": "7",
        "name": "Cloud Network Firewall",
        "desc": "Control north-south traffic"
      },
      {
        "id": "8",
        "name": "Cloud WAF",
        "desc": "Protect cloud applications"
      },
      {
        "id": "9",
        "name": "Cloud Workload Protection",
        "desc": "Secure VMs & cloud workloads"
      },
      {
        "id": "10",
        "name": "Container Security",
        "desc": "Image & runtime security"
      },
      {
        "id": "11",
        "name": "Kubernetes Security",
        "desc": "K8s posture & runtime protection"
      },
      {
        "id": "12",
        "name": "Cloud Vulnerability Management",
        "desc": "VM & image vulnerability detection"
      },
      {
        "id": "13",
        "name": "Patch Hygiene (Cloud)",
        "desc": "OS & workload patch visibility"
      },
      {
        "id": "14",
        "name": "Cloud Network Traffic Visibility",
        "desc": "East-west traffic monitoring"
      },
      {
        "id": "15",
        "name": "Network Behaviour Analytics",
        "desc": "Detect anomalous cloud traffic"
      },
      {
        "id": "16",
        "name": "SaaS Security Posture",
        "desc": "SaaS configuration & risk"
      },
      {
        "id": "17",
        "name": "CASB",
        "desc": "Control SaaS access & data"
      },
      {
        "id": "18",
        "name": "Cloud Data Discovery",
        "desc": "Identify sensitive cloud data"
      },
      {
        "id": "19",
        "name": "Cloud Data Protection",
        "desc": "Prevent cloud data leakage"
      },
      {
        "id": "20",
        "name": "API Security",
        "desc": "Secure cloud & SaaS APIs"
      },
      {
        "id": "21",
        "name": "Cloud Threat Detection",
        "desc": "Detect cloud-native attacks"
      },
      {
        "id": "22",
        "name": "Cloud UEBA",
        "desc": "Detect anomalous cloud usage"
      },
      {
        "id": "23",
        "name": "SASE",
        "desc": "Secure cloud access & ZTNA"
      },
      {
        "id": "24",
        "name": "Cloud Log Collection",
        "desc": "Centralised cloud logging"
      },
      {
        "id": "25",
        "name": "Log Retention (Cloud)",
        "desc": "Retain logs per mandate"
      },
      {
        "id": "26",
        "name": "Incident Response (Cloud)",
        "desc": "Containment & response"
      },
      {
        "id": "27",
        "name": "Compliance & Audit Reporting",
        "desc": "Audit-ready cloud evidence"
      }
    ],
    "oemEntriesCount": 17,
    "relatedCalculators": [
      {
        "label": "CNAPP & Cloud Observability Calculator",
        "href": "/calculator/cnapp",
        "relatesTo": "Wiz, Datadog, Check Point CloudGuard, Confluent — multi-cloud CSPM, Kubernetes & telemetry savings"
      },
      {
        "label": "ZTNA / SASE Consolidation Calculator",
        "href": "/calculator/ztna",
        "relatesTo": "Netskope, Cloudflare ZTNA, Forcepoint ONE — cloud-delivered SASE & VPN/MPLS consolidation"
      }
    ],
    "relatedMultipliers": [
      {
        "label": "Cloud Security Revenue Multiplier",
        "href": "/multiplier/cloudsecuritymultiplier",
        "relatesTo": "CNAPP, CSPM, CWPP & multi-cloud governance stack expansion"
      },
      {
        "label": "ZTNA Revenue Multiplier",
        "href": "/multiplier/ztnamultiplier",
        "relatesTo": "Zero Trust Network Access & SSE cloud edge consolidation"
      }
    ]
  },
  "applicationSecurity": {
    "slug": "applicationSecurity",
    "shortTitle": "Application Security",
    "title": "Application Security Upsell Stack with Controls",
    "category": "Technology Stack",
    "overview": "Comprehensive overview of Application Security controls aligned with regulatory requirements and recommended technologies.",
    "note": "",
    "columns": [
      "#",
      "Application Security Control Area",
      "Consolidated Requirement",
      "CERT-In",
      "RBI",
      "SEBI CSCRF",
      "IRDAI",
      "DPDP",
      "NCIIPC",
      "Technology",
      "iValue Stack Required (Multi-Stack by Design)"
    ],
    "rows": [
      [
        "1",
        "SBOM (Software Bill of Materials)",
        "Component & dependency inventory",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "SBOM / Supply Chain",
        "OpenText Fortify"
      ],
      [
        "2",
        "Secure SDLC Governance",
        "Security embedded in SDLC",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "Secure SDLC",
        "Process + iValue COE"
      ],
      [
        "3",
        "Application & API Inventory",
        "Discover apps & APIs",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "App Discovery",
        "CMDB / Process"
      ],
      [
        "4",
        "Static Application Security Testing",
        "Source code analysis",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "SAST",
        "OpenText Fortify"
      ],
      [
        "5",
        "Software Composition Analysis",
        "OSS dependency risk",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "SCA",
        "OpenText Fortify"
      ],
      [
        "6",
        "CI/CD Pipeline Security",
        "Shift-left security",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "DevSecOps",
        "OpenText Fortify + Digital.ai"
      ],
      [
        "7",
        "Dynamic Application Security Testing",
        "Runtime vulnerability testing",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "DAST",
        "OpenText Fortify (WebInspect)"
      ],
      [
        "8",
        "API Security Testing",
        "REST / GraphQL testing",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "API Testing",
        "OpenText Fortify"
      ],
      [
        "9",
        "Mobile App Security Testing",
        "Android / iOS testing",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "MAST",
        "OpenText Fortify"
      ],
      [
        "10",
        "Runtime App Protection",
        "In-app exploit prevention",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "RASP",
        "Imperva RASP"
      ],
      [
        "11",
        "Web Application Firewall",
        "OWASP Top-10 protection",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "WAF",
        "Imperva WAF"
      ],
      [
        "12",
        "Bot Protection",
        "Prevent abuse & scraping",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "Bot Mgmt",
        "Imperva"
      ],
      [
        "13",
        "API Runtime Protection",
        "Protect APIs in production",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "API Security",
        "Imperva + Levo"
      ],
      [
        "14",
        "Application DDoS Protection",
        "Availability protection",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "DDoS",
        "Imperva"
      ],
      [
        "15",
        "Identity & App Access Control",
        "User access security",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "IDAM",
        "RSA / OpenText NetIQ"
      ],
      [
        "16",
        "Strong Authentication",
        "MFA for applications",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "MFA",
        "Yubico"
      ],
      [
        "17",
        "Privileged Application Access",
        "Admin access control",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "PAM",
        "CyberArk"
      ],
      [
        "18",
        "Secrets Management",
        "Protect API keys & creds",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "Secrets Mgmt",
        "CyberArk"
      ],
      [
        "19",
        "Cryptographic Key Management",
        "Secure key storage & operations",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "✅",
        "HSM / KMS",
        "Thales / Utimaco / Entrust"
      ],
      [
        "20",
        "Code & Binary Signing",
        "App integrity & trust",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "Code Signing + HSM",
        "Thales / Entrust + e-Mudra"
      ],
      [
        "21",
        "TLS & API Certificate Protection",
        "Secure app communications",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "PKI + HSM",
        "Entrust / Thales + e-Mudra"
      ],
      [
        "22",
        "Application Logging",
        "Security-relevant logs",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "App Logging",
        "Native / Integrated"
      ],
      [
        "23",
        "Application Security Monitoring",
        "Runtime threat detection",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "SIEM",
        "Google Chronicle / Splunk"
      ],
      [
        "24",
        "Application UEBA",
        "Behavioural anomaly detection",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "UEBA",
        "Gurucul"
      ],
      [
        "25",
        "Application Threat Intelligence",
        "App-specific threat context",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "Threat Intel",
        "Check Point / Recorded Future"
      ],
      [
        "26",
        "Application Incident Response",
        "App-level IR",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "IR / SOAR",
        "Chronicle SOAR / Splunk SOAR / OpenText SOAR"
      ],
      [
        "27",
        "Vulnerability Disclosure Program",
        "External vuln intake",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "VDP",
        "OpenText Fortify"
      ],
      [
        "28",
        "Compliance & Audit Evidence",
        "AppSec audit artefacts",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "Compliance",
        "SIEM + Fortify"
      ],
      [
        "29",
        "Developer Security Awareness",
        "Secure coding training",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "Training",
        "Progist"
      ]
    ],
    "frameworks": [
      "CERT-In",
      "RBI",
      "SEBI CSCRF",
      "IRDAI",
      "DPDP",
      "NCIIPC"
    ],
    "compliance": [
      {
        "name": "CERT-In",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "RBI",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "SEBI CSCRF",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "IRDAI",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "DPDP",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "NCIIPC",
        "desc": "Mapped in verified iValue CoE control matrix"
      }
    ],
    "controls": [
      {
        "id": "1",
        "name": "SBOM (Software Bill of Materials)",
        "desc": "Component & dependency inventory"
      },
      {
        "id": "2",
        "name": "Secure SDLC Governance",
        "desc": "Security embedded in SDLC"
      },
      {
        "id": "3",
        "name": "Application & API Inventory",
        "desc": "Discover apps & APIs"
      },
      {
        "id": "4",
        "name": "Static Application Security Testing",
        "desc": "Source code analysis"
      },
      {
        "id": "5",
        "name": "Software Composition Analysis",
        "desc": "OSS dependency risk"
      },
      {
        "id": "6",
        "name": "CI/CD Pipeline Security",
        "desc": "Shift-left security"
      },
      {
        "id": "7",
        "name": "Dynamic Application Security Testing",
        "desc": "Runtime vulnerability testing"
      },
      {
        "id": "8",
        "name": "API Security Testing",
        "desc": "REST / GraphQL testing"
      },
      {
        "id": "9",
        "name": "Mobile App Security Testing",
        "desc": "Android / iOS testing"
      },
      {
        "id": "10",
        "name": "Runtime App Protection",
        "desc": "In-app exploit prevention"
      },
      {
        "id": "11",
        "name": "Web Application Firewall",
        "desc": "OWASP Top-10 protection"
      },
      {
        "id": "12",
        "name": "Bot Protection",
        "desc": "Prevent abuse & scraping"
      },
      {
        "id": "13",
        "name": "API Runtime Protection",
        "desc": "Protect APIs in production"
      },
      {
        "id": "14",
        "name": "Application DDoS Protection",
        "desc": "Availability protection"
      },
      {
        "id": "15",
        "name": "Identity & App Access Control",
        "desc": "User access security"
      },
      {
        "id": "16",
        "name": "Strong Authentication",
        "desc": "MFA for applications"
      },
      {
        "id": "17",
        "name": "Privileged Application Access",
        "desc": "Admin access control"
      },
      {
        "id": "18",
        "name": "Secrets Management",
        "desc": "Protect API keys & creds"
      },
      {
        "id": "19",
        "name": "Cryptographic Key Management",
        "desc": "Secure key storage & operations"
      },
      {
        "id": "20",
        "name": "Code & Binary Signing",
        "desc": "App integrity & trust"
      },
      {
        "id": "21",
        "name": "TLS & API Certificate Protection",
        "desc": "Secure app communications"
      },
      {
        "id": "22",
        "name": "Application Logging",
        "desc": "Security-relevant logs"
      },
      {
        "id": "23",
        "name": "Application Security Monitoring",
        "desc": "Runtime threat detection"
      },
      {
        "id": "24",
        "name": "Application UEBA",
        "desc": "Behavioural anomaly detection"
      },
      {
        "id": "25",
        "name": "Application Threat Intelligence",
        "desc": "App-specific threat context"
      },
      {
        "id": "26",
        "name": "Application Incident Response",
        "desc": "App-level IR"
      },
      {
        "id": "27",
        "name": "Vulnerability Disclosure Program",
        "desc": "External vuln intake"
      },
      {
        "id": "28",
        "name": "Compliance & Audit Evidence",
        "desc": "AppSec audit artefacts"
      },
      {
        "id": "29",
        "name": "Developer Security Awareness",
        "desc": "Secure coding training"
      }
    ],
    "oemEntriesCount": 22,
    "relatedCalculators": [
      {
        "label": "CNAPP & Cloud Observability Calculator",
        "href": "/calculator/cnapp",
        "relatesTo": "OpenText Fortify, Imperva/Thales WAF, Akamai, Datadog — cloud-native app & API protection"
      }
    ],
    "relatedMultipliers": [
      {
        "label": "AppSec Revenue Multiplier",
        "href": "/multiplier/appsecmultiplier",
        "relatesTo": "SAST, DAST, SCA, SBOM & WAAP/API runtime protection growth"
      }
    ]
  },
  "BFSIControls": {
    "slug": "BFSIControls",
    "shortTitle": "BFSI",
    "title": "BFSI Upsell Stack with Controls",
    "category": "Vertical Industry Stack",
    "overview": "BFSI (Banking, Financial Services, and Insurance) sector requires robust Identity and Access Management (IDAM) controls to ensure the security and integrity of sensitive financial data. The following table outlines the key IDAM control areas, consolidated requirements, and their alignment with various regulatory mandates such as CERT-In, RBI, SEBI CSCRF, IRDAI, DPDP, and NCIIPC.",
    "note": "",
    "columns": [
      "#",
      "Domain",
      "Control Area",
      "Control Description",
      "What it Secures",
      "Technology Category",
      "iValue OEM / Tools",
      "CERT-In",
      "RBI",
      "SEBI CSCRF",
      "IRDAI",
      "DPDP",
      "NCIIPC",
      "PCI DSS 4.0",
      "ISO 27001:2022"
    ],
    "rows": [
      [
        "1",
        "Governance",
        "Security Governance & Policy",
        "Enterprise security policy, roles, approvals, accountability",
        "Enterprise",
        "GRC/Governance",
        "Whitehats",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅"
      ],
      [
        "2",
        "Governance",
        "Control Framework Mapping",
        "Map controls to CERT-In/RBI/SEBI/IRDAI/DPDP/PCI/ISO",
        "Compliance",
        "GRC",
        "Whitehats",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅"
      ],
      [
        "3",
        "Governance",
        "Risk Assessment (Enterprise)",
        "Periodic cyber risk assessments; inherent/residual risk",
        "Risk posture",
        "Risk/GRC",
        "Whitehats",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅"
      ],
      [
        "4",
        "Governance",
        "Cyber Risk Quantification",
        "Loss scenarios, financial impact modeling, cyber VaR",
        "Business risk",
        "Risk Quantification",
        "Whitehats",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "5",
        "Governance",
        "Compliance Evidence Management",
        "Evidence collection, control attestation, audits",
        "Audit readiness",
        "GRC",
        "Whitehats",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅"
      ],
      [
        "6",
        "Governance",
        "Regulatory Reporting Process",
        "CERT-In incident reporting workflow & SLA tracking",
        "Reg reporting",
        "Process",
        "Whitehats + SOC",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "⬜"
      ],
      [
        "7",
        "Governance",
        "Third-Party Risk Management",
        "Vendor/fintech/TPA risk onboarding, due diligence, reviews",
        "Supply chain",
        "TPRM",
        "Whitehats, RSA",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅"
      ],
      [
        "8",
        "Governance",
        "Security Awareness Program",
        "Org-wide training, phishing drills, role-based training",
        "People risk",
        "Awareness",
        "Progist",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "9",
        "Governance",
        "Privacy Governance (DPDP)",
        "DPO roles, privacy impact, purpose limitation governance",
        "Personal data",
        "Privacy/GRC",
        "Whitehats",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "10",
        "Governance",
        "BCP/DR Governance",
        "BCP policy, DR tests, RTO/RPO governance",
        "Resilience",
        "BCP/DR",
        "OpenText",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "✅",
        "✅"
      ],
      [
        "11",
        "Governance",
        "Secure Change Governance",
        "CAB, approvals, change audit trail, segregation",
        "Change integrity",
        "ITSM",
        "Symphony Summit / OpenText ITOM",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "✅"
      ],
      [
        "12",
        "Governance",
        "Asset Criticality & Crown Jewels",
        "Crown jewel classification, criticality tiers, ownership",
        "Asset risk",
        "Asset Mgmt",
        "OpenText ITOM (CMDB)",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "✅",
        "✅"
      ],
      [
        "13",
        "Governance",
        "Incident Response Governance",
        "IR policy, RACI, escalation, comms plans",
        "IR readiness",
        "IR Program",
        "SOAR + Whitehats",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "14",
        "Governance",
        "Tabletop / Simulation Drills",
        "CXO ransomware drills, comms rehearsals, decision logs",
        "Crisis readiness",
        "IR Readiness",
        "Whitehats + SOC",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "15",
        "Governance",
        "Secure SDLC Governance",
        "SSDLC policy, gates, exceptions, risk acceptance",
        "App supply chain",
        "SSDLC",
        "OpenText Fortify, Digital.ai",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "✅",
        "✅"
      ],
      [
        "16",
        "Governance",
        "Records Retention Policy",
        "Retention schedules, legal holds, mapping to DPDP",
        "Data lifecycle",
        "Data Lifecycle",
        "Whitehats",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "17",
        "Governance",
        "Secure Disposal & Proof",
        "Deletion workflows + disposal evidence, audit trail",
        "Data lifecycle",
        "Data Lifecycle",
        "Whitehats + OpenText",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "18",
        "Governance",
        "Fraud–Cyber Fusion",
        "Processes aligning fraud monitoring & cyber detections",
        "Fraud signals",
        "Process",
        "SOC + UEBA",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "⬜"
      ],
      [
        "19",
        "Identity",
        "Identity Governance (IGA)",
        "Joiner/Mover/Leaver, access reviews, SoD checks",
        "Identities",
        "IGA",
        "RSA",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "✅"
      ],
      [
        "20",
        "Identity",
        "SSO / Federation",
        "SSO for workforce and partners",
        "Authentication",
        "SSO",
        "RSA",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "✅"
      ],
      [
        "21",
        "Identity",
        "Adaptive MFA",
        "Risk-based MFA for workforce/partners",
        "Authentication",
        "MFA",
        "RSA + Yubico",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "✅"
      ],
      [
        "22",
        "Identity",
        "Passwordless (FIDO2)",
        "Phishing-resistant authentication",
        "Authentication",
        "Strong Auth",
        "Yubico",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "✅"
      ],
      [
        "23",
        "Identity",
        "CIAM",
        "Customer IAM, step-up auth, consent-aware access",
        "Customer identity",
        "CIAM",
        "RSA + Yubico",
        "⬜",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "24",
        "Identity",
        "Consent & Preference Mgmt",
        "Capture/track consent; purpose limitation",
        "Personal data",
        "Consent Mgmt",
        "Whitehats (governance)",
        "⬜",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "25",
        "Identity",
        "Privileged Access Management",
        "Vaulting, approvals, JIT/JEA",
        "Privileged accounts",
        "PAM",
        "CyberArk",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "✅",
        "✅"
      ],
      [
        "26",
        "Identity",
        "Privileged Session Management",
        "Session recording, proxy, keystroke",
        "Admin actions",
        "PSM",
        "CyberArk",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "✅",
        "✅"
      ],
      [
        "27",
        "Identity",
        "Secrets Management",
        "App/API secrets vault & rotation",
        "Secrets",
        "Secrets Vault",
        "CyberArk",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "✅"
      ],
      [
        "28",
        "Identity",
        "Endpoint Privilege Management",
        "Least privilege on endpoints",
        "Endpoints",
        "EPM",
        "CyberArk (EPM)",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "29",
        "Identity",
        "ITDR",
        "Detect AD attacks (DCsync, Kerberoast, etc.)",
        "Identity layer",
        "ITDR",
        "Tenable.AD",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "30",
        "Identity",
        "NAC",
        "Device identity & network admission control",
        "Network access",
        "NAC",
        "Arista",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "✅",
        "✅"
      ],
      [
        "31",
        "Identity",
        "ZTNA",
        "App-level zero trust access",
        "App access",
        "ZTNA",
        "Netskope",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "32",
        "Identity",
        "SASE",
        "Secure access edge for users/branches",
        "Edge access",
        "SASE",
        "Netskope",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "33",
        "Identity",
        "CASB",
        "SaaS visibility & policy control",
        "SaaS data",
        "CASB",
        "Netskope",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "34",
        "Identity",
        "SSPM",
        "SaaS posture management",
        "SaaS configs",
        "SSPM",
        "Netskope",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "35",
        "Identity",
        "Remote Browser Isolation",
        "Isolate browsing to reduce web-borne threats",
        "Browser threats",
        "RBI",
        "Netskope RBI",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "36",
        "Identity",
        "Secure Vendor Access",
        "Vendor access controls + monitoring",
        "Third-party access",
        "ZTNA/PAM",
        "Netskope + CyberArk",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "37",
        "Identity",
        "Step-up for High-Risk Transactions",
        "Dynamic authentication for risky actions",
        "Fraud prevention",
        "Risk-based Auth",
        "RSA",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "38",
        "Identity",
        "Authentication Logging to SIEM",
        "Auth logs centralized for audit/detections",
        "Auditability",
        "Logging",
        "Splunk / Chronicle / ArcSight",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "✅",
        "✅"
      ],
      [
        "39",
        "Endpoint",
        "Endpoint Protection (EPP)",
        "Signature + exploit prevention baseline",
        "Endpoints",
        "EPP",
        "SentinelOne",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "✅",
        "✅"
      ],
      [
        "40",
        "Endpoint",
        "Endpoint Detection & Response (EDR)",
        "Behavioral detection & response",
        "Endpoints",
        "EDR",
        "SentinelOne",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "✅",
        "✅"
      ],
      [
        "41",
        "Endpoint",
        "Threat Containment & Rollback",
        "Isolation, remediation, rollback where supported",
        "Endpoints",
        "EDR Response",
        "SentinelOne",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "42",
        "Endpoint",
        "Endpoint Vulnerability Visibility",
        "Endpoint CVE visibility and prioritization",
        "Endpoints",
        "VA",
        "Tenable",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "✅",
        "✅"
      ],
      [
        "43",
        "Endpoint",
        "Endpoint Patch Compliance",
        "Endpoint patch SLAs and exceptions",
        "Endpoints",
        "Patch Mgmt",
        "OpenText ITOM",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "✅",
        "✅"
      ],
      [
        "44",
        "Endpoint",
        "Endpoint Hardening Baselines",
        "CIS baselines, secure configs, drift control",
        "Endpoints",
        "Hardening",
        "OpenText ITOM",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "✅",
        "✅"
      ],
      [
        "45",
        "Endpoint",
        "Endpoint Privilege Management",
        "Least privilege and privilege elevation workflows",
        "Endpoints",
        "EPM",
        "CyberArk (EPM)",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "46",
        "Endpoint",
        "Device Control",
        "USB/peripheral policy enforcement",
        "Data exfiltration",
        "Device Control",
        "Forcepoint",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "47",
        "Endpoint",
        "Endpoint DLP",
        "Monitor/control endpoint data use/storage/sharing",
        "Personal/sensitive data",
        "Endpoint DLP",
        "Forcepoint",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "48",
        "Email Security",
        "Email Security",
        "Inbound/outbound email malware/phishing controls",
        "Email",
        "Email Security",
        "Forcepoint",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "49",
        "Email Security",
        "BEC / Impersonation Defense",
        "Spoofing, executive fraud defense, lookalike domains",
        "Email fraud",
        "Anti-BEC",
        "Forcepoint + CloudSEK (brand)",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "50",
        "Endpoint",
        "User Awareness & Training",
        "Role-based training + simulations",
        "People",
        "Awareness",
        "Progist",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "51",
        "Endpoint",
        "Endpoint Telemetry to SIEM",
        "EDR/OS logs to SIEM for detections",
        "Detection",
        "Logging",
        "SentinelOne + Splunk/Chronicle",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "✅",
        "✅"
      ],
      [
        "52",
        "Endpoint",
        "Endpoint Forensics Collection",
        "Rapid triage and evidence collection",
        "Evidence",
        "DFIR",
        "OpenText EnCase",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "53",
        "Network",
        "Next-Gen Firewall",
        "Perimeter security, IPS, app control",
        "Network edge",
        "NGFW",
        "Check Point",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "✅",
        "✅"
      ],
      [
        "54",
        "Network",
        "IPS / Threat Prevention",
        "Inline threat prevention and IPS",
        "Network",
        "IPS",
        "Check Point",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "✅",
        "✅"
      ],
      [
        "55",
        "Network",
        "Network Segmentation / Policy",
        "Crown-jewel isolation, micro-segmentation policy",
        "Lateral movement",
        "Segmentation",
        "AlgoSec",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "✅",
        "✅"
      ],
      [
        "56",
        "Network",
        "Network Change Control",
        "Firewall rule change risk analysis and approvals",
        "Policy integrity",
        "Policy Mgmt",
        "AlgoSec",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "✅",
        "✅"
      ],
      [
        "57",
        "Network",
        "Secure Web Gateway",
        "Web filtering + malware prevention",
        "Internet access",
        "SWG",
        "Netskope",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "58",
        "Network",
        "DDoS Protection",
        "Availability protection at edge",
        "Availability",
        "DDoS",
        "Thales (Imperva)",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "✅",
        "✅"
      ],
      [
        "59",
        "Network",
        "NDR",
        "Network detection and response",
        "Network threats",
        "NDR",
        "Netscout",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "60",
        "Network",
        "NBAD",
        "Behavioral analytics on traffic",
        "Network anomalies",
        "NBAD",
        "Netscout",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "61",
        "Network",
        "PCAP / Taps",
        "Full-fidelity packet capture",
        "Network evidence",
        "PCAP/TAP",
        "Keysight / Netscout",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "62",
        "Network",
        "Network Packet Broker",
        "Traffic aggregation & distribution",
        "Visibility fabric",
        "NPB",
        "Keysight / Netscout",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "63",
        "Network",
        "NAC",
        "Device admission control",
        "Network access",
        "NAC",
        "Arista",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "✅",
        "✅"
      ],
      [
        "64",
        "Network",
        "Data Diode (Selective)",
        "One-way telemetry export for crown jewels (where justified)",
        "Command isolation",
        "Data Diode",
        "Terrafence",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "65",
        "Application Security",
        "SAST",
        "Static code security testing",
        "Code",
        "SAST",
        "OpenText Fortify",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "✅",
        "✅"
      ],
      [
        "66",
        "Application Security",
        "DAST",
        "Dynamic testing of web applications",
        "Web apps",
        "DAST",
        "OpenText Fortify (WebInspect)",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "✅",
        "✅"
      ],
      [
        "67",
        "Application Security",
        "MAST",
        "Mobile application security testing",
        "Mobile apps",
        "MAST",
        "OpenText Fortify",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "68",
        "Application Security",
        "SCA",
        "Open-source dependency risk management",
        "Supply chain",
        "SCA",
        "OpenText Fortify",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "✅",
        "✅"
      ],
      [
        "69",
        "Application Security",
        "SBOM",
        "Bill of materials generation/management",
        "Supply chain",
        "SBOM",
        "OpenText Fortify",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "✅",
        "✅"
      ],
      [
        "70",
        "Application Security",
        "CI/CD Security Gates",
        "Policy gates in pipelines; fail builds on risk",
        "Pipelines",
        "DevSecOps",
        "OpenText Fortify + Digital.ai",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "✅",
        "✅"
      ],
      [
        "71",
        "Application Security",
        "Secrets Detection in Code",
        "Detect and prevent secrets in repos/pipelines",
        "Secrets",
        "Secrets Scanning",
        "CyberArk",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "✅",
        "✅"
      ],
      [
        "72",
        "Application Security",
        "WAF",
        "Protect web portals and APIs",
        "Web apps",
        "WAF",
        "Thales (Imperva)",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "✅"
      ],
      [
        "73",
        "Application Security",
        "API Runtime Security",
        "API abuse protection (REST/GraphQL)",
        "APIs",
        "API Security",
        "Imperva + Levo",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "✅"
      ],
      [
        "74",
        "Application Security",
        "Bot Management",
        "Automation abuse, credential stuffing mitigation",
        "Web/API abuse",
        "Bot Protection",
        "Thales (Imperva)",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "75",
        "Application Security",
        "Vulnerability Disclosure Program",
        "VDP intake, triage, remediation workflows",
        "Exposure",
        "VDP",
        "OpenText Fortify (process)",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "76",
        "Cloud Security",
        "CSPM",
        "Cloud posture/config drift (optional Wiz if used)",
        "Cloud config",
        "CSPM",
        "Native CSP tools (Wiz optional)",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "77",
        "Cloud Security",
        "CWPP",
        "Protect cloud workloads",
        "Workloads",
        "CWPP",
        "SentinelOne",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "78",
        "Cloud Security",
        "CIEM",
        "Cloud entitlements and identity risk",
        "Cloud IAM",
        "CIEM",
        "Native CSP tools",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "79",
        "Cloud Security",
        "CASB",
        "SaaS visibility & policy",
        "SaaS data",
        "CASB",
        "Netskope",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "80",
        "Cloud Security",
        "SSPM",
        "SaaS posture checks",
        "SaaS configs",
        "SSPM",
        "Netskope",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "81",
        "Cloud Security",
        "Cloud DLP",
        "Prevent data leakage in SaaS/cloud",
        "Personal data",
        "DLP",
        "Forcepoint + Netskope",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "82",
        "Cloud Security",
        "DSPM",
        "Discover/monitor cloud data stores",
        "Cloud data",
        "DSPM",
        "Forcepoint",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "83",
        "Cloud Security",
        "Container Image Scanning",
        "Scan images for CVEs",
        "Containers",
        "Image Scanning",
        "Tenable",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "84",
        "Cloud Security",
        "Kubernetes Runtime Security",
        "Runtime protection for clusters",
        "Containers",
        "Runtime Protection",
        "SentinelOne",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "85",
        "Cloud Security",
        "K8s Secrets Management",
        "Secrets in Kubernetes",
        "Secrets",
        "Secrets Mgmt",
        "CyberArk",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "86",
        "Cloud Security",
        "Cloud KMS / HSM Governance",
        "Key custody and rotation governance",
        "Keys",
        "KMS/HSM",
        "Thales",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "✅"
      ],
      [
        "87",
        "Data Security",
        "Data Discovery & Classification",
        "Identify PII and sensitive data",
        "Data",
        "Classification",
        "Forcepoint",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "88",
        "Data Security",
        "DLP (Network/Cloud/Endpoint)",
        "Prevent data exfiltration across channels",
        "Data",
        "DLP",
        "Forcepoint",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "89",
        "Data Security",
        "Encryption & Key Management",
        "Encrypt data and manage keys",
        "Data/Keys",
        "Encryption/KMS",
        "Thales",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅"
      ],
      [
        "90",
        "Data Security",
        "HSM",
        "Hardware-backed key custody",
        "Keys",
        "HSM",
        "Thales / Utimaco / Entrust",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "✅",
        "✅"
      ],
      [
        "91",
        "Data Security",
        "Tokenization",
        "Protect PAN/PII fields",
        "Card data",
        "Tokenization",
        "Thales",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "✅"
      ],
      [
        "92",
        "Data Security",
        "Digital Rights Management",
        "Control document sharing",
        "Documents",
        "DRM/IRM",
        "Vaultize",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "93",
        "Data Security",
        "Database Activity Monitoring",
        "Monitor DB access & queries",
        "Databases",
        "DAM",
        "Imperva SecureSphere",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "✅",
        "✅"
      ],
      [
        "94",
        "Data Security",
        "DB Vulnerability & Hardening",
        "DB VA + config compliance",
        "Databases",
        "DB Security",
        "Imperva SecureSphere",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "✅",
        "✅"
      ],
      [
        "95",
        "Data Security",
        "Data Retention & Disposal Ops",
        "Retention, deletion, proof (DPDP ops)",
        "Data lifecycle",
        "Data Lifecycle",
        "Whitehats + OpenText",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "96",
        "SOC",
        "SIEM",
        "Central detection, correlation & alerting",
        "Detections",
        "SIEM",
        "Splunk / Google Chronicle / ArcSight",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "✅",
        "✅"
      ],
      [
        "97",
        "SOC",
        "UEBA",
        "Insider threat & anomaly detection",
        "Users/entities",
        "UEBA",
        "Gurucul / Innspark",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "98",
        "SOC",
        "SOAR",
        "Automation & orchestration",
        "Response",
        "SOAR",
        "Chronicle SOAR / Splunk SOAR / OpenText SOAR / Innspark",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "99",
        "SOC",
        "Threat Intelligence Platform",
        "Intel ingestion and enrichment",
        "Context",
        "TIP",
        "Innspark + feeds",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "100",
        "SOC",
        "External Attack Surface Mgmt",
        "Discover and reduce internet exposure",
        "External exposure",
        "EASM",
        "CloudSEK",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "101",
        "SOC",
        "Dark Web Monitoring",
        "Credential/leak monitoring",
        "External exposure",
        "Digital Risk",
        "CloudSEK",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "102",
        "SOC",
        "BAS",
        "Breach attack simulation and validation",
        "Assurance",
        "BAS",
        "Keysight / Fourcore",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "103",
        "SOC",
        "Deception",
        "Decoys/honeypots",
        "Lateral movement",
        "Deception",
        "Threacle",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "104",
        "SOC",
        "Forensics Tooling",
        "Evidence acquisition and analysis",
        "Evidence",
        "DFIR",
        "OpenText EnCase + KapurGaurai",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "105",
        "AI Security",
        "Prompt Injection Protection",
        "Block prompt attacks and jailbreaks",
        "LLM layer",
        "AI Security",
        "Lakera",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "106",
        "AI Security",
        "Prompt/Response Security",
        "Guardrails for prompts & outputs",
        "LLM layer",
        "AI Security",
        "Prompt Security (SentinelOne)",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "✅"
      ],
      [
        "107",
        "AI Security",
        "AI Data Leakage Control",
        "Prevent PII leakage via GenAI",
        "Personal data",
        "AI DLP",
        "Forcepoint + Prompt Security",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜",
        "✅"
      ]
    ],
    "frameworks": [
      "CERT-In",
      "RBI",
      "SEBI CSCRF",
      "IRDAI",
      "DPDP",
      "NCIIPC",
      "PCI DSS 4.0",
      "ISO 27001:2022"
    ],
    "compliance": [
      {
        "name": "CERT-In",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "RBI",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "SEBI CSCRF",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "IRDAI",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "DPDP",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "NCIIPC",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "PCI DSS 4.0",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "ISO 27001:2022",
        "desc": "Mapped in verified iValue CoE control matrix"
      }
    ],
    "controls": [
      {
        "id": "1",
        "name": "Security Governance & Policy",
        "desc": "Enterprise security policy, roles, approvals, accountability"
      },
      {
        "id": "2",
        "name": "Control Framework Mapping",
        "desc": "Map controls to CERT-In/RBI/SEBI/IRDAI/DPDP/PCI/ISO"
      },
      {
        "id": "3",
        "name": "Risk Assessment (Enterprise)",
        "desc": "Periodic cyber risk assessments; inherent/residual risk"
      },
      {
        "id": "4",
        "name": "Cyber Risk Quantification",
        "desc": "Loss scenarios, financial impact modeling, cyber VaR"
      },
      {
        "id": "5",
        "name": "Compliance Evidence Management",
        "desc": "Evidence collection, control attestation, audits"
      },
      {
        "id": "6",
        "name": "Regulatory Reporting Process",
        "desc": "CERT-In incident reporting workflow & SLA tracking"
      },
      {
        "id": "7",
        "name": "Third-Party Risk Management",
        "desc": "Vendor/fintech/TPA risk onboarding, due diligence, reviews"
      },
      {
        "id": "8",
        "name": "Security Awareness Program",
        "desc": "Org-wide training, phishing drills, role-based training"
      },
      {
        "id": "9",
        "name": "Privacy Governance (DPDP)",
        "desc": "DPO roles, privacy impact, purpose limitation governance"
      },
      {
        "id": "10",
        "name": "BCP/DR Governance",
        "desc": "BCP policy, DR tests, RTO/RPO governance"
      },
      {
        "id": "11",
        "name": "Secure Change Governance",
        "desc": "CAB, approvals, change audit trail, segregation"
      },
      {
        "id": "12",
        "name": "Asset Criticality & Crown Jewels",
        "desc": "Crown jewel classification, criticality tiers, ownership"
      },
      {
        "id": "13",
        "name": "Incident Response Governance",
        "desc": "IR policy, RACI, escalation, comms plans"
      },
      {
        "id": "14",
        "name": "Tabletop / Simulation Drills",
        "desc": "CXO ransomware drills, comms rehearsals, decision logs"
      },
      {
        "id": "15",
        "name": "Secure SDLC Governance",
        "desc": "SSDLC policy, gates, exceptions, risk acceptance"
      },
      {
        "id": "16",
        "name": "Records Retention Policy",
        "desc": "Retention schedules, legal holds, mapping to DPDP"
      },
      {
        "id": "17",
        "name": "Secure Disposal & Proof",
        "desc": "Deletion workflows + disposal evidence, audit trail"
      },
      {
        "id": "18",
        "name": "Fraud–Cyber Fusion",
        "desc": "Processes aligning fraud monitoring & cyber detections"
      },
      {
        "id": "19",
        "name": "Identity Governance (IGA)",
        "desc": "Joiner/Mover/Leaver, access reviews, SoD checks"
      },
      {
        "id": "20",
        "name": "SSO / Federation",
        "desc": "SSO for workforce and partners"
      },
      {
        "id": "21",
        "name": "Adaptive MFA",
        "desc": "Risk-based MFA for workforce/partners"
      },
      {
        "id": "22",
        "name": "Passwordless (FIDO2)",
        "desc": "Phishing-resistant authentication"
      },
      {
        "id": "23",
        "name": "CIAM",
        "desc": "Customer IAM, step-up auth, consent-aware access"
      },
      {
        "id": "24",
        "name": "Consent & Preference Mgmt",
        "desc": "Capture/track consent; purpose limitation"
      },
      {
        "id": "25",
        "name": "Privileged Access Management",
        "desc": "Vaulting, approvals, JIT/JEA"
      },
      {
        "id": "26",
        "name": "Privileged Session Management",
        "desc": "Session recording, proxy, keystroke"
      },
      {
        "id": "27",
        "name": "Secrets Management",
        "desc": "App/API secrets vault & rotation"
      },
      {
        "id": "28",
        "name": "Endpoint Privilege Management",
        "desc": "Least privilege on endpoints"
      },
      {
        "id": "29",
        "name": "ITDR",
        "desc": "Detect AD attacks (DCsync, Kerberoast, etc.)"
      },
      {
        "id": "30",
        "name": "NAC",
        "desc": "Device identity & network admission control"
      },
      {
        "id": "31",
        "name": "ZTNA",
        "desc": "App-level zero trust access"
      },
      {
        "id": "32",
        "name": "SASE",
        "desc": "Secure access edge for users/branches"
      },
      {
        "id": "33",
        "name": "CASB",
        "desc": "SaaS visibility & policy control"
      },
      {
        "id": "34",
        "name": "SSPM",
        "desc": "SaaS posture management"
      },
      {
        "id": "35",
        "name": "Remote Browser Isolation",
        "desc": "Isolate browsing to reduce web-borne threats"
      },
      {
        "id": "36",
        "name": "Secure Vendor Access",
        "desc": "Vendor access controls + monitoring"
      },
      {
        "id": "37",
        "name": "Step-up for High-Risk Transactions",
        "desc": "Dynamic authentication for risky actions"
      },
      {
        "id": "38",
        "name": "Authentication Logging to SIEM",
        "desc": "Auth logs centralized for audit/detections"
      },
      {
        "id": "39",
        "name": "Endpoint Protection (EPP)",
        "desc": "Signature + exploit prevention baseline"
      },
      {
        "id": "40",
        "name": "Endpoint Detection & Response (EDR)",
        "desc": "Behavioral detection & response"
      },
      {
        "id": "41",
        "name": "Threat Containment & Rollback",
        "desc": "Isolation, remediation, rollback where supported"
      },
      {
        "id": "42",
        "name": "Endpoint Vulnerability Visibility",
        "desc": "Endpoint CVE visibility and prioritization"
      },
      {
        "id": "43",
        "name": "Endpoint Patch Compliance",
        "desc": "Endpoint patch SLAs and exceptions"
      },
      {
        "id": "44",
        "name": "Endpoint Hardening Baselines",
        "desc": "CIS baselines, secure configs, drift control"
      },
      {
        "id": "45",
        "name": "Endpoint Privilege Management",
        "desc": "Least privilege and privilege elevation workflows"
      },
      {
        "id": "46",
        "name": "Device Control",
        "desc": "USB/peripheral policy enforcement"
      },
      {
        "id": "47",
        "name": "Endpoint DLP",
        "desc": "Monitor/control endpoint data use/storage/sharing"
      },
      {
        "id": "48",
        "name": "Email Security",
        "desc": "Inbound/outbound email malware/phishing controls"
      },
      {
        "id": "49",
        "name": "BEC / Impersonation Defense",
        "desc": "Spoofing, executive fraud defense, lookalike domains"
      },
      {
        "id": "50",
        "name": "User Awareness & Training",
        "desc": "Role-based training + simulations"
      },
      {
        "id": "51",
        "name": "Endpoint Telemetry to SIEM",
        "desc": "EDR/OS logs to SIEM for detections"
      },
      {
        "id": "52",
        "name": "Endpoint Forensics Collection",
        "desc": "Rapid triage and evidence collection"
      },
      {
        "id": "53",
        "name": "Next-Gen Firewall",
        "desc": "Perimeter security, IPS, app control"
      },
      {
        "id": "54",
        "name": "IPS / Threat Prevention",
        "desc": "Inline threat prevention and IPS"
      },
      {
        "id": "55",
        "name": "Network Segmentation / Policy",
        "desc": "Crown-jewel isolation, micro-segmentation policy"
      },
      {
        "id": "56",
        "name": "Network Change Control",
        "desc": "Firewall rule change risk analysis and approvals"
      },
      {
        "id": "57",
        "name": "Secure Web Gateway",
        "desc": "Web filtering + malware prevention"
      },
      {
        "id": "58",
        "name": "DDoS Protection",
        "desc": "Availability protection at edge"
      },
      {
        "id": "59",
        "name": "NDR",
        "desc": "Network detection and response"
      },
      {
        "id": "60",
        "name": "NBAD",
        "desc": "Behavioral analytics on traffic"
      },
      {
        "id": "61",
        "name": "PCAP / Taps",
        "desc": "Full-fidelity packet capture"
      },
      {
        "id": "62",
        "name": "Network Packet Broker",
        "desc": "Traffic aggregation & distribution"
      },
      {
        "id": "63",
        "name": "NAC",
        "desc": "Device admission control"
      },
      {
        "id": "64",
        "name": "Data Diode (Selective)",
        "desc": "One-way telemetry export for crown jewels (where justified)"
      },
      {
        "id": "65",
        "name": "SAST",
        "desc": "Static code security testing"
      },
      {
        "id": "66",
        "name": "DAST",
        "desc": "Dynamic testing of web applications"
      },
      {
        "id": "67",
        "name": "MAST",
        "desc": "Mobile application security testing"
      },
      {
        "id": "68",
        "name": "SCA",
        "desc": "Open-source dependency risk management"
      },
      {
        "id": "69",
        "name": "SBOM",
        "desc": "Bill of materials generation/management"
      },
      {
        "id": "70",
        "name": "CI/CD Security Gates",
        "desc": "Policy gates in pipelines; fail builds on risk"
      },
      {
        "id": "71",
        "name": "Secrets Detection in Code",
        "desc": "Detect and prevent secrets in repos/pipelines"
      },
      {
        "id": "72",
        "name": "WAF",
        "desc": "Protect web portals and APIs"
      },
      {
        "id": "73",
        "name": "API Runtime Security",
        "desc": "API abuse protection (REST/GraphQL)"
      },
      {
        "id": "74",
        "name": "Bot Management",
        "desc": "Automation abuse, credential stuffing mitigation"
      },
      {
        "id": "75",
        "name": "Vulnerability Disclosure Program",
        "desc": "VDP intake, triage, remediation workflows"
      },
      {
        "id": "76",
        "name": "CSPM",
        "desc": "Cloud posture/config drift (optional Wiz if used)"
      },
      {
        "id": "77",
        "name": "CWPP",
        "desc": "Protect cloud workloads"
      },
      {
        "id": "78",
        "name": "CIEM",
        "desc": "Cloud entitlements and identity risk"
      },
      {
        "id": "79",
        "name": "CASB",
        "desc": "SaaS visibility & policy"
      },
      {
        "id": "80",
        "name": "SSPM",
        "desc": "SaaS posture checks"
      },
      {
        "id": "81",
        "name": "Cloud DLP",
        "desc": "Prevent data leakage in SaaS/cloud"
      },
      {
        "id": "82",
        "name": "DSPM",
        "desc": "Discover/monitor cloud data stores"
      },
      {
        "id": "83",
        "name": "Container Image Scanning",
        "desc": "Scan images for CVEs"
      },
      {
        "id": "84",
        "name": "Kubernetes Runtime Security",
        "desc": "Runtime protection for clusters"
      },
      {
        "id": "85",
        "name": "K8s Secrets Management",
        "desc": "Secrets in Kubernetes"
      },
      {
        "id": "86",
        "name": "Cloud KMS / HSM Governance",
        "desc": "Key custody and rotation governance"
      },
      {
        "id": "87",
        "name": "Data Discovery & Classification",
        "desc": "Identify PII and sensitive data"
      },
      {
        "id": "88",
        "name": "DLP (Network/Cloud/Endpoint)",
        "desc": "Prevent data exfiltration across channels"
      },
      {
        "id": "89",
        "name": "Encryption & Key Management",
        "desc": "Encrypt data and manage keys"
      },
      {
        "id": "90",
        "name": "HSM",
        "desc": "Hardware-backed key custody"
      },
      {
        "id": "91",
        "name": "Tokenization",
        "desc": "Protect PAN/PII fields"
      },
      {
        "id": "92",
        "name": "Digital Rights Management",
        "desc": "Control document sharing"
      },
      {
        "id": "93",
        "name": "Database Activity Monitoring",
        "desc": "Monitor DB access & queries"
      },
      {
        "id": "94",
        "name": "DB Vulnerability & Hardening",
        "desc": "DB VA + config compliance"
      },
      {
        "id": "95",
        "name": "Data Retention & Disposal Ops",
        "desc": "Retention, deletion, proof (DPDP ops)"
      },
      {
        "id": "96",
        "name": "SIEM",
        "desc": "Central detection, correlation & alerting"
      },
      {
        "id": "97",
        "name": "UEBA",
        "desc": "Insider threat & anomaly detection"
      },
      {
        "id": "98",
        "name": "SOAR",
        "desc": "Automation & orchestration"
      },
      {
        "id": "99",
        "name": "Threat Intelligence Platform",
        "desc": "Intel ingestion and enrichment"
      },
      {
        "id": "100",
        "name": "External Attack Surface Mgmt",
        "desc": "Discover and reduce internet exposure"
      },
      {
        "id": "101",
        "name": "Dark Web Monitoring",
        "desc": "Credential/leak monitoring"
      },
      {
        "id": "102",
        "name": "BAS",
        "desc": "Breach attack simulation and validation"
      },
      {
        "id": "103",
        "name": "Deception",
        "desc": "Decoys/honeypots"
      },
      {
        "id": "104",
        "name": "Forensics Tooling",
        "desc": "Evidence acquisition and analysis"
      },
      {
        "id": "105",
        "name": "Prompt Injection Protection",
        "desc": "Block prompt attacks and jailbreaks"
      },
      {
        "id": "106",
        "name": "Prompt/Response Security",
        "desc": "Guardrails for prompts & outputs"
      },
      {
        "id": "107",
        "name": "AI Data Leakage Control",
        "desc": "Prevent PII leakage via GenAI"
      }
    ],
    "oemEntriesCount": 59,
    "relatedCalculators": [
      {
        "label": "IDAM ROI & NHI Calculator",
        "href": "/calculator/idam",
        "relatesTo": "RSA, OpenText NetIQ, CyberArk, Entrust — RBI & SEBI CSCRF identity governance & NHI compliance"
      },
      {
        "label": "PAM ROI & Machine Secrets Calculator",
        "href": "/calculator/pam",
        "relatesTo": "CyberArk PAM & Entrust HSM — privileged access protection for Core Banking & SWIFT"
      },
      {
        "label": "DPDP Act & DSPM Calculator",
        "href": "/calculator/dpdp",
        "relatesTo": "Forcepoint DLP/DSPM, Netskope DLP, Thales — DPDP 2023 statutory fine avoidance"
      }
    ],
    "relatedMultipliers": [
      {
        "label": "BFSI Revenue Multiplier",
        "href": "/multiplier/bfsimultiplier",
        "relatesTo": "Banking, NBFC & financial services multi-OEM compliance architectures"
      },
      {
        "label": "Data Security Revenue Multiplier",
        "href": "/multiplier/datasecuritymultiplier",
        "relatesTo": "DLP, DSPM, tokenization & HSM encryption for regulated financial data"
      }
    ]
  },
  "Manufacturingcontrols": {
    "slug": "Manufacturingcontrols",
    "shortTitle": "Manufacturing",
    "title": "Manufacturing Upsell Stack with Controls",
    "category": "Vertical Industry Stack",
    "overview": "Comprehensive Manufacturing Security Controls Aligned with Industry Standards",
    "note": "",
    "columns": [
      "#",
      "Manufacturing Security Control Area",
      "Control Description",
      "CERT-In",
      "DPDP",
      "NCIIPC",
      "ISA/IEC 62443",
      "NIST 800-82",
      "Technology",
      "Typical Tools / Capabilities"
    ],
    "rows": [
      [
        "1",
        "OT Asset Discovery",
        "Identify PLCs, HMIs, SCADA, sensors",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "OT Discovery",
        "Passive asset discovery"
      ],
      [
        "2",
        "IT–OT Asset Inventory",
        "Unified IT + OT visibility",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "CMDB / Inventory",
        "IT + OT CMDB"
      ],
      [
        "3",
        "OT Network Segmentation",
        "Zone & conduit enforcement",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "Network Segmentation",
        "VLANs, firewalls"
      ],
      [
        "4",
        "Purdue Model Alignment",
        "L0–L5 architecture enforcement",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "Architecture Framework",
        "Purdue model"
      ],
      [
        "5",
        "Industrial Firewalling",
        "Protocol-aware firewalls",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "OT Firewall",
        "DPI for OT protocols"
      ],
      [
        "6",
        "Data Diode (Unidirectional Gateway)",
        "One-way OT → IT data transfer; blocks inbound commands",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "Data Diode",
        "Terrafence (unidirectional gateway)"
      ],
      [
        "7",
        "Secure Remote Access",
        "Vendor & engineer access control",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "OT ZTNA",
        "MFA + session control"
      ],
      [
        "8",
        "Identity & Access Control (OT)",
        "Role-based access to systems",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "IAM / PAM",
        "RBAC, least privilege"
      ],
      [
        "9",
        "Privileged Access Mgmt",
        "Control admin & engineer access",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "PAM",
        "Session recording"
      ],
      [
        "10",
        "Change Management (OT)",
        "Detect unauthorized changes",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "Change Detection",
        "Baseline monitoring"
      ],
      [
        "11",
        "OT Network Monitoring",
        "Monitor east-west OT traffic",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "OT NDR",
        "Passive monitoring"
      ],
      [
        "12",
        "Anomaly Detection",
        "Detect unsafe process behavior",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "Behaviour Analytics",
        "Process anomaly"
      ],
      [
        "13",
        "Safety System Protection",
        "Protect SIS & safety logic",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "Safety Monitoring",
        "SIS integrity"
      ],
      [
        "14",
        "Malware Detection (OT-Safe)",
        "Detect malware without disruption",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "✅",
        "OT Malware Detection",
        "Passive inspection"
      ],
      [
        "15",
        "Vulnerability Visibility (OT)",
        "Known CVEs (no active scans)",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "OT VA",
        "CVE mapping"
      ],
      [
        "16",
        "Patch Risk Assessment",
        "Patch impact analysis",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "Patch Governance",
        "Risk-based patching"
      ],
      [
        "17",
        "Incident Detection (OT)",
        "OT-specific incident detection",
        "✅",
        "⬜",
        "✅",
        "✅",
        "✅",
        "OT SOC",
        "OT-aware detections"
      ],
      [
        "18",
        "Incident Response Playbooks",
        "Safety-first IR procedures",
        "✅",
        "⬜",
        "✅",
        "✅",
        "✅",
        "OT IR",
        "Playbooks"
      ],
      [
        "19",
        "Forensics Readiness",
        "Evidence without downtime",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜",
        "OT Forensics",
        "Log & memory capture"
      ],
      [
        "20",
        "Ransomware Resilience",
        "Prevent production shutdown",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "✅",
        "Resilience Controls",
        "Segmentation + backups"
      ],
      [
        "21",
        "Backup & Recovery (OT)",
        "Rapid system restoration",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "✅",
        "OT Backup",
        "Image-based recovery"
      ],
      [
        "22",
        "Data Protection (Manufacturing Data)",
        "Protect recipes & IP",
        "⬜",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "Data Protection",
        "Encryption / DLP"
      ],
      [
        "23",
        "Supplier & Vendor Risk",
        "Secure OEM & integrators",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "Third-Party Risk",
        "Vendor access control"
      ],
      [
        "24",
        "OT Threat Intelligence",
        "ICS-specific threat context",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "✅",
        "OT TI",
        "ICS-CERT feeds"
      ],
      [
        "25",
        "SOC Integration",
        "IT–OT unified visibility",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜",
        "SIEM / SOAR",
        "SOC integration"
      ],
      [
        "26",
        "Compliance Evidence Mgmt",
        "Audit artefacts",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "Compliance Mgmt",
        "Reports & logs"
      ],
      [
        "27",
        "Regulatory Reporting",
        "CERT-In / CI reporting",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "Regulatory Process",
        "Incident reporting"
      ],
      [
        "28",
        "OT Security Governance",
        "Policies & accountability",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "OT GRC",
        "ISA/IEC alignment"
      ]
    ],
    "frameworks": [
      "CERT-In",
      "DPDP",
      "NCIIPC",
      "ISA/IEC 62443",
      "NIST 800-82"
    ],
    "compliance": [
      {
        "name": "CERT-In",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "DPDP",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "NCIIPC",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "ISA/IEC 62443",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "NIST 800-82",
        "desc": "Mapped in verified iValue CoE control matrix"
      }
    ],
    "controls": [
      {
        "id": "1",
        "name": "OT Asset Discovery",
        "desc": "Identify PLCs, HMIs, SCADA, sensors"
      },
      {
        "id": "2",
        "name": "IT–OT Asset Inventory",
        "desc": "Unified IT + OT visibility"
      },
      {
        "id": "3",
        "name": "OT Network Segmentation",
        "desc": "Zone & conduit enforcement"
      },
      {
        "id": "4",
        "name": "Purdue Model Alignment",
        "desc": "L0–L5 architecture enforcement"
      },
      {
        "id": "5",
        "name": "Industrial Firewalling",
        "desc": "Protocol-aware firewalls"
      },
      {
        "id": "6",
        "name": "Data Diode (Unidirectional Gateway)",
        "desc": "One-way OT → IT data transfer; blocks inbound commands"
      },
      {
        "id": "7",
        "name": "Secure Remote Access",
        "desc": "Vendor & engineer access control"
      },
      {
        "id": "8",
        "name": "Identity & Access Control (OT)",
        "desc": "Role-based access to systems"
      },
      {
        "id": "9",
        "name": "Privileged Access Mgmt",
        "desc": "Control admin & engineer access"
      },
      {
        "id": "10",
        "name": "Change Management (OT)",
        "desc": "Detect unauthorized changes"
      },
      {
        "id": "11",
        "name": "OT Network Monitoring",
        "desc": "Monitor east-west OT traffic"
      },
      {
        "id": "12",
        "name": "Anomaly Detection",
        "desc": "Detect unsafe process behavior"
      },
      {
        "id": "13",
        "name": "Safety System Protection",
        "desc": "Protect SIS & safety logic"
      },
      {
        "id": "14",
        "name": "Malware Detection (OT-Safe)",
        "desc": "Detect malware without disruption"
      },
      {
        "id": "15",
        "name": "Vulnerability Visibility (OT)",
        "desc": "Known CVEs (no active scans)"
      },
      {
        "id": "16",
        "name": "Patch Risk Assessment",
        "desc": "Patch impact analysis"
      },
      {
        "id": "17",
        "name": "Incident Detection (OT)",
        "desc": "OT-specific incident detection"
      },
      {
        "id": "18",
        "name": "Incident Response Playbooks",
        "desc": "Safety-first IR procedures"
      },
      {
        "id": "19",
        "name": "Forensics Readiness",
        "desc": "Evidence without downtime"
      },
      {
        "id": "20",
        "name": "Ransomware Resilience",
        "desc": "Prevent production shutdown"
      },
      {
        "id": "21",
        "name": "Backup & Recovery (OT)",
        "desc": "Rapid system restoration"
      },
      {
        "id": "22",
        "name": "Data Protection (Manufacturing Data)",
        "desc": "Protect recipes & IP"
      },
      {
        "id": "23",
        "name": "Supplier & Vendor Risk",
        "desc": "Secure OEM & integrators"
      },
      {
        "id": "24",
        "name": "OT Threat Intelligence",
        "desc": "ICS-specific threat context"
      },
      {
        "id": "25",
        "name": "SOC Integration",
        "desc": "IT–OT unified visibility"
      },
      {
        "id": "26",
        "name": "Compliance Evidence Mgmt",
        "desc": "Audit artefacts"
      },
      {
        "id": "27",
        "name": "Regulatory Reporting",
        "desc": "CERT-In / CI reporting"
      },
      {
        "id": "28",
        "name": "OT Security Governance",
        "desc": "Policies & accountability"
      }
    ],
    "oemEntriesCount": 28,
    "relatedCalculators": [
      {
        "label": "Cyber Resilience & Ransomware Calculator",
        "href": "/calculator/resilience",
        "relatesTo": "Tenable OT, Check Point, SentinelOne — OT/ICS continuity & plant-floor downtime avoidance"
      }
    ],
    "relatedMultipliers": [
      {
        "label": "Manufacturing Revenue Multiplier",
        "href": "/multiplier/manufacturingmultiplier",
        "relatesTo": "IT/OT convergence, Purdue model segmentation & ISA/IEC 62443 compliance"
      },
      {
        "label": "Cyber Resilience Revenue Multiplier",
        "href": "/multiplier/cyberresiliencemultiplier",
        "relatesTo": "Ransomware recovery & continuous production uptime"
      }
    ]
  },
  "EnergyPowerControls": {
    "slug": "EnergyPowerControls",
    "shortTitle": "Energy & Power",
    "title": "Energy & Power Upsell Stack with Controls",
    "category": "Vertical Industry Stack",
    "overview": "Energy and Power sector security controls aligned with industry standards and best practices to safeguard critical infrastructure and ensure operational resilience.",
    "note": "",
    "columns": [
      "#",
      "Energy & Power Security Control Area",
      "Control Description",
      "CERT-In",
      "DPDP",
      "NCIIPC",
      "CEA Cyber Regs",
      "ISA/IEC 62443",
      "NIST 800-82",
      "Technology",
      "Typical Tools / Capabilities"
    ],
    "rows": [
      [
        "1",
        "OT Asset Discovery",
        "Identify IEDs, RTUs, PLCs, relays",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "OT Discovery",
        "Passive asset discovery"
      ],
      [
        "2",
        "IT–OT Asset Inventory",
        "Unified IT + OT visibility",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "CMDB / Inventory",
        "IT + OT CMDB"
      ],
      [
        "3",
        "OT Network Segmentation",
        "Substation zone & conduit enforcement",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "Network Segmentation",
        "VLANs, firewalls"
      ],
      [
        "4",
        "Purdue Model Alignment",
        "L0–L5 grid architecture enforcement",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "Architecture Framework",
        "Purdue model"
      ],
      [
        "5",
        "Industrial Firewalling",
        "IEC-61850 / DNP3 aware firewalls",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "OT Firewall",
        "DPI for power protocols"
      ],
      [
        "6",
        "Data Diode (Unidirectional Gateway)",
        "One-way OT → IT data flow; blocks remote commands",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "Data Diode",
        "Terrafence (unidirectional gateway)"
      ],
      [
        "7",
        "Secure Remote Access",
        "Operator / OEM remote access",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "OT ZTNA",
        "MFA + session control"
      ],
      [
        "8",
        "Identity & Access Control (OT)",
        "Role-based access to substations",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "IAM / PAM",
        "RBAC, least privilege"
      ],
      [
        "9",
        "Privileged Access Mgmt",
        "Control grid admin access",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "PAM",
        "Session recording"
      ],
      [
        "10",
        "Configuration & Change Mgmt (OT)",
        "Detect relay / logic changes",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "Change Detection",
        "Baseline monitoring"
      ],
      [
        "11",
        "OT Network Monitoring",
        "Monitor east-west grid traffic",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "OT NDR",
        "Passive monitoring"
      ],
      [
        "12",
        "Process Anomaly Detection",
        "Detect unsafe grid behavior",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "Behaviour Analytics",
        "Grid/process anomaly"
      ],
      [
        "13",
        "Protection System Security",
        "Protect relays & protection logic",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "Safety Monitoring",
        "Relay/SIS integrity"
      ],
      [
        "14",
        "Malware Detection (OT-Safe)",
        "Detect malware without disruption",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "OT Malware Detection",
        "Passive inspection"
      ],
      [
        "15",
        "Vulnerability Visibility (OT)",
        "Known CVEs (no active scans)",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "OT VA",
        "CVE mapping"
      ],
      [
        "16",
        "Patch Risk Assessment",
        "Patch impact on grid stability",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "Patch Governance",
        "Risk-based patching"
      ],
      [
        "17",
        "Incident Detection (OT)",
        "Grid-specific incident detection",
        "✅",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "OT SOC",
        "OT-aware detections"
      ],
      [
        "18",
        "Incident Response Playbooks",
        "Blackout-safe IR procedures",
        "✅",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "OT IR",
        "Safety-first playbooks"
      ],
      [
        "19",
        "Forensics Readiness",
        "Evidence without substation downtime",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "OT Forensics",
        "Log & memory capture"
      ],
      [
        "20",
        "Ransomware Grid Resilience",
        "Prevent cascading outages",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "Resilience Controls",
        "Segmentation + backups"
      ],
      [
        "21",
        "Backup & Recovery (OT)",
        "Rapid substation restoration",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "OT Backup",
        "Image-based recovery"
      ],
      [
        "22",
        "Energy Data Protection",
        "Protect telemetry & SCADA data",
        "⬜",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "Data Protection",
        "Encryption / DLP"
      ],
      [
        "23",
        "Supplier & EPC Risk",
        "Secure OEMs, EPCs, vendors",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "Third-Party Risk",
        "Vendor access control"
      ],
      [
        "24",
        "OT Threat Intelligence",
        "Power-sector threat context",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "✅",
        "OT TI",
        "ICS-CERT / grid TI"
      ],
      [
        "25",
        "SOC Integration",
        "IT–OT unified SOC visibility",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "SIEM / SOAR",
        "SOC integration"
      ],
      [
        "26",
        "Compliance Evidence Mgmt",
        "Audit artefacts & logs",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "Compliance Mgmt",
        "Reports & evidence"
      ],
      [
        "27",
        "Regulatory Reporting",
        "CERT-In / CEA reporting",
        "✅",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜",
        "Regulatory Process",
        "Incident reporting"
      ],
      [
        "28",
        "Grid Security Testing",
        "Validate detection & response",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "BAS",
        "Attack simulation"
      ],
      [
        "29",
        "OT Security Governance",
        "Grid cyber policies & ownership",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "OT GRC",
        "ISA/IEC alignment"
      ]
    ],
    "frameworks": [
      "CERT-In",
      "DPDP",
      "NCIIPC",
      "CEA Cyber Regs",
      "ISA/IEC 62443",
      "NIST 800-82"
    ],
    "compliance": [
      {
        "name": "CERT-In",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "DPDP",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "NCIIPC",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "CEA Cyber Regs",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "ISA/IEC 62443",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "NIST 800-82",
        "desc": "Mapped in verified iValue CoE control matrix"
      }
    ],
    "controls": [
      {
        "id": "1",
        "name": "OT Asset Discovery",
        "desc": "Identify IEDs, RTUs, PLCs, relays"
      },
      {
        "id": "2",
        "name": "IT–OT Asset Inventory",
        "desc": "Unified IT + OT visibility"
      },
      {
        "id": "3",
        "name": "OT Network Segmentation",
        "desc": "Substation zone & conduit enforcement"
      },
      {
        "id": "4",
        "name": "Purdue Model Alignment",
        "desc": "L0–L5 grid architecture enforcement"
      },
      {
        "id": "5",
        "name": "Industrial Firewalling",
        "desc": "IEC-61850 / DNP3 aware firewalls"
      },
      {
        "id": "6",
        "name": "Data Diode (Unidirectional Gateway)",
        "desc": "One-way OT → IT data flow; blocks remote commands"
      },
      {
        "id": "7",
        "name": "Secure Remote Access",
        "desc": "Operator / OEM remote access"
      },
      {
        "id": "8",
        "name": "Identity & Access Control (OT)",
        "desc": "Role-based access to substations"
      },
      {
        "id": "9",
        "name": "Privileged Access Mgmt",
        "desc": "Control grid admin access"
      },
      {
        "id": "10",
        "name": "Configuration & Change Mgmt (OT)",
        "desc": "Detect relay / logic changes"
      },
      {
        "id": "11",
        "name": "OT Network Monitoring",
        "desc": "Monitor east-west grid traffic"
      },
      {
        "id": "12",
        "name": "Process Anomaly Detection",
        "desc": "Detect unsafe grid behavior"
      },
      {
        "id": "13",
        "name": "Protection System Security",
        "desc": "Protect relays & protection logic"
      },
      {
        "id": "14",
        "name": "Malware Detection (OT-Safe)",
        "desc": "Detect malware without disruption"
      },
      {
        "id": "15",
        "name": "Vulnerability Visibility (OT)",
        "desc": "Known CVEs (no active scans)"
      },
      {
        "id": "16",
        "name": "Patch Risk Assessment",
        "desc": "Patch impact on grid stability"
      },
      {
        "id": "17",
        "name": "Incident Detection (OT)",
        "desc": "Grid-specific incident detection"
      },
      {
        "id": "18",
        "name": "Incident Response Playbooks",
        "desc": "Blackout-safe IR procedures"
      },
      {
        "id": "19",
        "name": "Forensics Readiness",
        "desc": "Evidence without substation downtime"
      },
      {
        "id": "20",
        "name": "Ransomware Grid Resilience",
        "desc": "Prevent cascading outages"
      },
      {
        "id": "21",
        "name": "Backup & Recovery (OT)",
        "desc": "Rapid substation restoration"
      },
      {
        "id": "22",
        "name": "Energy Data Protection",
        "desc": "Protect telemetry & SCADA data"
      },
      {
        "id": "23",
        "name": "Supplier & EPC Risk",
        "desc": "Secure OEMs, EPCs, vendors"
      },
      {
        "id": "24",
        "name": "OT Threat Intelligence",
        "desc": "Power-sector threat context"
      },
      {
        "id": "25",
        "name": "SOC Integration",
        "desc": "IT–OT unified SOC visibility"
      },
      {
        "id": "26",
        "name": "Compliance Evidence Mgmt",
        "desc": "Audit artefacts & logs"
      },
      {
        "id": "27",
        "name": "Regulatory Reporting",
        "desc": "CERT-In / CEA reporting"
      },
      {
        "id": "28",
        "name": "Grid Security Testing",
        "desc": "Validate detection & response"
      },
      {
        "id": "29",
        "name": "OT Security Governance",
        "desc": "Grid cyber policies & ownership"
      }
    ],
    "oemEntriesCount": 29,
    "relatedCalculators": [
      {
        "label": "Cyber Resilience & Ransomware Calculator",
        "href": "/calculator/resilience",
        "relatesTo": "Tenable, Check Point, SentinelOne — CEA & NCIIPC critical grid resilience & RTO continuity"
      }
    ],
    "relatedMultipliers": [
      {
        "label": "Energy Revenue Multiplier",
        "href": "/multiplier/energymultiplier",
        "relatesTo": "Substation OT hardening, SCADA security & NCIIPC CII compliance"
      },
      {
        "label": "Cyber Resilience Revenue Multiplier",
        "href": "/multiplier/cyberresiliencemultiplier",
        "relatesTo": "Critical utility availability & operational continuity"
      }
    ]
  },
  "InsuranceControls": {
    "slug": "InsuranceControls",
    "shortTitle": "Insurance",
    "title": "Insurance Upsell Stack with Controls",
    "category": "Vertical Industry Stack",
    "overview": "Comprehensive Insurance Security Controls Aligned with Industry Standards",
    "note": "",
    "columns": [
      "#",
      "Security Control Area",
      "Control Description",
      "CERT-In",
      "IRDAI",
      "DPDP",
      "RBI*",
      "SEBI*",
      "NCIIPC",
      "Technology",
      "iValue OEM Mapping"
    ],
    "rows": [
      [
        "1",
        "IT Asset Discovery",
        "Discover endpoints, servers, apps",
        "⬜",
        "✅",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "Asset Discovery",
        "Tenable"
      ],
      [
        "2",
        "IT Asset Inventory / CMDB",
        "Ownership, dependency, lifecycle",
        "⬜",
        "✅",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "ITOM / CMDB",
        "OpenText ITOM, Symphony Summit"
      ],
      [
        "3",
        "Vulnerability Management",
        "Continuous vulnerability assessment",
        "⬜",
        "✅",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "Vulnerability Mgmt",
        "Tenable"
      ],
      [
        "4",
        "Patch Management",
        "Patch SLAs, compliance",
        "✅",
        "✅",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "Patch Governance",
        "OpenText ITOM"
      ],
      [
        "5",
        "Identity Governance (IGA)",
        "Joiner/Mover/Leaver",
        "⬜",
        "✅",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "IGA",
        "RSA"
      ],
      [
        "6",
        "Authentication & SSO",
        "Workforce & partner access",
        "✅",
        "✅",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "IDAM / SSO",
        "RSA"
      ],
      [
        "7",
        "Adaptive MFA",
        "Risk-based authentication",
        "✅",
        "✅",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "MFA",
        "RSA, Yubico"
      ],
      [
        "8",
        "CIAM",
        "Customer login, step-up auth, consent",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "CIAM",
        "RSA, Yubico"
      ],
      [
        "9",
        "Privileged Access Management",
        "Secure admin & DB access",
        "⬜",
        "✅",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "PAM",
        "CyberArk"
      ],
      [
        "10",
        "ITDR",
        "Detect identity & AD attacks",
        "⬜",
        "✅",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "ITDR",
        "Tenable.AD"
      ],
      [
        "11",
        "Endpoint Protection (EPP/EDR)",
        "Endpoint threat detection",
        "⬜",
        "✅",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "EDR",
        "SentinelOne"
      ],
      [
        "12",
        "Endpoint Hardening",
        "CIS baselines & posture",
        "⬜",
        "✅",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "OS Hardening",
        "OpenText ITOM"
      ],
      [
        "13",
        "Email Security",
        "Phishing & malware defense",
        "⬜",
        "✅",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "Email Security",
        "Forcepoint"
      ],
      [
        "14",
        "BEC Protection",
        "Payment & impersonation fraud",
        "⬜",
        "✅",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "Anti-BEC",
        "Forcepoint"
      ],
      [
        "15",
        "Secure Web Gateway",
        "Safe internet access",
        "⬜",
        "✅",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "SWG",
        "Netskope"
      ],
      [
        "16",
        "Remote Browser Isolation",
        "Web isolation",
        "⬜",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "RBI",
        "Netskope RBI"
      ],
      [
        "17",
        "Network Segmentation",
        "Crown-jewel isolation",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "Segmentation",
        "AlgoSec"
      ],
      [
        "18",
        "Data Diode (Unidirectional)",
        "One-way Core → SOC data flow",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "Data Diode",
        "Terrafence"
      ],
      [
        "19",
        "Firewall / IPS",
        "Perimeter security",
        "⬜",
        "✅",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "NGFW / IPS",
        "Check Point"
      ],
      [
        "20",
        "Web Application Firewall",
        "Protect portals",
        "⬜",
        "✅",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "WAF",
        "Thales (Imperva)"
      ],
      [
        "21",
        "API Security",
        "Secure partner APIs",
        "⬜",
        "✅",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "API Security",
        "Imperva, Levo"
      ],
      [
        "22",
        "Data Loss Prevention",
        "Prevent data leakage",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "DLP",
        "Forcepoint"
      ],
      [
        "23",
        "Data Classification",
        "Identify sensitive/PII data",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "Classification",
        "Forcepoint"
      ],
      [
        "24",
        "Encryption & Key Management",
        "Data & key protection",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "KMS / HSM",
        "Thales"
      ],
      [
        "25",
        "Database Security (Beyond DAM)",
        "DB VA, config & privilege hardening",
        "⬜",
        "✅",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "DB Security",
        "Imperva SecureSphere"
      ],
      [
        "26",
        "SIEM",
        "Central monitoring & detection",
        "✅",
        "✅",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "SIEM",
        "Splunk, Google Chronicle"
      ],
      [
        "27",
        "UEBA",
        "Insider & fraud analytics",
        "⬜",
        "✅",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "UEBA",
        "Gurucul, Innspark"
      ],
      [
        "28",
        "SOAR",
        "Automated incident response",
        "⬜",
        "✅",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "SOAR",
        "Chronicle SOAR, Splunk SOAR, OpenText SOAR"
      ],
      [
        "29",
        "Threat Intelligence",
        "Threat enrichment",
        "⬜",
        "✅",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "TIP",
        "Innspark, Check Point TI"
      ],
      [
        "30",
        "External Attack Surface Mgmt",
        "Internet exposure discovery",
        "⬜",
        "✅",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "EASM",
        "CloudSEK"
      ],
      [
        "31",
        "Dark Web Monitoring",
        "Credential & data leaks",
        "⬜",
        "✅",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "Digital Risk",
        "CloudSEK"
      ],
      [
        "32",
        "Brand Monitoring",
        "Phishing & spoofing",
        "⬜",
        "✅",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "Brand Protection",
        "CloudSEK"
      ],
      [
        "33",
        "Incident Response Playbooks",
        "IR procedures & RACI",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "IR Process",
        "SOAR + Whitehats"
      ],
      [
        "34",
        "Forensics Readiness",
        "Evidence & chain of custody",
        "⬜",
        "✅",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "DFIR",
        "OpenText EnCase, KapurGaurai"
      ],
      [
        "35",
        "Ransomware Hardening",
        "Immutable backups, AD tiering",
        "⬜",
        "✅",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "Cyber Resilience",
        "SentinelOne, OpenText"
      ],
      [
        "36",
        "Backup & Disaster Recovery",
        "Recovery & DR drills",
        "⬜",
        "✅",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "BCDR",
        "OpenText"
      ],
      [
        "37",
        "Data Retention & Disposal (DPDP)",
        "Lawful retention & deletion proof",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜",
        "Data Lifecycle Mgmt",
        "Whitehats, Forcepoint, OpenText"
      ],
      [
        "38",
        "Third-Party / Vendor Risk",
        "TPAs, brokers, partners",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "TPRM",
        "RSA, Whitehats"
      ],
      [
        "39",
        "GRC & Compliance Evidence",
        "Audit artefacts & dashboards",
        "✅",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "GRC",
        "Whitehats"
      ],
      [
        "40",
        "Regulatory Reporting",
        "CERT-In timelines",
        "✅",
        "✅",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "Reporting Process",
        "SOC + Whitehats"
      ],
      [
        "41",
        "Security Governance",
        "Policies & accountability",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅",
        "⬜",
        "Governance",
        "Whitehats"
      ],
      [
        "42",
        "User Awareness & Training",
        "Reduce human risk",
        "⬜",
        "✅",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "Awareness",
        "Progist"
      ]
    ],
    "frameworks": [
      "CERT-In",
      "IRDAI",
      "DPDP",
      "RBI*",
      "SEBI*",
      "NCIIPC"
    ],
    "compliance": [
      {
        "name": "CERT-In",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "IRDAI",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "DPDP",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "RBI*",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "SEBI*",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "NCIIPC",
        "desc": "Mapped in verified iValue CoE control matrix"
      }
    ],
    "controls": [
      {
        "id": "1",
        "name": "IT Asset Discovery",
        "desc": "Discover endpoints, servers, apps"
      },
      {
        "id": "2",
        "name": "IT Asset Inventory / CMDB",
        "desc": "Ownership, dependency, lifecycle"
      },
      {
        "id": "3",
        "name": "Vulnerability Management",
        "desc": "Continuous vulnerability assessment"
      },
      {
        "id": "4",
        "name": "Patch Management",
        "desc": "Patch SLAs, compliance"
      },
      {
        "id": "5",
        "name": "Identity Governance (IGA)",
        "desc": "Joiner/Mover/Leaver"
      },
      {
        "id": "6",
        "name": "Authentication & SSO",
        "desc": "Workforce & partner access"
      },
      {
        "id": "7",
        "name": "Adaptive MFA",
        "desc": "Risk-based authentication"
      },
      {
        "id": "8",
        "name": "CIAM",
        "desc": "Customer login, step-up auth, consent"
      },
      {
        "id": "9",
        "name": "Privileged Access Management",
        "desc": "Secure admin & DB access"
      },
      {
        "id": "10",
        "name": "ITDR",
        "desc": "Detect identity & AD attacks"
      },
      {
        "id": "11",
        "name": "Endpoint Protection (EPP/EDR)",
        "desc": "Endpoint threat detection"
      },
      {
        "id": "12",
        "name": "Endpoint Hardening",
        "desc": "CIS baselines & posture"
      },
      {
        "id": "13",
        "name": "Email Security",
        "desc": "Phishing & malware defense"
      },
      {
        "id": "14",
        "name": "BEC Protection",
        "desc": "Payment & impersonation fraud"
      },
      {
        "id": "15",
        "name": "Secure Web Gateway",
        "desc": "Safe internet access"
      },
      {
        "id": "16",
        "name": "Remote Browser Isolation",
        "desc": "Web isolation"
      },
      {
        "id": "17",
        "name": "Network Segmentation",
        "desc": "Crown-jewel isolation"
      },
      {
        "id": "18",
        "name": "Data Diode (Unidirectional)",
        "desc": "One-way Core → SOC data flow"
      },
      {
        "id": "19",
        "name": "Firewall / IPS",
        "desc": "Perimeter security"
      },
      {
        "id": "20",
        "name": "Web Application Firewall",
        "desc": "Protect portals"
      },
      {
        "id": "21",
        "name": "API Security",
        "desc": "Secure partner APIs"
      },
      {
        "id": "22",
        "name": "Data Loss Prevention",
        "desc": "Prevent data leakage"
      },
      {
        "id": "23",
        "name": "Data Classification",
        "desc": "Identify sensitive/PII data"
      },
      {
        "id": "24",
        "name": "Encryption & Key Management",
        "desc": "Data & key protection"
      },
      {
        "id": "25",
        "name": "Database Security (Beyond DAM)",
        "desc": "DB VA, config & privilege hardening"
      },
      {
        "id": "26",
        "name": "SIEM",
        "desc": "Central monitoring & detection"
      },
      {
        "id": "27",
        "name": "UEBA",
        "desc": "Insider & fraud analytics"
      },
      {
        "id": "28",
        "name": "SOAR",
        "desc": "Automated incident response"
      },
      {
        "id": "29",
        "name": "Threat Intelligence",
        "desc": "Threat enrichment"
      },
      {
        "id": "30",
        "name": "External Attack Surface Mgmt",
        "desc": "Internet exposure discovery"
      },
      {
        "id": "31",
        "name": "Dark Web Monitoring",
        "desc": "Credential & data leaks"
      },
      {
        "id": "32",
        "name": "Brand Monitoring",
        "desc": "Phishing & spoofing"
      },
      {
        "id": "33",
        "name": "Incident Response Playbooks",
        "desc": "IR procedures & RACI"
      },
      {
        "id": "34",
        "name": "Forensics Readiness",
        "desc": "Evidence & chain of custody"
      },
      {
        "id": "35",
        "name": "Ransomware Hardening",
        "desc": "Immutable backups, AD tiering"
      },
      {
        "id": "36",
        "name": "Backup & Disaster Recovery",
        "desc": "Recovery & DR drills"
      },
      {
        "id": "37",
        "name": "Data Retention & Disposal (DPDP)",
        "desc": "Lawful retention & deletion proof"
      },
      {
        "id": "38",
        "name": "Third-Party / Vendor Risk",
        "desc": "TPAs, brokers, partners"
      },
      {
        "id": "39",
        "name": "GRC & Compliance Evidence",
        "desc": "Audit artefacts & dashboards"
      },
      {
        "id": "40",
        "name": "Regulatory Reporting",
        "desc": "CERT-In timelines"
      },
      {
        "id": "41",
        "name": "Security Governance",
        "desc": "Policies & accountability"
      },
      {
        "id": "42",
        "name": "User Awareness & Training",
        "desc": "Reduce human risk"
      }
    ],
    "oemEntriesCount": 32,
    "relatedCalculators": [
      {
        "label": "DPDP Act & DSPM Calculator",
        "href": "/calculator/dpdp",
        "relatesTo": "Forcepoint DLP/DSPM, Netskope, Thales — IRDAI & DPDP 2023 policyholder PII protection"
      },
      {
        "label": "IDAM ROI & NHI Calculator",
        "href": "/calculator/idam",
        "relatesTo": "RSA IGA/SecurID, OpenText ITOM, Tenable — agent/broker identity lifecycle & audit governance"
      }
    ],
    "relatedMultipliers": [
      {
        "label": "Insurance Revenue Multiplier",
        "href": "/multiplier/insurancemultiplier",
        "relatesTo": "IRDAI-aligned underwriting, claims & policyholder security stacks"
      },
      {
        "label": "Data Security Revenue Multiplier",
        "href": "/multiplier/datasecuritymultiplier",
        "relatesTo": "PII discovery, masking & cloud data governance"
      }
    ]
  },
  "EnterpriseControls": {
    "slug": "EnterpriseControls",
    "shortTitle": "Enterprise",
    "title": "Enterprise Upsell Stack with Controls",
    "category": "Vertical Industry Stack",
    "overview": "Comprehensive Enterprise Security Controls Aligned with Industry Standards",
    "note": "",
    "columns": [
      "#",
      "Security Domain",
      "Control Area",
      "What it Secures",
      "Technology Category",
      "Tools / Platforms"
    ],
    "rows": [
      [
        "1",
        "AppSec",
        "SAST",
        "Source code",
        "Static AppSec",
        "OpenText Fortify"
      ],
      [
        "2",
        "AppSec",
        "SCA",
        "OSS dependencies",
        "Supply-chain",
        "OpenText Fortify"
      ],
      [
        "3",
        "AppSec",
        "DAST",
        "Running web apps",
        "Dynamic testing",
        "OpenText Fortify (WebInspect)"
      ],
      [
        "4",
        "AppSec",
        "MAST",
        "Mobile apps",
        "Mobile testing",
        "OpenText Fortify"
      ],
      [
        "5",
        "AppSec",
        "API Security – Design/Test",
        "APIs",
        "API testing",
        "OpenText Fortify"
      ],
      [
        "6",
        "AppSec",
        "API Runtime Protection",
        "Live APIs",
        "API runtime security",
        "Imperva, Levo"
      ],
      [
        "7",
        "AppSec",
        "WAF",
        "Web apps",
        "App perimeter",
        "Thales (Imperva WAF)"
      ],
      [
        "8",
        "AppSec",
        "Bot Management",
        "Web/API abuse",
        "Bot protection",
        "Thales (Imperva Bot)"
      ],
      [
        "9",
        "AppSec",
        "DDoS Protection",
        "Availability",
        "DDoS mitigation",
        "Thales (Imperva DDoS)"
      ],
      [
        "10",
        "AppSec",
        "RASP",
        "App runtime",
        "Runtime protection",
        "Thales (Imperva RASP)"
      ],
      [
        "11",
        "AppSec",
        "SBOM",
        "Components",
        "Supply-chain visibility",
        "OpenText Fortify"
      ],
      [
        "12",
        "AppSec",
        "CI/CD Security",
        "Pipelines",
        "DevSecOps",
        "OpenText Fortify, Digital.ai"
      ],
      [
        "13",
        "AppSec",
        "Secrets in Code Detection",
        "Repos",
        "Secret scanning",
        "GitHub (native), CyberArk (secrets)"
      ],
      [
        "14",
        "AppSec",
        "Vulnerability Disclosure Program",
        "External reporting",
        "VDP workflow",
        "OpenText Fortify (process enablement)"
      ],
      [
        "15",
        "AppSec",
        "Pen Test Management",
        "Findings lifecycle",
        "PT governance",
        "GRC workflow (Whitehats)"
      ],
      [
        "16",
        "AI Security",
        "AI/LLM Asset Inventory",
        "Models/services",
        "AI governance",
        "CMDB + policy (Whitehats)"
      ],
      [
        "17",
        "AI Security",
        "Prompt Injection Protection",
        "LLM prompts",
        "LLM firewall",
        "Lakera and Prompt Security (SentinelOne)"
      ],
      [
        "18",
        "AI Security",
        "Prompt & Response Security",
        "GenAI I/O",
        "Prompt security",
        "Prompt Security (SentinelOne)"
      ],
      [
        "19",
        "AI Security",
        "Model/API Abuse Detection",
        "AI APIs",
        "Abuse detection",
        "Lakera"
      ],
      [
        "20",
        "AI Security",
        "LLM Data Leakage Control",
        "Sensitive outputs",
        "GenAI DLP",
        "Forcepoint (policies), Prompt Security"
      ],
      [
        "21",
        "AI Security",
        "AI Governance & Auditability",
        "AI risk",
        "AI GRC",
        "Whitehats (governance layer)"
      ],
      [
        "22",
        "Container",
        "Image Scanning",
        "Container images",
        "Image security",
        "Tenable"
      ],
      [
        "23",
        "Container",
        "Kubernetes Hardening",
        "K8s clusters",
        "CIS enforcement",
        "K8s native controls + hardening"
      ],
      [
        "24",
        "Container",
        "Runtime Container Protection",
        "Pods/workloads",
        "Runtime defense",
        "SentinelOne"
      ],
      [
        "25",
        "Container",
        "K8s Admission Control",
        "Deploy-time policy",
        "Policy enforcement",
        "Suse Rancher"
      ],
      [
        "26",
        "Container",
        "Secrets Protection",
        "K8s secrets",
        "Secrets vault",
        "CyberArk"
      ],
      [
        "27",
        "Container",
        "Registry Trust",
        "Images",
        "Supply-chain",
        "Trusted registries + signing"
      ],
      [
        "28",
        "Cloud Security",
        "CNAPP (umbrella)",
        "Cloud runtime + posture",
        "CNAPP",
        "(Framework) CSPM+CWPP+CIEM"
      ],
      [
        "29",
        "Cloud Security",
        "CSPM",
        "Cloud config",
        "Posture mgmt",
        "Native CSP tools, Wiz (not signed)"
      ],
      [
        "30",
        "Cloud Security",
        "CWPP",
        "Workloads",
        "Workload protection",
        "SentinelOne"
      ],
      [
        "31",
        "Cloud Security",
        "CIEM",
        "Cloud identities",
        "Entitlement mgmt",
        "Native CSP tools"
      ],
      [
        "32",
        "Cloud Security",
        "CASB",
        "SaaS apps",
        "SaaS security",
        "Netskope"
      ],
      [
        "33",
        "Cloud Security",
        "SSPM",
        "SaaS posture",
        "SaaS posture",
        "Netskope (capabilities)"
      ],
      [
        "34",
        "Cloud Security",
        "Cloud WAF/API Gateway Security",
        "Cloud edge",
        "App protection",
        "Imperva / native"
      ],
      [
        "35",
        "Cloud Security",
        "Cloud Network Security",
        "VPC/VNet",
        "Segmentation",
        "AlgoSec"
      ],
      [
        "36",
        "Cloud Security",
        "Cloud Key Management",
        "Keys",
        "KMS/HSM",
        "Thales, Entrust, Utimaco"
      ],
      [
        "37",
        "Cloud Security",
        "Cloud Logging & Threat Detect",
        "Telemetry",
        "SIEM integration",
        "Splunk, Google Chronicle"
      ],
      [
        "38",
        "Cloud Security",
        "DSPM",
        "Data in cloud",
        "Data posture",
        "Forcepoint (classification/DLP driven)"
      ],
      [
        "39",
        "Cloud Security",
        "SaaS DLP",
        "SaaS data",
        "DLP",
        "Forcepoint + Netskope (control plane)"
      ],
      [
        "40",
        "Network",
        "Next-Gen Firewall",
        "Perimeter/DC",
        "Threat prevention",
        "Check Point"
      ],
      [
        "41",
        "Network",
        "IPS/Threat Prevention",
        "Network",
        "Inline prevention",
        "Check Point"
      ],
      [
        "42",
        "Network",
        "Secure DNS",
        "Phishing/malware",
        "DNS security",
        "(Policy via SWG/SASE) Netskope"
      ],
      [
        "43",
        "Network",
        "NDR",
        "Network behavior",
        "Detection",
        "Netscout"
      ],
      [
        "44",
        "Network",
        "NBA/NBAD",
        "Anomaly detection",
        "Behavioral analytics",
        "Netscout"
      ],
      [
        "45",
        "Network",
        "PCAP",
        "Full packet capture",
        "Forensics visibility",
        "Netscout / Keysight"
      ],
      [
        "46",
        "Network",
        "NPB (Packet Broker)",
        "Traffic distribution",
        "Visibility fabric",
        "Keysight / Netscout"
      ],
      [
        "47",
        "Network",
        "NAC",
        "Device access",
        "Network access control",
        "Arista"
      ],
      [
        "48",
        "Network",
        "Micro-segmentation Policy",
        "East-west",
        "Policy management",
        "AlgoSec"
      ],
      [
        "49",
        "Identity",
        "IGA",
        "Lifecycle",
        "Identity governance",
        "RSA"
      ],
      [
        "50",
        "Identity",
        "SSO/Federation",
        "Access",
        "IDAM/SSO",
        "RSA"
      ],
      [
        "51",
        "Identity",
        "Adaptive MFA",
        "Auth",
        "MFA",
        "RSA, Yubico"
      ],
      [
        "52",
        "Identity",
        "Passwordless / FIDO2",
        "Auth",
        "Strong auth",
        "Yubico"
      ],
      [
        "53",
        "Identity",
        "PAM",
        "Privileged access",
        "PAM",
        "CyberArk"
      ],
      [
        "54",
        "Identity",
        "Privileged Session Mgmt",
        "Admin sessions",
        "Session control",
        "CyberArk"
      ],
      [
        "55",
        "Identity",
        "Secrets Management",
        "App/API secrets",
        "Vault",
        "CyberArk"
      ],
      [
        "56",
        "Identity",
        "ITDR",
        "Identity attacks",
        "Identity threat detection",
        "Tenable.AD"
      ],
      [
        "57",
        "Zero Trust",
        "ZTNA",
        "App access",
        "Zero Trust access",
        "Netskope"
      ],
      [
        "58",
        "Zero Trust",
        "SASE",
        "Users/branches",
        "Secure access edge",
        "Netskope"
      ],
      [
        "59",
        "Zero Trust",
        "SWG",
        "Web access",
        "Web security",
        "Netskope"
      ],
      [
        "60",
        "Zero Trust",
        "CASB (enforcement)",
        "SaaS",
        "Policy enforcement",
        "Netskope"
      ],
      [
        "61",
        "Endpoint",
        "EPP",
        "Known malware",
        "Endpoint protection",
        "SentinelOne"
      ],
      [
        "62",
        "Endpoint",
        "EDR",
        "Threat detection/response",
        "Endpoint detection",
        "SentinelOne"
      ],
      [
        "63",
        "Endpoint",
        "EPM",
        "Least privilege on endpoints",
        "Privilege mgmt",
        "CyberArk EPM (if in scope)"
      ],
      [
        "64",
        "Endpoint",
        "Device Control",
        "USB/peripherals",
        "Device control",
        "Forcepoint"
      ],
      [
        "65",
        "Endpoint",
        "Endpoint DLP",
        "Data on devices",
        "DLP",
        "Forcepoint"
      ],
      [
        "66",
        "Endpoint",
        "Browser Isolation",
        "Web threats",
        "RBI/RBI-like browsing",
        "Netskope RBI"
      ],
      [
        "67",
        "Endpoint",
        "MDM/Mobile Security",
        "Mobile endpoints",
        "MDM",
        "SOTI"
      ],
      [
        "68",
        "Email",
        "Email Security Gateway",
        "Email threats",
        "Email security",
        "Forcepoint"
      ],
      [
        "69",
        "Email",
        "BEC Protection",
        "Fraud/social engineering",
        "BEC defense",
        "Forcepoint + awareness"
      ],
      [
        "70",
        "Data Security",
        "Data Classification",
        "Sensitive data",
        "Classification",
        "Forcepoint"
      ],
      [
        "71",
        "Data Security",
        "Network/Web DLP",
        "Data in transit",
        "DLP",
        "Forcepoint"
      ],
      [
        "72",
        "Data Security",
        "Cloud DLP",
        "SaaS/IaaS",
        "DLP",
        "Forcepoint"
      ],
      [
        "73",
        "Data Security",
        "Encryption / Key Mgmt",
        "Data & keys",
        "KMS/HSM",
        "Thales"
      ],
      [
        "74",
        "Data Security",
        "HSM",
        "Crypto operations",
        "HSM",
        "Thales / Utimaco / Entrust (as needed)"
      ],
      [
        "75",
        "Data Security",
        "Digital Rights Mgmt",
        "Doc protection",
        "IRM/DRM",
        "Vaultize"
      ],
      [
        "76",
        "Data Security",
        "Database Activity Monitoring",
        "DB misuse",
        "DAM",
        "Imperva SecureSphere"
      ],
      [
        "77",
        "Data Security",
        "Tokenization",
        "Sensitive fields",
        "Tokenization",
        "Thales (where required)"
      ],
      [
        "78",
        "Exposure Mgmt",
        "EASM",
        "Internet-facing assets",
        "Attack surface",
        "CloudSEK / Mandiant"
      ],
      [
        "79",
        "Exposure Mgmt",
        "Brand Monitoring",
        "Spoofing/phishing",
        "Digital risk",
        "CloudSEK"
      ],
      [
        "80",
        "Exposure Mgmt",
        "Dark Web Monitoring",
        "Leaks/credentials",
        "Digital risk",
        "CloudSEK / Recorded Future"
      ],
      [
        "81",
        "Exposure Mgmt",
        "Threat Intel Feeds",
        "Context",
        "Threat intel",
        "Check Point TI / Recorded Future / Google Threat Intel"
      ],
      [
        "82",
        "SOC Ops",
        "SIEM",
        "Central detection",
        "SIEM",
        "Splunk / Google Chronicle / ArcSight"
      ],
      [
        "83",
        "SOC Ops",
        "UEBA",
        "Behavior analytics",
        "UEBA",
        "Gurucul / Innspark"
      ],
      [
        "84",
        "SOC Ops",
        "SOAR",
        "Automation",
        "SOAR",
        "Chronicle SOAR (Siemplify) / Splunk SOAR / OpenText SOAR / Innspark"
      ],
      [
        "85",
        "SOC Ops",
        "TIP",
        "Intel mgmt",
        "TIP",
        "Mandiant (Google TI), Anomaly, Silient Push, Recorded Future, Checkpoitn TI"
      ],
      [
        "86",
        "SOC Ops",
        "Case Mgmt",
        "Incident workflow",
        "Case management",
        "SOAR platform"
      ],
      [
        "87",
        "SOC Ops",
        "Threat Hunting",
        "Proactive detection",
        "Hunting",
        "SIEM + UEBA"
      ],
      [
        "88",
        "SOC Ops",
        "BAS",
        "Control validation",
        "Breach simulation",
        "Keysight / FourCore"
      ],
      [
        "89",
        "SOC Ops",
        "Deception",
        "Early tripwires",
        "Deception",
        "Threacle"
      ],
      [
        "90",
        "DFIR",
        "Forensics Tooling",
        "Evidence",
        "DFIR",
        "OpenText EnCase"
      ],
      [
        "91",
        "DFIR",
        "DFIR Services",
        "Investigations",
        "Services",
        "KapurGaurai"
      ],
      [
        "92",
        "Resilience",
        "Backup & Recovery",
        "Restore",
        "BCDR",
        "OpenText"
      ],
      [
        "93",
        "Resilience",
        "Ransomware Recovery Playbooks",
        "Business continuity",
        "IR/BCP",
        "SOC + OpenText"
      ],
      [
        "94",
        "Governance",
        "GRC",
        "Policy/risk/compliance",
        "GRC",
        "Whitehats / ICA"
      ],
      [
        "95",
        "Governance",
        "Compliance Evidence Mgmt",
        "Audit artifacts",
        "Evidence",
        "Whitehats + SIEM/SOAR"
      ],
      [
        "96",
        "Governance",
        "Regulatory Reporting (CERT-In etc.)",
        "Reporting",
        "Process",
        "SOC + Whitehats"
      ],
      [
        "97",
        "IT Operations Security",
        "Patch Management",
        "OS, apps, middleware vulnerabilities",
        "Patch & Update Mgmt",
        "Opentext - Zenworks, Manage Engine"
      ],
      [
        "98",
        "IT Operations Security",
        "IT Asset Management (ITAM)",
        "Hardware, software, licenses",
        "Asset Lifecycle Mgmt",
        "OpenText ITOM"
      ],
      [
        "99",
        "IT Operations Security",
        "IT Service Management (ITSM)",
        "Incidents, changes, problems",
        "ITSM / Workflow",
        "Symphony Summit"
      ],
      [
        "100",
        "IT Operations Security",
        "Configuration Management (CMDB)",
        "System dependencies & ownership",
        "CMDB",
        "OpenText ITOM / Symphony Summit"
      ],
      [
        "101",
        "IT Operations Security",
        "Change Management",
        "Prevent risky/unapproved changes",
        "Change Governance",
        "Symphony Summit"
      ],
      [
        "102",
        "Observability",
        "Application Performance Monitoring (APM)",
        "App health & anomalies",
        "APM",
        "Dynatrace"
      ],
      [
        "103",
        "Observability",
        "Infrastructure Monitoring",
        "Servers, VMs, containers",
        "Infra Monitoring",
        "Dynatrace / Zabbix"
      ],
      [
        "104",
        "Observability",
        "Log Analytics (Ops + Sec)",
        "Logs across IT & apps",
        "Log Analytics",
        "Elastic / Splunk"
      ],
      [
        "105",
        "Observability",
        "AIOps",
        "Noise reduction & root cause",
        "AIOps",
        "Dynatrace / Splunk / OpenText ITOM"
      ],
      [
        "106",
        "Observability",
        "Business Service Monitoring",
        "App-to-business mapping",
        "Service Topology",
        "Dynatrace / OpenText ITOM"
      ],
      [
        "107",
        "Observability",
        "Event Correlation",
        "Infra + app + security events",
        "Correlation Engine",
        "Splunk / OpenText ITOM"
      ],
      [
        "108",
        "Observability",
        "SLO / SLA Monitoring",
        "Service reliability",
        "SRE Controls",
        "Dynatrace / Zabbix"
      ]
    ],
    "frameworks": [],
    "compliance": [],
    "controls": [
      {
        "id": "1",
        "name": "SAST",
        "desc": "Source code"
      },
      {
        "id": "2",
        "name": "SCA",
        "desc": "OSS dependencies"
      },
      {
        "id": "3",
        "name": "DAST",
        "desc": "Running web apps"
      },
      {
        "id": "4",
        "name": "MAST",
        "desc": "Mobile apps"
      },
      {
        "id": "5",
        "name": "API Security – Design/Test",
        "desc": "APIs"
      },
      {
        "id": "6",
        "name": "API Runtime Protection",
        "desc": "Live APIs"
      },
      {
        "id": "7",
        "name": "WAF",
        "desc": "Web apps"
      },
      {
        "id": "8",
        "name": "Bot Management",
        "desc": "Web/API abuse"
      },
      {
        "id": "9",
        "name": "DDoS Protection",
        "desc": "Availability"
      },
      {
        "id": "10",
        "name": "RASP",
        "desc": "App runtime"
      },
      {
        "id": "11",
        "name": "SBOM",
        "desc": "Components"
      },
      {
        "id": "12",
        "name": "CI/CD Security",
        "desc": "Pipelines"
      },
      {
        "id": "13",
        "name": "Secrets in Code Detection",
        "desc": "Repos"
      },
      {
        "id": "14",
        "name": "Vulnerability Disclosure Program",
        "desc": "External reporting"
      },
      {
        "id": "15",
        "name": "Pen Test Management",
        "desc": "Findings lifecycle"
      },
      {
        "id": "16",
        "name": "AI/LLM Asset Inventory",
        "desc": "Models/services"
      },
      {
        "id": "17",
        "name": "Prompt Injection Protection",
        "desc": "LLM prompts"
      },
      {
        "id": "18",
        "name": "Prompt & Response Security",
        "desc": "GenAI I/O"
      },
      {
        "id": "19",
        "name": "Model/API Abuse Detection",
        "desc": "AI APIs"
      },
      {
        "id": "20",
        "name": "LLM Data Leakage Control",
        "desc": "Sensitive outputs"
      },
      {
        "id": "21",
        "name": "AI Governance & Auditability",
        "desc": "AI risk"
      },
      {
        "id": "22",
        "name": "Image Scanning",
        "desc": "Container images"
      },
      {
        "id": "23",
        "name": "Kubernetes Hardening",
        "desc": "K8s clusters"
      },
      {
        "id": "24",
        "name": "Runtime Container Protection",
        "desc": "Pods/workloads"
      },
      {
        "id": "25",
        "name": "K8s Admission Control",
        "desc": "Deploy-time policy"
      },
      {
        "id": "26",
        "name": "Secrets Protection",
        "desc": "K8s secrets"
      },
      {
        "id": "27",
        "name": "Registry Trust",
        "desc": "Images"
      },
      {
        "id": "28",
        "name": "CNAPP (umbrella)",
        "desc": "Cloud runtime + posture"
      },
      {
        "id": "29",
        "name": "CSPM",
        "desc": "Cloud config"
      },
      {
        "id": "30",
        "name": "CWPP",
        "desc": "Workloads"
      },
      {
        "id": "31",
        "name": "CIEM",
        "desc": "Cloud identities"
      },
      {
        "id": "32",
        "name": "CASB",
        "desc": "SaaS apps"
      },
      {
        "id": "33",
        "name": "SSPM",
        "desc": "SaaS posture"
      },
      {
        "id": "34",
        "name": "Cloud WAF/API Gateway Security",
        "desc": "Cloud edge"
      },
      {
        "id": "35",
        "name": "Cloud Network Security",
        "desc": "VPC/VNet"
      },
      {
        "id": "36",
        "name": "Cloud Key Management",
        "desc": "Keys"
      },
      {
        "id": "37",
        "name": "Cloud Logging & Threat Detect",
        "desc": "Telemetry"
      },
      {
        "id": "38",
        "name": "DSPM",
        "desc": "Data in cloud"
      },
      {
        "id": "39",
        "name": "SaaS DLP",
        "desc": "SaaS data"
      },
      {
        "id": "40",
        "name": "Next-Gen Firewall",
        "desc": "Perimeter/DC"
      },
      {
        "id": "41",
        "name": "IPS/Threat Prevention",
        "desc": "Network"
      },
      {
        "id": "42",
        "name": "Secure DNS",
        "desc": "Phishing/malware"
      },
      {
        "id": "43",
        "name": "NDR",
        "desc": "Network behavior"
      },
      {
        "id": "44",
        "name": "NBA/NBAD",
        "desc": "Anomaly detection"
      },
      {
        "id": "45",
        "name": "PCAP",
        "desc": "Full packet capture"
      },
      {
        "id": "46",
        "name": "NPB (Packet Broker)",
        "desc": "Traffic distribution"
      },
      {
        "id": "47",
        "name": "NAC",
        "desc": "Device access"
      },
      {
        "id": "48",
        "name": "Micro-segmentation Policy",
        "desc": "East-west"
      },
      {
        "id": "49",
        "name": "IGA",
        "desc": "Lifecycle"
      },
      {
        "id": "50",
        "name": "SSO/Federation",
        "desc": "Access"
      },
      {
        "id": "51",
        "name": "Adaptive MFA",
        "desc": "Auth"
      },
      {
        "id": "52",
        "name": "Passwordless / FIDO2",
        "desc": "Auth"
      },
      {
        "id": "53",
        "name": "PAM",
        "desc": "Privileged access"
      },
      {
        "id": "54",
        "name": "Privileged Session Mgmt",
        "desc": "Admin sessions"
      },
      {
        "id": "55",
        "name": "Secrets Management",
        "desc": "App/API secrets"
      },
      {
        "id": "56",
        "name": "ITDR",
        "desc": "Identity attacks"
      },
      {
        "id": "57",
        "name": "ZTNA",
        "desc": "App access"
      },
      {
        "id": "58",
        "name": "SASE",
        "desc": "Users/branches"
      },
      {
        "id": "59",
        "name": "SWG",
        "desc": "Web access"
      },
      {
        "id": "60",
        "name": "CASB (enforcement)",
        "desc": "SaaS"
      },
      {
        "id": "61",
        "name": "EPP",
        "desc": "Known malware"
      },
      {
        "id": "62",
        "name": "EDR",
        "desc": "Threat detection/response"
      },
      {
        "id": "63",
        "name": "EPM",
        "desc": "Least privilege on endpoints"
      },
      {
        "id": "64",
        "name": "Device Control",
        "desc": "USB/peripherals"
      },
      {
        "id": "65",
        "name": "Endpoint DLP",
        "desc": "Data on devices"
      },
      {
        "id": "66",
        "name": "Browser Isolation",
        "desc": "Web threats"
      },
      {
        "id": "67",
        "name": "MDM/Mobile Security",
        "desc": "Mobile endpoints"
      },
      {
        "id": "68",
        "name": "Email Security Gateway",
        "desc": "Email threats"
      },
      {
        "id": "69",
        "name": "BEC Protection",
        "desc": "Fraud/social engineering"
      },
      {
        "id": "70",
        "name": "Data Classification",
        "desc": "Sensitive data"
      },
      {
        "id": "71",
        "name": "Network/Web DLP",
        "desc": "Data in transit"
      },
      {
        "id": "72",
        "name": "Cloud DLP",
        "desc": "SaaS/IaaS"
      },
      {
        "id": "73",
        "name": "Encryption / Key Mgmt",
        "desc": "Data & keys"
      },
      {
        "id": "74",
        "name": "HSM",
        "desc": "Crypto operations"
      },
      {
        "id": "75",
        "name": "Digital Rights Mgmt",
        "desc": "Doc protection"
      },
      {
        "id": "76",
        "name": "Database Activity Monitoring",
        "desc": "DB misuse"
      },
      {
        "id": "77",
        "name": "Tokenization",
        "desc": "Sensitive fields"
      },
      {
        "id": "78",
        "name": "EASM",
        "desc": "Internet-facing assets"
      },
      {
        "id": "79",
        "name": "Brand Monitoring",
        "desc": "Spoofing/phishing"
      },
      {
        "id": "80",
        "name": "Dark Web Monitoring",
        "desc": "Leaks/credentials"
      },
      {
        "id": "81",
        "name": "Threat Intel Feeds",
        "desc": "Context"
      },
      {
        "id": "82",
        "name": "SIEM",
        "desc": "Central detection"
      },
      {
        "id": "83",
        "name": "UEBA",
        "desc": "Behavior analytics"
      },
      {
        "id": "84",
        "name": "SOAR",
        "desc": "Automation"
      },
      {
        "id": "85",
        "name": "TIP",
        "desc": "Intel mgmt"
      },
      {
        "id": "86",
        "name": "Case Mgmt",
        "desc": "Incident workflow"
      },
      {
        "id": "87",
        "name": "Threat Hunting",
        "desc": "Proactive detection"
      },
      {
        "id": "88",
        "name": "BAS",
        "desc": "Control validation"
      },
      {
        "id": "89",
        "name": "Deception",
        "desc": "Early tripwires"
      },
      {
        "id": "90",
        "name": "Forensics Tooling",
        "desc": "Evidence"
      },
      {
        "id": "91",
        "name": "DFIR Services",
        "desc": "Investigations"
      },
      {
        "id": "92",
        "name": "Backup & Recovery",
        "desc": "Restore"
      },
      {
        "id": "93",
        "name": "Ransomware Recovery Playbooks",
        "desc": "Business continuity"
      },
      {
        "id": "94",
        "name": "GRC",
        "desc": "Policy/risk/compliance"
      },
      {
        "id": "95",
        "name": "Compliance Evidence Mgmt",
        "desc": "Audit artifacts"
      },
      {
        "id": "96",
        "name": "Regulatory Reporting (CERT-In etc.)",
        "desc": "Reporting"
      },
      {
        "id": "97",
        "name": "Patch Management",
        "desc": "OS, apps, middleware vulnerabilities"
      },
      {
        "id": "98",
        "name": "IT Asset Management (ITAM)",
        "desc": "Hardware, software, licenses"
      },
      {
        "id": "99",
        "name": "IT Service Management (ITSM)",
        "desc": "Incidents, changes, problems"
      },
      {
        "id": "100",
        "name": "Configuration Management (CMDB)",
        "desc": "System dependencies & ownership"
      },
      {
        "id": "101",
        "name": "Change Management",
        "desc": "Prevent risky/unapproved changes"
      },
      {
        "id": "102",
        "name": "Application Performance Monitoring (APM)",
        "desc": "App health & anomalies"
      },
      {
        "id": "103",
        "name": "Infrastructure Monitoring",
        "desc": "Servers, VMs, containers"
      },
      {
        "id": "104",
        "name": "Log Analytics (Ops + Sec)",
        "desc": "Logs across IT & apps"
      },
      {
        "id": "105",
        "name": "AIOps",
        "desc": "Noise reduction & root cause"
      },
      {
        "id": "106",
        "name": "Business Service Monitoring",
        "desc": "App-to-business mapping"
      },
      {
        "id": "107",
        "name": "Event Correlation",
        "desc": "Infra + app + security events"
      },
      {
        "id": "108",
        "name": "SLO / SLA Monitoring",
        "desc": "Service reliability"
      }
    ],
    "oemEntriesCount": 83,
    "relatedCalculators": [
      {
        "label": "ZTNA / SASE Consolidation Calculator",
        "href": "/calculator/ztna",
        "relatesTo": "Netskope, Cloudflare, Forcepoint ONE, Check Point — branch VPN/MPLS consolidation"
      },
      {
        "label": "SOC ROI & ROSI Calculator",
        "href": "/calculator/soc",
        "relatesTo": "Splunk, Google Chronicle, SentinelOne — enterprise SOC alerting & ROSI modeling"
      }
    ],
    "relatedMultipliers": [
      {
        "label": "Enterprise Revenue Multiplier",
        "href": "/multiplier/enterprisemultiplier",
        "relatesTo": "Full-spectrum AppSec, Cloud, IAM, Data & SecOps multi-vendor consolidation"
      },
      {
        "label": "ZTNA Revenue Multiplier",
        "href": "/multiplier/ztnamultiplier",
        "relatesTo": "Zero-trust workforce & hybrid branch connectivity"
      }
    ]
  },
  "PharmaControls": {
    "slug": "PharmaControls",
    "shortTitle": "Pharma",
    "title": "Pharma Upsell Stack with Controls",
    "category": "Vertical Industry Stack",
    "overview": "Pharmaceutical Security Controls Aligned with Industry Standards",
    "note": "",
    "columns": [
      "#",
      "Domain",
      "Control Area",
      "Control Description",
      "What it Secures",
      "Technology Category",
      "iValue OEM / Tools",
      "CERT-In",
      "DPDP",
      "ISO 27001",
      "GxP (GMP/GCP/GLP)",
      "NCIIPC",
      "NIST / ISA 62443 (OT)"
    ],
    "rows": [
      [
        "1",
        "Governance",
        "Cybersecurity Governance",
        "Enterprise cyber governance aligned with Quality & IT",
        "Enterprise posture",
        "GRC",
        "Whitehats",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "2",
        "Governance",
        "GxP IT Controls (CSV / Annex 11)",
        "Validated systems, audit trails, electronic records",
        "Regulated systems",
        "Compliance",
        "Whitehats",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "3",
        "Governance",
        "Data Integrity (ALCOA+)",
        "Integrity of lab and manufacturing data",
        "Lab & plant data",
        "Data Integrity",
        "Whitehats",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "4",
        "Governance",
        "Third-Party Risk Management",
        "CROs, CMOs, OEMs, suppliers",
        "Supply chain",
        "TPRM",
        "Whitehats, RSA",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "5",
        "Governance",
        "Incident Response Governance",
        "IR policy, escalation and communications",
        "IR readiness",
        "IR Program",
        "SOAR + Whitehats",
        "✅",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "6",
        "Governance",
        "Backup & Recovery Governance (GxP)",
        "Backup validation, restore approval and audit evidence",
        "Regulated recovery",
        "GxP Governance",
        "Whitehats + Rubrik / Cohesity",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "7",
        "Identity",
        "Identity Governance (IGA)",
        "Joiner/Mover/Leaver and access reviews",
        "Identities",
        "IGA",
        "RSA",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "8",
        "Identity",
        "Workforce IAM / SSO",
        "Unified access to R&D, ERP and MES",
        "User access",
        "IAM",
        "RSA",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "9",
        "Identity",
        "Privileged Access Management",
        "Admin and engineer access control",
        "Privileged identities",
        "PAM",
        "CyberArk",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "10",
        "Identity",
        "MFA / Strong Authentication",
        "Secure lab and plant access",
        "Authentication",
        "MFA",
        "RSA, Yubico",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "11",
        "Identity",
        "Vendor Remote Access",
        "OEM and integrator access",
        "External access",
        "ZTNA",
        "Netskope, CyberArk",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "12",
        "Identity",
        "Identity Threat Detection",
        "Detect AD-based identity attacks",
        "Identity layer",
        "ITDR",
        "Tenable.AD",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜",
        "⬜"
      ],
      [
        "13",
        "Endpoint",
        "Endpoint Protection (EPP/EDR)",
        "Malware and ransomware defense",
        "Workstations",
        "EDR",
        "SentinelOne",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "14",
        "Endpoint",
        "Lab System Hardening",
        "HPLC, LIMS and ELN endpoints",
        "Lab instruments",
        "Hardening",
        "OpenText ITOM",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "15",
        "Endpoint",
        "Patch Management (Validated)",
        "Controlled patching of regulated endpoints",
        "Endpoints",
        "Patch Management",
        "OpenText ITOM",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "16",
        "Endpoint",
        "Device Control",
        "USB and instrument interface control",
        "IP and sensitive data",
        "Device Control",
        "Forcepoint",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "17",
        "Endpoint",
        "Email Security & BEC",
        "Phishing and financial fraud protection",
        "Email and payments",
        "Email Security",
        "Forcepoint",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜",
        "⬜"
      ],
      [
        "18",
        "Network",
        "Network Segmentation",
        "IT–OT–Lab segregation",
        "Lateral movement",
        "Segmentation",
        "AlgoSec, Check Point",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅"
      ],
      [
        "19",
        "OT",
        "Purdue Model Alignment",
        "L0–L5 manufacturing architecture",
        "Plants",
        "Architecture",
        "Purdue Framework",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅"
      ],
      [
        "20",
        "OT",
        "Industrial Firewalling",
        "Protocol-aware firewalls",
        "OT traffic",
        "OT Firewall",
        "Check Point",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅"
      ],
      [
        "21",
        "OT",
        "OT Network Monitoring",
        "Passive ICS visibility",
        "Industrial control systems",
        "OT NDR",
        "Netscout, Keysight",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅"
      ],
      [
        "22",
        "OT",
        "Secure Remote Engineering Access",
        "Engineer and vendor access",
        "OT access",
        "OT ZTNA",
        "Netskope",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜"
      ],
      [
        "23",
        "OT",
        "PLC Logic Change Detection",
        "Detect unauthorized logic changes",
        "Control logic",
        "Integrity Monitoring",
        "OT Monitoring Tools",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜"
      ],
      [
        "24",
        "OT",
        "Data Diode",
        "One-way plant to SOC data flow",
        "Safety systems",
        "Data Diode",
        "Terrafence",
        "⬜",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "⬜"
      ],
      [
        "25",
        "Application",
        "Secure SDLC",
        "Secure development lifecycle",
        "Source code",
        "SSDLC",
        "OpenText Fortify, Digital.ai",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜",
        "⬜"
      ],
      [
        "26",
        "Application",
        "SAST / DAST",
        "Application vulnerability testing",
        "Applications",
        "AppSec",
        "OpenText Fortify",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜",
        "⬜"
      ],
      [
        "27",
        "Application",
        "API Security",
        "Secure internal and external APIs",
        "APIs",
        "API Security",
        "Imperva, Levo",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜",
        "⬜"
      ],
      [
        "28",
        "Application",
        "Web Application Firewall",
        "Protect portals and clinical apps",
        "Web applications",
        "WAF",
        "Thales Imperva",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜",
        "⬜"
      ],
      [
        "29",
        "Application",
        "SBOM",
        "Software supply chain visibility",
        "Dependencies",
        "SBOM",
        "OpenText Fortify",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜",
        "⬜"
      ],
      [
        "30",
        "Data",
        "Data Classification",
        "Identify IP, PII and clinical data",
        "Sensitive data",
        "Classification",
        "Forcepoint",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "31",
        "Data",
        "Data Loss Prevention",
        "Prevent IP leakage",
        "R&D data",
        "DLP",
        "Forcepoint",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜",
        "⬜"
      ],
      [
        "32",
        "Data",
        "Encryption & Key Management",
        "Encrypt research and plant data",
        "Data",
        "Cryptography",
        "Thales",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "33",
        "Data",
        "Database Security",
        "Database activity monitoring and hardening",
        "Clinical databases",
        "DB Security",
        "Imperva SecureSphere",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜",
        "⬜"
      ],
      [
        "34",
        "Data",
        "Operational Data Retention",
        "Policy-based retention across backups",
        "Regulated data",
        "Data Lifecycle",
        "Rubrik / Cohesity + Whitehats",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "35",
        "Data",
        "Defensible Deletion / Legal Hold",
        "Evidence-backed deletion and legal holds",
        "Compliance and privacy",
        "Data Lifecycle",
        "Rubrik / Cohesity + Whitehats",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "36",
        "Data",
        "Digital Rights Management",
        "Controlled document sharing",
        "Formulas and dossiers",
        "DRM",
        "Vaultize",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜"
      ],
      [
        "37",
        "SOC",
        "SIEM",
        "Central monitoring and correlation",
        "Logs and events",
        "SIEM",
        "Splunk, Google Chronicle, ArcSight",
        "✅",
        "⬜",
        "✅",
        "⬜",
        "⬜",
        "⬜"
      ],
      [
        "38",
        "SOC",
        "UEBA",
        "Insider threat detection",
        "Users and entities",
        "UEBA",
        "Gurucul, Innspark",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜",
        "⬜"
      ],
      [
        "39",
        "SOC",
        "SOAR",
        "Automated incident response",
        "IR processes",
        "SOAR",
        "Chronicle SOAR, Splunk SOAR, OpenText SOAR",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜",
        "⬜"
      ],
      [
        "40",
        "SOC",
        "Backup Security Monitoring",
        "Detect ransomware indicators in backups",
        "Backup data",
        "Backup Analytics",
        "Rubrik / Cohesity",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜"
      ],
      [
        "41",
        "SOC",
        "Digital Forensics",
        "Evidence acquisition and investigation",
        "Incidents",
        "DFIR",
        "OpenText EnCase, KapurGaurai",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜"
      ],
      [
        "42",
        "Resilience",
        "Immutable Backups",
        "WORM and air-gapped backups",
        "Data availability",
        "Cyber Resilient Backup",
        "Rubrik / Cohesity",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "43",
        "Resilience",
        "Ransomware Recovery",
        "Clean and prioritized restore",
        "Plant continuity",
        "Cyber Recovery",
        "Rubrik / Cohesity",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "44",
        "Resilience",
        "Recovery Drills & Validation",
        "Regular restore testing with evidence",
        "Audit readiness",
        "Recovery Validation",
        "Rubrik / Cohesity + Whitehats",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "45",
        "Resilience",
        "Backup to SOC Integration",
        "Backup alerts into SOC",
        "Detection",
        "SOC Integration",
        "Rubrik / Cohesity → SIEM",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜"
      ]
    ],
    "frameworks": [
      "CERT-In",
      "DPDP",
      "ISO 27001",
      "GxP (GMP/GCP/GLP)",
      "NCIIPC",
      "NIST / ISA 62443 (OT)"
    ],
    "compliance": [
      {
        "name": "CERT-In",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "DPDP",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "ISO 27001",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "GxP (GMP/GCP/GLP)",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "NCIIPC",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "NIST / ISA 62443 (OT)",
        "desc": "Mapped in verified iValue CoE control matrix"
      }
    ],
    "controls": [
      {
        "id": "1",
        "name": "Cybersecurity Governance",
        "desc": "Enterprise cyber governance aligned with Quality & IT"
      },
      {
        "id": "2",
        "name": "GxP IT Controls (CSV / Annex 11)",
        "desc": "Validated systems, audit trails, electronic records"
      },
      {
        "id": "3",
        "name": "Data Integrity (ALCOA+)",
        "desc": "Integrity of lab and manufacturing data"
      },
      {
        "id": "4",
        "name": "Third-Party Risk Management",
        "desc": "CROs, CMOs, OEMs, suppliers"
      },
      {
        "id": "5",
        "name": "Incident Response Governance",
        "desc": "IR policy, escalation and communications"
      },
      {
        "id": "6",
        "name": "Backup & Recovery Governance (GxP)",
        "desc": "Backup validation, restore approval and audit evidence"
      },
      {
        "id": "7",
        "name": "Identity Governance (IGA)",
        "desc": "Joiner/Mover/Leaver and access reviews"
      },
      {
        "id": "8",
        "name": "Workforce IAM / SSO",
        "desc": "Unified access to R&D, ERP and MES"
      },
      {
        "id": "9",
        "name": "Privileged Access Management",
        "desc": "Admin and engineer access control"
      },
      {
        "id": "10",
        "name": "MFA / Strong Authentication",
        "desc": "Secure lab and plant access"
      },
      {
        "id": "11",
        "name": "Vendor Remote Access",
        "desc": "OEM and integrator access"
      },
      {
        "id": "12",
        "name": "Identity Threat Detection",
        "desc": "Detect AD-based identity attacks"
      },
      {
        "id": "13",
        "name": "Endpoint Protection (EPP/EDR)",
        "desc": "Malware and ransomware defense"
      },
      {
        "id": "14",
        "name": "Lab System Hardening",
        "desc": "HPLC, LIMS and ELN endpoints"
      },
      {
        "id": "15",
        "name": "Patch Management (Validated)",
        "desc": "Controlled patching of regulated endpoints"
      },
      {
        "id": "16",
        "name": "Device Control",
        "desc": "USB and instrument interface control"
      },
      {
        "id": "17",
        "name": "Email Security & BEC",
        "desc": "Phishing and financial fraud protection"
      },
      {
        "id": "18",
        "name": "Network Segmentation",
        "desc": "IT–OT–Lab segregation"
      },
      {
        "id": "19",
        "name": "Purdue Model Alignment",
        "desc": "L0–L5 manufacturing architecture"
      },
      {
        "id": "20",
        "name": "Industrial Firewalling",
        "desc": "Protocol-aware firewalls"
      },
      {
        "id": "21",
        "name": "OT Network Monitoring",
        "desc": "Passive ICS visibility"
      },
      {
        "id": "22",
        "name": "Secure Remote Engineering Access",
        "desc": "Engineer and vendor access"
      },
      {
        "id": "23",
        "name": "PLC Logic Change Detection",
        "desc": "Detect unauthorized logic changes"
      },
      {
        "id": "24",
        "name": "Data Diode",
        "desc": "One-way plant to SOC data flow"
      },
      {
        "id": "25",
        "name": "Secure SDLC",
        "desc": "Secure development lifecycle"
      },
      {
        "id": "26",
        "name": "SAST / DAST",
        "desc": "Application vulnerability testing"
      },
      {
        "id": "27",
        "name": "API Security",
        "desc": "Secure internal and external APIs"
      },
      {
        "id": "28",
        "name": "Web Application Firewall",
        "desc": "Protect portals and clinical apps"
      },
      {
        "id": "29",
        "name": "SBOM",
        "desc": "Software supply chain visibility"
      },
      {
        "id": "30",
        "name": "Data Classification",
        "desc": "Identify IP, PII and clinical data"
      },
      {
        "id": "31",
        "name": "Data Loss Prevention",
        "desc": "Prevent IP leakage"
      },
      {
        "id": "32",
        "name": "Encryption & Key Management",
        "desc": "Encrypt research and plant data"
      },
      {
        "id": "33",
        "name": "Database Security",
        "desc": "Database activity monitoring and hardening"
      },
      {
        "id": "34",
        "name": "Operational Data Retention",
        "desc": "Policy-based retention across backups"
      },
      {
        "id": "35",
        "name": "Defensible Deletion / Legal Hold",
        "desc": "Evidence-backed deletion and legal holds"
      },
      {
        "id": "36",
        "name": "Digital Rights Management",
        "desc": "Controlled document sharing"
      },
      {
        "id": "37",
        "name": "SIEM",
        "desc": "Central monitoring and correlation"
      },
      {
        "id": "38",
        "name": "UEBA",
        "desc": "Insider threat detection"
      },
      {
        "id": "39",
        "name": "SOAR",
        "desc": "Automated incident response"
      },
      {
        "id": "40",
        "name": "Backup Security Monitoring",
        "desc": "Detect ransomware indicators in backups"
      },
      {
        "id": "41",
        "name": "Digital Forensics",
        "desc": "Evidence acquisition and investigation"
      },
      {
        "id": "42",
        "name": "Immutable Backups",
        "desc": "WORM and air-gapped backups"
      },
      {
        "id": "43",
        "name": "Ransomware Recovery",
        "desc": "Clean and prioritized restore"
      },
      {
        "id": "44",
        "name": "Recovery Drills & Validation",
        "desc": "Regular restore testing with evidence"
      },
      {
        "id": "45",
        "name": "Backup to SOC Integration",
        "desc": "Backup alerts into SOC"
      }
    ],
    "oemEntriesCount": 33,
    "relatedCalculators": [
      {
        "label": "DPDP Act & DSPM Calculator",
        "href": "/calculator/dpdp",
        "relatesTo": "Forcepoint, Netskope, Thales — clinical data privacy, ALCOA+ integrity & DPDP 2023"
      },
      {
        "label": "PAM ROI & Machine Secrets Calculator",
        "href": "/calculator/pam",
        "relatesTo": "CyberArk, Entrust, OpenText — GxP laboratory & regulated system access control"
      }
    ],
    "relatedMultipliers": [
      {
        "label": "Pharma Revenue Multiplier",
        "href": "/multiplier/pharmamultiplier",
        "relatesTo": "GxP, ISO 27001, R&D IP & OT lab protection for life sciences"
      },
      {
        "label": "Data Security Revenue Multiplier",
        "href": "/multiplier/datasecuritymultiplier",
        "relatesTo": "Sensitive clinical & formulation IP protection"
      }
    ]
  },
  "DigitalNativesControls": {
    "slug": "DigitalNativesControls",
    "shortTitle": "Digital Natives",
    "title": "Digital Natives Upsell Stack with Controls",
    "category": "Vertical Industry Stack",
    "overview": "Digital Natives Security Controls Aligned with Industry Standards",
    "note": "",
    "columns": [
      "#",
      "Domain",
      "Control Area",
      "Control Description",
      "What it Secures",
      "Technology Category",
      "iValue OEM / Tools",
      "CERT-In",
      "DPDP",
      "ISO 27001",
      "PCI DSS 4.0",
      "NIST"
    ],
    "rows": [
      [
        "1",
        "Governance",
        "Cybersecurity Governance",
        "Product-aligned cyber governance",
        "Enterprise posture",
        "GRC",
        "Whitehats",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "2",
        "Governance",
        "Secure Engineering Policy",
        "Security embedded in SDLC",
        "Product security",
        "SSDLC",
        "OpenText Fortify, Digital.ai",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "3",
        "Governance",
        "Third-Party Risk",
        "Partners, PSPs, SaaS",
        "Supply chain",
        "TPRM",
        "Whitehats, RSA",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "4",
        "Governance",
        "Security Awareness",
        "Dev, SRE, Ops training",
        "Human risk",
        "Awareness",
        "Progist",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "5",
        "Identity",
        "CIAM",
        "Customer login & step-up auth",
        "Customer identities",
        "CIAM",
        "RSA",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "6",
        "Identity",
        "Risk-Based Authentication",
        "Behavior & device-based auth",
        "Account takeover",
        "Adaptive Auth",
        "RSA",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "7",
        "Identity",
        "Workforce IAM",
        "SSO for engineers & ops",
        "Internal access",
        "IAM",
        "RSA",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "8",
        "Identity",
        "Privileged Access Management",
        "Admin & prod access",
        "Privileged IDs",
        "PAM",
        "CyberArk",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "9",
        "Identity",
        "Phishing-Resistant MFA",
        "Strong admin authentication",
        "Auth layer",
        "MFA",
        "Yubico",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "10",
        "Identity",
        "Identity Threat Detection",
        "Detect identity-based attacks",
        "Identity layer",
        "ITDR",
        "Tenable.AD",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "11",
        "Application",
        "Secure SDLC",
        "DevSecOps pipelines",
        "Source code",
        "SSDLC",
        "OpenText Fortify, Digital.ai",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "12",
        "Application",
        "SAST / DAST",
        "Continuous app testing",
        "Apps",
        "AppSec",
        "OpenText Fortify",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "13",
        "Application",
        "API Security",
        "API abuse protection",
        "APIs",
        "API Security",
        "Imperva, Levo",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "14",
        "Application",
        "Web Application Firewall",
        "L7 attack protection",
        "Customer apps",
        "WAF",
        "Thales Imperva",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅"
      ],
      [
        "15",
        "Application",
        "Mobile App Security",
        "Android / iOS testing",
        "Mobile apps",
        "MAST",
        "OpenText Fortify",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "16",
        "Application",
        "SBOM",
        "Dependency visibility",
        "Software supply chain",
        "SBOM",
        "OpenText Fortify",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "17",
        "Cloud",
        "Cloud Security Posture Mgmt",
        "Misconfig detection",
        "Cloud infra",
        "CSPM",
        "Netskope",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "18",
        "Cloud",
        "Workload Protection",
        "Runtime workload defense",
        "VMs & containers",
        "CWPP",
        "SentinelOne",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "19",
        "Cloud",
        "Container Security",
        "Image & runtime security",
        "Kubernetes",
        "CNAPP",
        "SentinelOne",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "20",
        "Cloud",
        "Secrets Management",
        "API keys & tokens",
        "Credentials",
        "Secrets Mgmt",
        "CyberArk",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "21",
        "Cloud",
        "SASE",
        "Secure access & traffic",
        "Users & traffic",
        "SASE",
        "Netskope",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "22",
        "Cloud",
        "CASB",
        "SaaS governance",
        "SaaS apps",
        "CASB",
        "Netskope",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "23",
        "Data",
        "Data Classification",
        "Identify PII",
        "Customer data",
        "Classification",
        "Forcepoint",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "24",
        "Data",
        "Data Loss Prevention",
        "Prevent exfiltration",
        "PII & IP",
        "DLP",
        "Forcepoint",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "25",
        "Data",
        "Encryption & Key Management",
        "Tokenization & crypto",
        "Sensitive data",
        "Crypto/HSM",
        "Thales",
        "⬜",
        "✅",
        "✅",
        "✅",
        "⬜"
      ],
      [
        "26",
        "Data",
        "Database Security",
        "DB hardening & monitoring",
        "Transaction DBs",
        "DB Security",
        "Imperva SecureSphere",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "27",
        "Endpoint",
        "Endpoint Detection & Response",
        "Dev & ops endpoint protection",
        "Workstations",
        "EDR",
        "SentinelOne",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "28",
        "Endpoint",
        "Browser Isolation",
        "Malicious web protection",
        "Browsers",
        "RBI",
        "Netskope RBI",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜"
      ],
      [
        "29",
        "Endpoint",
        "Device Control",
        "USB & peripheral control",
        "IP",
        "Device Control",
        "Forcepoint",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "30",
        "AI Security",
        "Prompt Injection Protection",
        "Prevent LLM abuse",
        "AI interfaces",
        "AI Security",
        "Lakera",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜"
      ],
      [
        "31",
        "AI Security",
        "LLM Data Leakage Control",
        "Prevent sensitive data exposure",
        "AI outputs",
        "AI DLP",
        "SentinelOne Prompt Security",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜"
      ],
      [
        "32",
        "AI Security",
        "AI API Abuse Detection",
        "Detect automation abuse",
        "AI services",
        "API Security",
        "Imperva",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜"
      ],
      [
        "33",
        "SOC",
        "SIEM",
        "Central detection & visibility",
        "Events",
        "SIEM",
        "Splunk, Google Chronicle",
        "✅",
        "⬜",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "34",
        "SOC",
        "UEBA",
        "Fraud & insider anomalies",
        "Users",
        "UEBA",
        "Gurucul",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "35",
        "SOC",
        "SOAR",
        "Automated response",
        "IR",
        "SOAR",
        "Chronicle SOAR, Splunk SOAR",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "36",
        "SOC",
        "External Attack Surface Mgmt",
        "Internet exposure monitoring",
        "Brand & assets",
        "EASM",
        "CloudSEK",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜"
      ],
      [
        "37",
        "Resilience",
        "Immutable Backups",
        "Ransomware-safe backups",
        "Data",
        "Cyber Recovery",
        "Rubrik / Cohesity",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "38",
        "Resilience",
        "Recovery Drills",
        "Restore testing & evidence",
        "Availability",
        "DR",
        "Rubrik / Cohesity",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜"
      ]
    ],
    "frameworks": [
      "CERT-In",
      "DPDP",
      "ISO 27001",
      "PCI DSS 4.0",
      "NIST"
    ],
    "compliance": [
      {
        "name": "CERT-In",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "DPDP",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "ISO 27001",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "PCI DSS 4.0",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "NIST",
        "desc": "Mapped in verified iValue CoE control matrix"
      }
    ],
    "controls": [
      {
        "id": "1",
        "name": "Cybersecurity Governance",
        "desc": "Product-aligned cyber governance"
      },
      {
        "id": "2",
        "name": "Secure Engineering Policy",
        "desc": "Security embedded in SDLC"
      },
      {
        "id": "3",
        "name": "Third-Party Risk",
        "desc": "Partners, PSPs, SaaS"
      },
      {
        "id": "4",
        "name": "Security Awareness",
        "desc": "Dev, SRE, Ops training"
      },
      {
        "id": "5",
        "name": "CIAM",
        "desc": "Customer login & step-up auth"
      },
      {
        "id": "6",
        "name": "Risk-Based Authentication",
        "desc": "Behavior & device-based auth"
      },
      {
        "id": "7",
        "name": "Workforce IAM",
        "desc": "SSO for engineers & ops"
      },
      {
        "id": "8",
        "name": "Privileged Access Management",
        "desc": "Admin & prod access"
      },
      {
        "id": "9",
        "name": "Phishing-Resistant MFA",
        "desc": "Strong admin authentication"
      },
      {
        "id": "10",
        "name": "Identity Threat Detection",
        "desc": "Detect identity-based attacks"
      },
      {
        "id": "11",
        "name": "Secure SDLC",
        "desc": "DevSecOps pipelines"
      },
      {
        "id": "12",
        "name": "SAST / DAST",
        "desc": "Continuous app testing"
      },
      {
        "id": "13",
        "name": "API Security",
        "desc": "API abuse protection"
      },
      {
        "id": "14",
        "name": "Web Application Firewall",
        "desc": "L7 attack protection"
      },
      {
        "id": "15",
        "name": "Mobile App Security",
        "desc": "Android / iOS testing"
      },
      {
        "id": "16",
        "name": "SBOM",
        "desc": "Dependency visibility"
      },
      {
        "id": "17",
        "name": "Cloud Security Posture Mgmt",
        "desc": "Misconfig detection"
      },
      {
        "id": "18",
        "name": "Workload Protection",
        "desc": "Runtime workload defense"
      },
      {
        "id": "19",
        "name": "Container Security",
        "desc": "Image & runtime security"
      },
      {
        "id": "20",
        "name": "Secrets Management",
        "desc": "API keys & tokens"
      },
      {
        "id": "21",
        "name": "SASE",
        "desc": "Secure access & traffic"
      },
      {
        "id": "22",
        "name": "CASB",
        "desc": "SaaS governance"
      },
      {
        "id": "23",
        "name": "Data Classification",
        "desc": "Identify PII"
      },
      {
        "id": "24",
        "name": "Data Loss Prevention",
        "desc": "Prevent exfiltration"
      },
      {
        "id": "25",
        "name": "Encryption & Key Management",
        "desc": "Tokenization & crypto"
      },
      {
        "id": "26",
        "name": "Database Security",
        "desc": "DB hardening & monitoring"
      },
      {
        "id": "27",
        "name": "Endpoint Detection & Response",
        "desc": "Dev & ops endpoint protection"
      },
      {
        "id": "28",
        "name": "Browser Isolation",
        "desc": "Malicious web protection"
      },
      {
        "id": "29",
        "name": "Device Control",
        "desc": "USB & peripheral control"
      },
      {
        "id": "30",
        "name": "Prompt Injection Protection",
        "desc": "Prevent LLM abuse"
      },
      {
        "id": "31",
        "name": "LLM Data Leakage Control",
        "desc": "Prevent sensitive data exposure"
      },
      {
        "id": "32",
        "name": "AI API Abuse Detection",
        "desc": "Detect automation abuse"
      },
      {
        "id": "33",
        "name": "SIEM",
        "desc": "Central detection & visibility"
      },
      {
        "id": "34",
        "name": "UEBA",
        "desc": "Fraud & insider anomalies"
      },
      {
        "id": "35",
        "name": "SOAR",
        "desc": "Automated response"
      },
      {
        "id": "36",
        "name": "External Attack Surface Mgmt",
        "desc": "Internet exposure monitoring"
      },
      {
        "id": "37",
        "name": "Immutable Backups",
        "desc": "Ransomware-safe backups"
      },
      {
        "id": "38",
        "name": "Recovery Drills",
        "desc": "Restore testing & evidence"
      }
    ],
    "oemEntriesCount": 25,
    "relatedCalculators": [
      {
        "label": "CNAPP & Cloud Observability Calculator",
        "href": "/calculator/cnapp",
        "relatesTo": "Datadog, Check Point CloudGuard, OpenText Fortify, Confluent — cloud-native & K8s observability"
      },
      {
        "label": "ZTNA / SASE Consolidation Calculator",
        "href": "/calculator/ztna",
        "relatesTo": "Cloudflare, Netskope, RSA — cloud-first developer & SaaS zero-trust access"
      }
    ],
    "relatedMultipliers": [
      {
        "label": "Digital Natives Revenue Multiplier",
        "href": "/multiplier/digitalnativesmultiplier",
        "relatesTo": "Product-aligned SSDLC, CIAM, cloud security & PCI DSS 4.0 growth"
      },
      {
        "label": "AppSec Revenue Multiplier",
        "href": "/multiplier/appsecmultiplier",
        "relatesTo": "Shift-left CI/CD security & API runtime protection"
      }
    ]
  },
  "FintechControls": {
    "slug": "FintechControls",
    "shortTitle": "Fintech",
    "title": "Fintech Upsell Stack with Controls",
    "category": "Vertical Industry Stack",
    "overview": "Fintech Security Controls Aligned with Industry Standards",
    "note": "",
    "columns": [
      "#",
      "Domain",
      "Control Area",
      "Control Description",
      "What it Secures",
      "Technology Category",
      "iValue OEM / Tools",
      "CERT-In",
      "DPDP",
      "ISO 27001",
      "PCI DSS 4.0",
      "RBI"
    ],
    "rows": [
      [
        "1",
        "Governance",
        "Risk Assessment",
        "Product & transaction risk mapping",
        "Platform risk",
        "Risk Mgmt",
        "Whitehats",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "2",
        "Governance",
        "Third-Party Risk",
        "PSPs, banks, SaaS, APIs",
        "Supply chain",
        "TPRM",
        "Whitehats, RSA",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "3",
        "Governance",
        "Security Awareness",
        "Dev, Ops, Fraud, Support",
        "Human risk",
        "Awareness",
        "Progist",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "4",
        "Identity",
        "CIAM",
        "Customer onboarding & login",
        "Customer identities",
        "CIAM",
        "RSA",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "5",
        "Identity",
        "Risk-Based Authentication",
        "Behavior & device-based auth",
        "ATO prevention",
        "Adaptive Auth",
        "RSA",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "6",
        "Identity",
        "Workforce IAM",
        "SSO for internal teams",
        "Internal access",
        "IAM",
        "RSA",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "7",
        "Identity",
        "Privileged Access Management",
        "Admin & prod access",
        "Privileged IDs",
        "PAM",
        "CyberArk",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "8",
        "Identity",
        "Phishing-Resistant MFA",
        "Secure admin access",
        "Authentication",
        "MFA",
        "Yubico",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "9",
        "Identity",
        "Identity Threat Detection",
        "Detect AD-based attacks",
        "Identity layer",
        "ITDR",
        "Tenable.AD",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "10",
        "Application",
        "Secure SDLC",
        "DevSecOps pipelines",
        "Source code",
        "SSDLC",
        "OpenText Fortify, Digital.ai",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "11",
        "Application",
        "SAST / DAST",
        "Continuous app testing",
        "Apps",
        "AppSec",
        "OpenText Fortify",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "12",
        "Application",
        "API Security",
        "API abuse & bot protection",
        "APIs",
        "API Security",
        "Imperva, Levo",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "✅"
      ],
      [
        "13",
        "Application",
        "Web Application Firewall",
        "L7 attack & bot protection",
        "Web apps",
        "WAF",
        "Thales Imperva",
        "⬜",
        "⬜",
        "✅",
        "✅",
        "✅"
      ],
      [
        "14",
        "Application",
        "Mobile App Security",
        "Android / iOS testing",
        "Mobile apps",
        "MAST",
        "OpenText Fortify",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "15",
        "Application",
        "SBOM",
        "Dependency visibility",
        "Supply chain",
        "SBOM",
        "OpenText Fortify",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "16",
        "Cloud",
        "CSPM",
        "Cloud misconfiguration detection",
        "Cloud infra",
        "CSPM",
        "Netskope",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "17",
        "Cloud",
        "CWPP",
        "Runtime workload protection",
        "VMs / containers",
        "CWPP",
        "SentinelOne",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "18",
        "Cloud",
        "Container Security",
        "Image & runtime security",
        "Kubernetes",
        "CNAPP",
        "SentinelOne",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "19",
        "Cloud",
        "Secrets Management",
        "API keys & credentials",
        "Secrets",
        "Secrets Mgmt",
        "CyberArk",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "20",
        "Cloud",
        "SASE",
        "Secure access & traffic",
        "Users & services",
        "SASE",
        "Netskope",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "21",
        "Cloud",
        "CASB",
        "SaaS governance",
        "SaaS apps",
        "CASB",
        "Netskope",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "22",
        "Data",
        "Data Classification",
        "Identify PII & financial data",
        "Customer data",
        "Classification",
        "Forcepoint",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "23",
        "Data",
        "Data Loss Prevention",
        "Prevent data exfiltration",
        "PII & IP",
        "DLP",
        "Forcepoint",
        "⬜",
        "✅",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "24",
        "Data",
        "Encryption & HSM",
        "Tokenization & crypto",
        "PAN / secrets",
        "Crypto / HSM",
        "Thales",
        "⬜",
        "✅",
        "✅",
        "✅",
        "✅"
      ],
      [
        "25",
        "Data",
        "Database Security",
        "DB activity & hardening",
        "Transaction DBs",
        "DB Security",
        "Imperva SecureSphere",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "26",
        "Data",
        "Digital Rights Management",
        "Secure sensitive docs",
        "Reports & exports",
        "DRM",
        "Vaultize",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜"
      ],
      [
        "27",
        "Endpoint",
        "Endpoint Detection & Response",
        "Dev & ops endpoint security",
        "Workstations",
        "EDR",
        "SentinelOne",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "28",
        "Endpoint",
        "Browser Isolation",
        "Malicious web protection",
        "Browsers",
        "RBI",
        "Netskope RBI",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜"
      ],
      [
        "29",
        "Endpoint",
        "Device Control",
        "USB & peripheral control",
        "IP",
        "Device Control",
        "Forcepoint",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "30",
        "AI Security",
        "Prompt Injection Protection",
        "LLM abuse prevention",
        "AI interfaces",
        "AI Security",
        "Lakera",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜"
      ],
      [
        "31",
        "AI Security",
        "LLM Data Leakage Control",
        "Prevent sensitive output",
        "AI responses",
        "AI DLP",
        "SentinelOne Prompt Security",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜"
      ],
      [
        "32",
        "Fraud",
        "Behavioural Analytics",
        "Fraud & abuse anomalies",
        "Transactions",
        "UEBA",
        "Gurucul",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜"
      ],
      [
        "33",
        "SOC",
        "SIEM",
        "Central detection & visibility",
        "Events",
        "SIEM",
        "Splunk, Google Chronicle",
        "✅",
        "⬜",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "34",
        "SOC",
        "SOAR",
        "Automated response",
        "IR workflows",
        "SOAR",
        "Chronicle SOAR, Splunk SOAR",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "35",
        "SOC",
        "External ASM",
        "Internet exposure monitoring",
        "Digital assets",
        "EASM",
        "CloudSEK",
        "⬜",
        "⬜",
        "⬜",
        "⬜",
        "⬜"
      ],
      [
        "36",
        "Resilience",
        "Immutable Backups",
        "Ransomware-safe backups",
        "Data",
        "Cyber Recovery",
        "Rubrik / Cohesity",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜"
      ],
      [
        "37",
        "Resilience",
        "Recovery Drills",
        "Restore testing & evidence",
        "Availability",
        "DR",
        "Rubrik / Cohesity",
        "⬜",
        "⬜",
        "✅",
        "⬜",
        "⬜"
      ]
    ],
    "frameworks": [
      "CERT-In",
      "DPDP",
      "ISO 27001",
      "PCI DSS 4.0",
      "RBI"
    ],
    "compliance": [
      {
        "name": "CERT-In",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "DPDP",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "ISO 27001",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "PCI DSS 4.0",
        "desc": "Mapped in verified iValue CoE control matrix"
      },
      {
        "name": "RBI",
        "desc": "Mapped in verified iValue CoE control matrix"
      }
    ],
    "controls": [
      {
        "id": "1",
        "name": "Risk Assessment",
        "desc": "Product & transaction risk mapping"
      },
      {
        "id": "2",
        "name": "Third-Party Risk",
        "desc": "PSPs, banks, SaaS, APIs"
      },
      {
        "id": "3",
        "name": "Security Awareness",
        "desc": "Dev, Ops, Fraud, Support"
      },
      {
        "id": "4",
        "name": "CIAM",
        "desc": "Customer onboarding & login"
      },
      {
        "id": "5",
        "name": "Risk-Based Authentication",
        "desc": "Behavior & device-based auth"
      },
      {
        "id": "6",
        "name": "Workforce IAM",
        "desc": "SSO for internal teams"
      },
      {
        "id": "7",
        "name": "Privileged Access Management",
        "desc": "Admin & prod access"
      },
      {
        "id": "8",
        "name": "Phishing-Resistant MFA",
        "desc": "Secure admin access"
      },
      {
        "id": "9",
        "name": "Identity Threat Detection",
        "desc": "Detect AD-based attacks"
      },
      {
        "id": "10",
        "name": "Secure SDLC",
        "desc": "DevSecOps pipelines"
      },
      {
        "id": "11",
        "name": "SAST / DAST",
        "desc": "Continuous app testing"
      },
      {
        "id": "12",
        "name": "API Security",
        "desc": "API abuse & bot protection"
      },
      {
        "id": "13",
        "name": "Web Application Firewall",
        "desc": "L7 attack & bot protection"
      },
      {
        "id": "14",
        "name": "Mobile App Security",
        "desc": "Android / iOS testing"
      },
      {
        "id": "15",
        "name": "SBOM",
        "desc": "Dependency visibility"
      },
      {
        "id": "16",
        "name": "CSPM",
        "desc": "Cloud misconfiguration detection"
      },
      {
        "id": "17",
        "name": "CWPP",
        "desc": "Runtime workload protection"
      },
      {
        "id": "18",
        "name": "Container Security",
        "desc": "Image & runtime security"
      },
      {
        "id": "19",
        "name": "Secrets Management",
        "desc": "API keys & credentials"
      },
      {
        "id": "20",
        "name": "SASE",
        "desc": "Secure access & traffic"
      },
      {
        "id": "21",
        "name": "CASB",
        "desc": "SaaS governance"
      },
      {
        "id": "22",
        "name": "Data Classification",
        "desc": "Identify PII & financial data"
      },
      {
        "id": "23",
        "name": "Data Loss Prevention",
        "desc": "Prevent data exfiltration"
      },
      {
        "id": "24",
        "name": "Encryption & HSM",
        "desc": "Tokenization & crypto"
      },
      {
        "id": "25",
        "name": "Database Security",
        "desc": "DB activity & hardening"
      },
      {
        "id": "26",
        "name": "Digital Rights Management",
        "desc": "Secure sensitive docs"
      },
      {
        "id": "27",
        "name": "Endpoint Detection & Response",
        "desc": "Dev & ops endpoint security"
      },
      {
        "id": "28",
        "name": "Browser Isolation",
        "desc": "Malicious web protection"
      },
      {
        "id": "29",
        "name": "Device Control",
        "desc": "USB & peripheral control"
      },
      {
        "id": "30",
        "name": "Prompt Injection Protection",
        "desc": "LLM abuse prevention"
      },
      {
        "id": "31",
        "name": "LLM Data Leakage Control",
        "desc": "Prevent sensitive output"
      },
      {
        "id": "32",
        "name": "Behavioural Analytics",
        "desc": "Fraud & abuse anomalies"
      },
      {
        "id": "33",
        "name": "SIEM",
        "desc": "Central detection & visibility"
      },
      {
        "id": "34",
        "name": "SOAR",
        "desc": "Automated response"
      },
      {
        "id": "35",
        "name": "External ASM",
        "desc": "Internet exposure monitoring"
      },
      {
        "id": "36",
        "name": "Immutable Backups",
        "desc": "Ransomware-safe backups"
      },
      {
        "id": "37",
        "name": "Recovery Drills",
        "desc": "Restore testing & evidence"
      }
    ],
    "oemEntriesCount": 25,
    "relatedCalculators": [
      {
        "label": "DPDP Act & DSPM Calculator",
        "href": "/calculator/dpdp",
        "relatesTo": "Forcepoint, Thales, Netskope — RBI & DPDP 2023 financial consumer data compliance"
      },
      {
        "label": "PAM ROI & Machine Secrets Calculator",
        "href": "/calculator/pam",
        "relatesTo": "CyberArk, RSA, Entrust — high-frequency payment APIs & privileged secrets vaulting"
      }
    ],
    "relatedMultipliers": [
      {
        "label": "Fintech Revenue Multiplier",
        "href": "/multiplier/fintechmultiplier",
        "relatesTo": "PCI DSS 4.0, RBI digital payments, CIAM & fraud defense stacks"
      },
      {
        "label": "Data Security Revenue Multiplier",
        "href": "/multiplier/datasecuritymultiplier",
        "relatesTo": "Tokenization, encryption & cardholder data protection"
      }
    ]
  }
};

export const TECHNOLOGY_STACK_SLUGS = [
  "scoControls",
  "iamControls",
  "endpointControls",
  "cloudSecurityControls",
  "applicationSecurity"
];

export const VERTICAL_STACK_SLUGS = [
  "BFSIControls",
  "Manufacturingcontrols",
  "EnergyPowerControls",
  "InsuranceControls",
  "EnterpriseControls",
  "PharmaControls",
  "DigitalNativesControls",
  "FintechControls"
];

export default stackControlsData;
