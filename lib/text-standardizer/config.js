/**
 * Text Standardizer – Configuration, Presets, Limits, Samples & Normalization.
 * Ported from overviewapi.php Section 1.
 */

export const TEXT_STD_VERSION = "1.0.0";
export const TEXT_STD_DEFAULT_PRESET = "ivalue-corp";
export const TEXT_STD_RESET_PRESET = "company-default";
export const TEXT_STD_OEM_IMAGE_BASE_URL = "https://storage.googleapis.com/cdn.ivaluetv.com/oem/";

// ported from oemwx_cfg
export function textStdCfg(key) {
  const env = (name, def) => {
    const v = process.env[name];
    return v === undefined || v === "" ? def : v;
  };
  const cfg = {
    max_upload_bytes: Number(env("OEMWX_MAX_UPLOAD_BYTES", 15 * 1024 * 1024)),
    max_request_bytes: Number(env("OEMWX_MAX_REQUEST_BYTES", 35 * 1024 * 1024)),
    max_fetch_bytes: Number(env("OEMWX_MAX_FETCH_BYTES", 5 * 1024 * 1024)),
    max_remote_images: Number(env("OEMWX_MAX_REMOTE_IMAGES", 25)),
    max_docx_unzipped: Number(env("OEMWX_MAX_DOCX_UNZIPPED", 150 * 1024 * 1024)),
    max_pdf_pages: Number(env("OEMWX_MAX_PDF_PAGES", 80)),
    http_proxy: String(env("OEMWX_HTTP_PROXY", "")),
    ca_bundle: String(env("OEMWX_CA_BUNDLE", "")),
    allowed_ports: [80, 443],
    loopback: ["127.0.0.1", "::1"],
  };
  return cfg[key] ?? null;
}

// ported from oemwx_presets
export function textStdPresets() {
  return [
    {
      id: "company-default",
      name: "Company Standard",
      version: "v1.0",
      description: "Standard corporate document layout with clean typography.",
      fontFamily: "Arial",
      lineHeight: 1.5,
      paragraphSpacing: 8,
      title: { size: 20, weight: 700, spaceBefore: 0, spaceAfter: 12 },
      h1: { size: 16, weight: 700, spaceBefore: 16, spaceAfter: 6 },
      h2: { size: 14, weight: 700, spaceBefore: 12, spaceAfter: 4 },
      h3: { size: 13, weight: 700, spaceBefore: 10, spaceAfter: 4 },
      body: { size: 11, weight: 400 },
      list: { size: 11, weight: 400 },
      table: { size: 10, weight: 400 },
      textColor: "#ffffff",
    },
    {
      id: "ivalue-corp",
      name: "iValue Enterprise Standard",
      version: "v2.4",
      description:
        "Official enterprise palette with navy undertones, Calibri body, and refined spacing for client proposals.",
      fontFamily: "Calibri",
      lineHeight: 1.45,
      paragraphSpacing: 9,
      title: { size: 22, weight: 700, spaceBefore: 0, spaceAfter: 14 },
      h1: { size: 16, weight: 700, spaceBefore: 18, spaceAfter: 6 },
      h2: { size: 13.5, weight: 700, spaceBefore: 12, spaceAfter: 4 },
      h3: { size: 12, weight: 600, spaceBefore: 10, spaceAfter: 4 },
      body: { size: 11, weight: 400 },
      list: { size: 11, weight: 400 },
      table: { size: 10, weight: 400 },
      textColor: "#ffffff",
    },
    {
      id: "executive-proposal",
      name: "Executive RFP / Proposal",
      version: "v1.2",
      description:
        "Formal serif typography suited for high-stakes executive summaries, RFPs, and formal bids.",
      fontFamily: "Georgia",
      lineHeight: 1.6,
      paragraphSpacing: 10,
      title: { size: 24, weight: 700, spaceBefore: 0, spaceAfter: 16 },
      h1: { size: 17, weight: 700, spaceBefore: 20, spaceAfter: 8 },
      h2: { size: 14, weight: 700, spaceBefore: 14, spaceAfter: 6 },
      h3: { size: 12.5, weight: 600, spaceBefore: 10, spaceAfter: 4 },
      body: { size: 11.5, weight: 400 },
      list: { size: 11.5, weight: 400 },
      table: { size: 10.5, weight: 400 },
      textColor: "#ffffff",
    },
    {
      id: "modern-tech",
      name: "Modern Tech Standard",
      version: "v2.0",
      description:
        "Clean modern sans-serif designed for technical whitepapers and solution architectures.",
      fontFamily: "Segoe UI",
      lineHeight: 1.55,
      paragraphSpacing: 8,
      title: { size: 21, weight: 700, spaceBefore: 0, spaceAfter: 12 },
      h1: { size: 16, weight: 600, spaceBefore: 16, spaceAfter: 6 },
      h2: { size: 13.5, weight: 600, spaceBefore: 12, spaceAfter: 4 },
      h3: { size: 12, weight: 600, spaceBefore: 10, spaceAfter: 4 },
      body: { size: 10.5, weight: 400 },
      list: { size: 10.5, weight: 400 },
      table: { size: 10, weight: 400 },
      textColor: "#ffffff",
    },
  ];
}

// ported from oemwx_fonts
export function textStdFonts() {
  return [
    "Arial",
    "Calibri",
    "Helvetica",
    "Segoe UI",
    "Times New Roman",
    "Georgia",
    "Trebuchet MS",
    "Verdana",
  ];
}

// ported from oemwx_processing_steps
export function textStdProcessingSteps() {
  return [
    "Sanitizing raw vendor markup",
    "Analyzing document structure & hierarchy",
    "Aligning heading levels & title",
    "Normalizing bullet lists and tables",
    "Stripping vendor inline styles and rogue fonts",
    "Applying company formatting specification",
  ];
}

// ported from oemwx_limits
export function textStdLimits() {
  return {
    title: [12, 36],
    h1: [10, 28],
    h2: [10, 24],
    h3: [9, 20],
    body: [8, 18],
    lineHeight: [1, 2.5],
    paragraphSpacing: [0, 24],
  };
}

// ported from oemwx_samples
export function textStdSamples() {
  const dell = `<div style="font-family: Georgia; color: #1b5faa; font-size: 28px; font-weight: bold; margin-bottom: 4px">DELL TECHNOLOGIES</div>
<div style="font-family: Georgia; font-size: 12px; color: #7a7a7a">Product Brief &nbsp;|&nbsp; Storage Portfolio</div>
<div><br></div>
<div><br></div>
<div style="font-family: 'Times New Roman'; font-size: 22px; color: #0b3d75"><b>PowerStore</b></div>
<div><br></div>
<div style="font-family: Calibri; font-size: 15px; color: #404040">PowerStore is a modern data storage platform designed to help organizations simplify IT infrastructure, consolidate mixed workloads and support demanding enterprise applications. It combines a container-based architecture with flash-optimised storage in a single appliance.</div>
<div><br></div>
<div style="font-family: Arial; font-size: 18px; color: #c0392b; font-weight: bold; text-transform: uppercase">Key Features</div>
<div><br></div>
<div style="font-family: Calibri; font-size: 14px"><b>High Performance</b></div>
<div style="font-family: Calibri; font-size: 13px; color: #333333">PowerStore provides high-performance storage capabilities through an end-to-end NVMe design and inline data reduction, supporting transactional databases and analytics workloads without dedicated tuning.</div>
<div><br></div>
<div style="font-family: Calibri; font-size: 14px"><b>Scalability</b></div>
<div style="font-family: Calibri; font-size: 13px; color: #333333">Organizations can scale storage resources independently, adding capacity or appliances as requirements grow, with clustering across multiple systems.</div>
<div><br></div>
<div style="font-family: Calibri; font-size: 14px"><b>Data Efficiency</b></div>
<div style="font-family: Calibri; font-size: 13px; color: #333333">Built-in technologies including always-on deduplication and compression help optimize storage utilization while keeping a predictable performance profile.</div>
<div><br></div>
<div><br></div>
<div style="font-family: Arial; font-size: 18px; color: #c0392b; font-weight: bold; text-transform: uppercase">Use Cases</div>
<ul style="font-family: 'Trebuchet MS'; font-size: 13px; color: #2e2e2e">
  <li style="margin-bottom: 10px">&ndash; Virtualized environments</li>
  <li style="margin-bottom: 10px">&ndash; Database workloads</li>
  <li style="margin-bottom: 10px">&ndash; Cloud-native applications</li>
  <li style="margin-bottom: 10px">&ndash; Enterprise applications and file services</li>
</ul>
<div><br></div>
<div style="font-family: Arial; font-size: 18px; color: #c0392b; font-weight: bold">DEPLOYMENT OPTIONS</div>
<div style="font-family: Calibri; font-size: 13px; color: #333333">The platform is available in several appliance models. The table below summarises the entry configurations referenced in the OEM datasheet.</div>
<table style="font-family: Verdana; font-size: 12px; color: #444">
  <tr><th style="background:#dfe9f5">Model</th><th style="background:#dfe9f5">Form factor</th><th style="background:#dfe9f5">Typical workload</th></tr>
  <tr><td>PowerStore 500T</td><td>2U</td><td>Entry consolidation</td></tr>
  <tr><td>PowerStore 1200T</td><td>2U</td><td>Mixed enterprise workloads</td></tr>
  <tr><td>PowerStore 3200T</td><td>2U</td><td>Performance-intensive workloads</td></tr>
</table>
<div><br></div>
<div style="font-family: Arial; font-size: 18px; color: #c0392b; font-weight: bold">SECURITY</div>
<div style="font-family: Calibri; font-size: 13px; color: #333333">Data-at-rest encryption, multi-factor administrator access and role-based controls are included with the platform software licence.</div>
<div><br></div>
<div style="font-family: Georgia; font-size: 11px; color: #9a9a9a; font-style: italic">© Dell Technologies. Specifications subject to change. Provided for internal evaluation.</div>`;

  const cisco = `<div style="font-family: 'Century Gothic', Arial; color: #049fd9; font-size: 26px; font-weight: 800; letter-spacing: 1px">CISCO SYSTEMS</div>
<div style="font-family: 'Segoe UI'; font-size: 12px; color: #666666">Datasheet &nbsp;|&nbsp; Enterprise Switching Architecture</div>
<div><br></div>
<div style="font-family: 'Lucida Sans', Arial; font-size: 20px; color: #1a4472"><b>Catalyst 9300 Series Switches</b></div>
<div><br></div>
<div style="font-family: 'Courier New', monospace; font-size: 13px; color: #4b5563">The Cisco Catalyst 9300 Series is Cisco’s lead stackable enterprise access switching platform and is built for security, IoT, mobility, and cloud. They form the foundational building block for SD-Access, Cisco’s lead enterprise architecture.</div>
<div><br></div>
<div style="font-family: Impact, sans-serif; font-size: 17px; color: #d97706; text-decoration: underline">PLATFORM HIGHLIGHTS</div>
<div><br></div>
<div style="font-family: Tahoma; font-size: 13.5px; color: #111827"><b>High Density Stacking</b></div>
<div style="font-family: Tahoma; font-size: 12px; color: #4b5563">StackWise-480 technology provides stacking bandwidth of 480 Gbps with stateful switchover (SSO) architecture for industry-leading resiliency.</div>
<div><br></div>
<div style="font-family: Tahoma; font-size: 13.5px; color: #111827"><b>Converged IoT Capabilities</b></div>
<div style="font-family: Tahoma; font-size: 12px; color: #4b5563">Supports 90W Cisco UPOE+ and perpetual PoE capabilities to power advanced smart building infrastructure and WiFi 6/6E access points.</div>
<div><br></div>
<div style="font-family: Impact, sans-serif; font-size: 17px; color: #d97706">PORT SPECIFICATIONS</div>
<table style="font-family: Consolas, monospace; font-size: 11px; color: #1f2937">
  <tr style="background-color: #fee2e2"><th style="padding: 6px">SKU</th><th style="padding: 6px">Downlink Ports</th><th style="padding: 6px">Uplink Modularity</th><th style="padding: 6px">PoE Budget</th></tr>
  <tr><td style="padding: 6px">C9300-24T</td><td style="padding: 6px">24 Data ports</td><td style="padding: 6px">Modular Uplinks</td><td style="padding: 6px">N/A</td></tr>
  <tr><td style="padding: 6px">C9300-48P</td><td style="padding: 6px">48 PoE+ ports</td><td style="padding: 6px">Modular Uplinks</td><td style="padding: 6px">715W Default</td></tr>
  <tr><td style="padding: 6px">C9300-48UXM</td><td style="padding: 6px">48 mGig ports</td><td style="padding: 6px">Modular Uplinks</td><td style="padding: 6px">1100W Default</td></tr>
</table>
<div><br></div>
<div style="font-family: Impact, sans-serif; font-size: 17px; color: #d97706">NETWORK ADVANTAGE FEATURES</div>
<ul style="font-family: 'Comic Sans MS', cursive; font-size: 12px; color: #374151">
  <li>[x] Advanced BGP, OSPF, and IS-IS routing protocol support</li>
  <li>[x] Full flexible NetFlow for 360-degree traffic telemetry</li>
  <li>[x] Cisco DNA Center integration with automated zero-touch provisioning</li>
</ul>`;

  const palo = `<div style="font-family: 'Trebuchet MS'; color: #fa582d; font-size: 27px; font-weight: bold">PALO ALTO NETWORKS</div>
<div style="font-family: Arial; font-size: 11px; color: #888888">Next-Generation Security Platform &nbsp;|&nbsp; Enterprise Firewall</div>
<div><br></div>
<div style="font-family: Helvetica; font-size: 21px; color: #022b42"><b>PA-1400 Series Firewalls</b></div>
<div><br></div>
<div style="font-family: Verdana; font-size: 13px; color: #333333">Palo Alto Networks PA-1400 Series ML-Powered Next-Generation Firewalls enable enterprise branch offices and campus environments with zero trust network security and industry-leading threat prevention capabilities.</div>
<div><br></div>
<div style="font-family: 'Arial Black'; font-size: 15px; color: #0077b6">CORE CAPABILITIES</div>
<div><br></div>
<div style="font-family: 'Times New Roman'; font-size: 14px"><b>ML-Powered Threat Prevention</b></div>
<div style="font-family: Arial; font-size: 12px; color: #4f4f4f">Detects unknown and evasive command-and-control (C2) attacks inline using deep learning models operating directly on the firewall data plane.</div>
<div><br></div>
<div style="font-family: 'Times New Roman'; font-size: 14px"><b>App-ID Traffic Classification</b></div>
<div style="font-family: Arial; font-size: 12px; color: #4f4f4f">Identifies applications across all ports, protocols, and SSL encryption tunnels regardless of evasion tactics.</div>
<div><br></div>
<div style="font-family: 'Arial Black'; font-size: 15px; color: #0077b6">HARDWARE SPECIFICATIONS</div>
<table style="font-family: Tahoma; font-size: 11px; color: #222222; width: 100%">
  <tr style="background:#e0f2fe"><th>Performance Metric</th><th>PA-1410</th><th>PA-1420</th></tr>
  <tr><td>Firewall Throughput (App-ID)</td><td>9.5 Gbps</td><td>11.5 Gbps</td></tr>
  <tr><td>Threat Prevention Throughput</td><td>5.8 Gbps</td><td>7.2 Gbps</td></tr>
  <tr><td>IPsec VPN Throughput</td><td>5.0 Gbps</td><td>6.8 Gbps</td></tr>
  <tr><td>Max Concurrent Sessions</td><td>1,000,000</td><td>1,500,000</td></tr>
</table>
<div><br></div>
<div style="font-family: 'Arial Black'; font-size: 15px; color: #0077b6">SECURITY SUBSCRIPTIONS</div>
<ul style="font-family: Georgia; font-size: 13px; color: #2b2b2b">
  <li>-- Advanced Threat Prevention with inline exploit blocking</li>
  <li>-- Advanced WildFire cloud sandboxing with real-time verdicts</li>
  <li>-- Advanced URL Filtering with web security intelligence</li>
  <li>-- DNS Security for proactive domain reputation defense</li>
</ul>`;

  const forti = `<div style="font-family: 'Segoe UI Black', Impact; color: #cc0000; font-size: 26px; font-weight: 900">FORTINET SECURITY FABRIC</div>
<div style="font-family: 'Calibri Light'; font-size: 12px; color: #777777">Product Datasheet &nbsp;|&nbsp; Secure SD-WAN & NGFW</div>
<div><br></div>
<div style="font-family: Georgia; font-size: 21px; color: #1e3a5f"><b>FortiGate 70F Series</b></div>
<div><br></div>
<div style="font-family: Arial; font-size: 13.5px; color: #374151">The FortiGate 70F series provides a fast and secure SD-WAN solution in a compact fanless desktop form factor for enterprise branch offices and mid-sized businesses. Protects against cyber threats with system-on-a-chip acceleration and industry-leading secure SD-WAN.</div>
<div><br></div>
<div style="font-family: 'Trebuchet MS'; font-size: 16px; color: #b91c1c; font-weight: bold">ARCHITECTURAL HIGHLIGHTS</div>
<div><br></div>
<div style="font-family: 'Times New Roman'; font-size: 14px"><b>SOC4 SPU Acceleration</b></div>
<div style="font-family: Calibri; font-size: 13px; color: #4b5563">Combines a RISC-based CPU with Fortinet's proprietary Security Processing Unit (SPU) content and network processors for unmatched performance.</div>
<div><br></div>
<div style="font-family: 'Times New Roman'; font-size: 14px"><b>Enterprise Secure SD-WAN</b></div>
<div style="font-family: Calibri; font-size: 13px; color: #4b5563">Delivers consistent application steering and automated failover across multi-cloud paths with deep application identification.</div>
<div><br></div>
<div style="font-family: 'Trebuchet MS'; font-size: 16px; color: #b91c1c; font-weight: bold">PERFORMANCE RATINGS</div>
<table style="font-family: Arial; font-size: 11px; color: #111827; border: 2px solid #991b1b">
  <tr style="background:#fee2e2"><th>Capability</th><th>Throughput</th><th>Latency</th></tr>
  <tr><td>IPS Throughput</td><td>1.4 Gbps</td><td>3.2 microseconds</td></tr>
  <tr><td>NGFW Throughput</td><td>1.0 Gbps</td><td>4.5 microseconds</td></tr>
  <tr><td>Threat Protection</td><td>800 Mbps</td><td>5.1 microseconds</td></tr>
</table>
<div><br></div>
<div style="font-family: 'Trebuchet MS'; font-size: 16px; color: #b91c1c; font-weight: bold">KEY CAPABILITIES</div>
<ul style="font-family: Verdana; font-size: 12px; color: #1f2937">
  <li>&gt;&gt; Integrated ZTNA enforcement and application access proxy</li>
  <li>&gt;&gt; Centralized Fabric management via FortiManager and FortiAnalyzer</li>
  <li>&gt;&gt; Hardware dual power supply failover options for branch resiliency</li>
</ul>`;

  const nutanix = `<div style="font-family: 'Franklin Gothic Medium', Arial; color: #002e62; font-size: 25px; font-weight: bold">NUTANIX CLOUD PLATFORM</div>
<div style="font-family: Calibri; font-size: 12px; color: #555555">Solution Brief &nbsp;|&nbsp; Hyperconverged Infrastructure</div>
<div><br></div>
<div style="font-family: Arial; font-size: 20px; color: #0353a4"><b>Enterprise Hybrid Multicloud Architecture</b></div>
<div><br></div>
<div style="font-family: 'Segoe UI'; font-size: 14px; color: #2d3748">Nutanix Cloud Platform converges compute, storage, virtualization and networking into an enterprise-grade cloud OS. It breaks data center silos and delivers effortless hybrid cloud mobility across private cloud clusters and public cloud instances.</div>
<div><br></div>
<div style="font-family: Georgia; font-size: 16px; color: #0081a7; font-weight: bold">KEY ARCHITECTURAL PILLARS</div>
<div><br></div>
<div style="font-family: 'Segoe UI'; font-size: 13.5px"><b>AOS Distributed Storage</b></div>
<div style="font-family: 'Segoe UI'; font-size: 12.5px; color: #4a5568">Scale-out software-defined storage fabric with data locality, deduplication, compression, and enterprise tiering across NVMe and SSD tiers.</div>
<div><br></div>
<div style="font-family: 'Segoe UI'; font-size: 13.5px"><b>AHV Native Hypervisor</b></div>
<div style="font-family: 'Segoe UI'; font-size: 12.5px; color: #4a5568">Enterprise-grade enterprise hypervisor with integrated security hardening, live migration, and automated cluster-wide resource balancing.</div>
<div><br></div>
<div style="font-family: Georgia; font-size: 16px; color: #0081a7; font-weight: bold">VALIDATED ENTERPRISE WORKLOADS</div>
<ul style="font-family: Calibri; font-size: 13px; color: #1a202c">
  <li>* SAP HANA certified production environments</li>
  <li>* Microsoft SQL Server & Oracle High Availability Database clusters</li>
  <li>* Virtual Desktop Infrastructure (VDI) with Citrix and Horizon</li>
  <li>* Modern containerized Kubernetes workloads with Nutanix Kubernetes Engine</li>
</ul>`;

  return [
    { id: "dell", vendor: "Dell Technologies", product: "PowerStore NVMe Storage", category: "Enterprise Storage", html: dell },
    { id: "cisco", vendor: "Cisco Systems", product: "Catalyst 9300 Switches", category: "Enterprise Networking", html: cisco },
    { id: "palo-alto", vendor: "Palo Alto Networks", product: "PA-1400 Series NGFW", category: "Cybersecurity", html: palo },
    { id: "fortinet", vendor: "Fortinet", product: "FortiGate 70F Secure SD-WAN", category: "Network Security", html: forti },
    { id: "nutanix", vendor: "Nutanix", product: "Cloud Platform & AHV", category: "Hyperconverged (HCI)", html: nutanix },
  ];
}

// ported from oemwx_normalize_standard
export function normalizeStandard(input) {
  const byId = Object.fromEntries(textStdPresets().map((p) => [p.id, p]));
  let base = structuredClone(byId[TEXT_STD_DEFAULT_PRESET]);
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return base;
  }
  if (typeof input.id === "string" && byId[input.id]) {
    base = structuredClone(byId[input.id]);
  }
  const std = structuredClone(base);
  const lim = textStdLimits();
  const num = (v, min, max, def) => {
    if (typeof v !== "number" && (typeof v !== "string" || v.trim() === "" || Number.isNaN(Number(v)))) {
      return def;
    }
    const f = Number(v);
    if (!Number.isFinite(f)) return def;
    return Math.round(Math.max(min, Math.min(max, f)) * 100) / 100;
  };
  if (typeof input.fontFamily === "string" && textStdFonts().includes(input.fontFamily)) {
    std.fontFamily = input.fontFamily;
  }
  for (const k of ["title", "h1", "h2", "h3", "body"]) {
    std[k] = { ...std[k], size: num(input[k]?.size, lim[k][0], lim[k][1], base[k].size) };
  }
  std.list = { ...std.list, size: std.body.size };
  std.lineHeight = num(input.lineHeight, lim.lineHeight[0], lim.lineHeight[1], base.lineHeight);
  std.paragraphSpacing = num(input.paragraphSpacing, lim.paragraphSpacing[0], lim.paragraphSpacing[1], base.paragraphSpacing);
  if (typeof input.textColor === "string" && /^#[0-9a-f]{6}$/i.test(input.textColor)) {
    std.textColor = input.textColor.toLowerCase();
  }
  return std;
}
