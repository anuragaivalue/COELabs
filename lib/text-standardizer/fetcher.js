/**
 * Text Standardizer – SSRF-Safe HTTP Fetcher.
 * Ported from OemFetcher in overviewapi.php Section 7.
 */

import "server-only";
import dns from "node:dns/promises";
import net from "node:net";
import iconv from "iconv-lite";
import { JSDOM } from "jsdom";
import { TEXT_STD_VERSION, textStdCfg } from "./config.js";
import { UserError } from "./errors.js";
import { HtmlSanitizer } from "./html.js";
import { textStdTrim, textStdUtf8 } from "./text.js";

const BLOCKED_V4 = [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 3],
];

function ipToInt(ip) {
  return ip.split(".").reduce((acc, oct) => ((acc << 8) | (parseInt(oct, 10) & 0xff)) >>> 0, 0);
}

function expandIpv6(ip) {
  const parts = ip.split("::");
  if (parts.length > 2) return null;
  const left = parts[0] ? parts[0].split(":") : [];
  const right = parts[1] ? parts[1].split(":") : [];
  const missing = 8 - (left.length + right.length);
  if (missing < 0) return null;
  const full = [...left, ...Array(missing).fill("0"), ...right];
  return full.map((h) => h.padStart(4, "0")).join("").toLowerCase();
}

export class Fetcher {
  // ported from OemFetcher::ipAllowed
  static ipAllowed(ip) {
    const family = net.isIP(ip);
    if (!family) return false;
    if (family === 4) {
      const n = ipToInt(ip);
      for (const [netIp, bits] of BLOCKED_V4) {
        const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
        if ((n & mask) === (ipToInt(netIp) & mask)) return false;
      }
      return true;
    }
    const hex = expandIpv6(ip);
    if (!hex || hex.length !== 32) return false;
    if (hex.startsWith("00000000000000000000ffff")) {
      const v4 = [
        parseInt(hex.slice(24, 26), 16),
        parseInt(hex.slice(26, 28), 16),
        parseInt(hex.slice(28, 30), 16),
        parseInt(hex.slice(30, 32), 16),
      ].join(".");
      return Fetcher.ipAllowed(v4);
    }
    const first = parseInt(hex.slice(0, 2), 16);
    if (
      hex === "0".repeat(31) + "1" ||
      hex === "0".repeat(32) ||
      (first & 0xfe) === 0xfc ||
      hex.startsWith("fe8") ||
      hex.startsWith("fe9") ||
      hex.startsWith("fea") ||
      hex.startsWith("feb") ||
      first === 0xff ||
      hex.startsWith("20010db8") ||
      hex.startsWith("0064ff9b") ||
      hex.startsWith("2002")
    ) {
      return false;
    }
    return true;
  }

  // ported from OemFetcher::vet
  static async vet(url) {
    if (url.length > 2048 || /[\x00-\x20\x7F]/.test(url)) {
      throw new UserError("The URL is not valid.");
    }
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      throw new UserError("Invalid URL. Only http:// and https:// web addresses are supported.");
    }
    const scheme = parsed.protocol.replace(":", "").toLowerCase();
    if (!["http", "https"].includes(scheme) || !parsed.hostname) {
      throw new UserError("Invalid URL. Only http:// and https:// web addresses are supported.");
    }
    if (parsed.username || parsed.password) {
      throw new UserError("URLs with embedded credentials are not allowed.");
    }
    const port = parsed.port ? parseInt(parsed.port, 10) : scheme === "https" ? 443 : 80;
    if (!textStdCfg("allowed_ports").includes(port)) {
      throw new UserError("Only standard web ports (80 and 443) are allowed for URL import.");
    }
    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
    if (
      host === "localhost" ||
      host.endsWith(".localhost") ||
      host.endsWith(".local") ||
      host.endsWith(".internal")
    ) {
      throw new UserError("Internal or local addresses cannot be imported.");
    }

    let ips = [];
    if (net.isIP(host)) {
      ips = [host];
    } else {
      if (!/^[a-z0-9.-]+$/.test(host)) {
        throw new UserError("The host name in the URL is not valid.");
      }
      try {
        const records = await dns.lookup(host, { all: true });
        ips = records.map((r) => r.address);
      } catch {
        ips = [];
      }
      if (!ips.length) {
        throw new UserError(
          "The web address could not be resolved. Check the URL and the network connection."
        );
      }
    }

    for (const ip of ips) {
      if (!Fetcher.ipAllowed(ip)) {
        throw new UserError("Internal, private or reserved network addresses cannot be imported.");
      }
    }

    return { parsed, ip: ips[0] };
  }

  // ported from OemFetcher::fetch
  static async fetch(url, kind = "page", maxBytes = null) {
    const limit = maxBytes ?? Number(textStdCfg("max_fetch_bytes"));
    let current = url;

    for (let hop = 0; hop <= 4; hop++) {
      await Fetcher.vet(current);

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 20000);
      let res;
      try {
        res = await fetch(current, {
          method: "GET",
          redirect: "manual",
          signal: controller.signal,
          headers: {
            "User-Agent": `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36 TextStandardizer/${TEXT_STD_VERSION}`,
            Accept:
              kind === "image"
                ? "image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8"
                : "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
            "Accept-Language": "en",
          },
        });
      } catch (err) {
        clearTimeout(timer);
        throw new UserError(`Failed to fetch the URL: ${err?.message || "connection error"}.`);
      }
      clearTimeout(timer);

      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get("location");
        if (loc) {
          current = Fetcher.resolve(current, loc);
          continue;
        }
      }

      if (res.status < 200 || res.status >= 300) {
        throw new UserError(`Failed to fetch URL: HTTP ${res.status}.`);
      }

      const contentType = (res.headers.get("content-type") || "").toLowerCase();
      if (kind === "page" && contentType && !/text\/html|application\/xhtml|text\/plain/.test(contentType)) {
        throw new UserError(
          `The URL does not point to a web page (content type ${contentType}). Download the file and use Insert File instead.`
        );
      }

      const reader = res.body?.getReader();
      const chunks = [];
      let total = 0;
      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          total += value.byteLength;
          if (total > limit) {
            await reader.cancel();
            throw new UserError(
              `The remote content is larger than the allowed limit (${(limit / 1048576).toFixed(1)} MB).`
            );
          }
          chunks.push(Buffer.from(value));
        }
      }
      const body = Buffer.concat(chunks);
      return { body, type: contentType, url: current };
    }

    throw new UserError("Too many redirects while fetching the URL.");
  }

  // ported from OemFetcher::resolve
  static resolve(base, ref) {
    const r = String(ref ?? "").trim();
    if (r === "" || /^[a-z][a-z0-9+.-]*:/i.test(r)) return r;
    try {
      return new URL(r, base).toString();
    } catch {
      return r;
    }
  }

  // ported from OemFetcher::importPage
  static async importPage(urlInput) {
    let url = String(urlInput ?? "").trim();
    if (!/^https?:\/\//i.test(url)) {
      url = `https://${url}`;
    }
    const res = await Fetcher.fetch(url, "page");
    if (!res.body || res.body.length === 0) {
      throw new UserError("Retrieved empty content from URL.");
    }

    let charset = "";
    const ctMatch = /charset=([\w-]+)/i.exec(res.type);
    if (ctMatch) {
      charset = ctMatch[1];
    } else {
      const headAscii = res.body.subarray(0, 4096).toString("latin1");
      const metaMatch = /<meta[^>]+charset=["']?([\w-]+)/i.exec(headAscii);
      if (metaMatch) charset = metaMatch[1];
    }

    let html;
    if (charset && charset.toLowerCase() !== "utf-8" && iconv.encodingExists(charset)) {
      html = iconv.decode(res.body, charset);
    } else {
      html = textStdUtf8(res.body);
    }

    const dom = new JSDOM(html);
    const doc = dom.window.document;

    let title = "";
    const h1 = doc.querySelector("h1");
    if (h1) title = textStdTrim(h1.textContent || "");
    if (!title) {
      const t = doc.querySelector("title");
      if (t) title = textStdTrim(t.textContent || "");
    }

    const noiseSelectors = [
      "script", "style", "noscript", "iframe", "object", "embed", "nav", "footer", "header",
      "aside", "form", "button", 'svg[aria-hidden="true"]', ".cookie-banner", ".cookie-notice",
      ".navigation", ".navbar", ".site-header", ".site-footer", ".advertisement", ".ad", ".ads",
      ".social-share", ".breadcrumbs", ".breadcrumb", ".skip-link", "#cookie-banner",
      '[role="navigation"]', '[aria-hidden="true"]',
    ];
    for (const el of doc.querySelectorAll(noiseSelectors.join(", "))) {
      el.remove();
    }

    let baseUrl = res.url;
    const baseEl = doc.querySelector("base[href]");
    if (baseEl) {
      baseUrl = Fetcher.resolve(baseUrl, baseEl.getAttribute("href"));
    }

    for (const img of doc.querySelectorAll("img")) {
      let src = img.getAttribute("src") || "";
      for (const lazy of ["data-src", "data-lazy-src", "data-original"]) {
        if (
          (src === "" || src.startsWith("data:image/gif") || src.startsWith("data:image/svg")) &&
          img.getAttribute(lazy)
        ) {
          src = img.getAttribute(lazy);
        }
      }
      if (src !== "" && !src.startsWith("data:")) {
        img.setAttribute("src", Fetcher.resolve(baseUrl, src));
      }
    }

    for (const a of doc.querySelectorAll("a[href]")) {
      const href = a.getAttribute("href") || "";
      if (!/^(mailto:|tel:|#)/i.test(href)) {
        a.setAttribute("href", Fetcher.resolve(baseUrl, href));
      }
    }

    let container = null;
    for (const sel of [
      "main",
      "article",
      '[role="main"]',
      "#content, #main, .content, .main, .product-overview, .specs-table",
      "body",
    ]) {
      const n = doc.querySelector(sel);
      if (n && n.innerHTML.length > 100) {
        container = n;
        break;
      }
    }
    if (!container) container = doc.body;

    const inner = container ? container.innerHTML : html;
    const clean = HtmlSanitizer.sanitizeForSource(inner);
    const images = (clean.html.toLowerCase().match(/<img\b/g) || []).length;
    if (textStdTrim(clean.html.replace(/<[^>]*>/g, "")) === "" && images === 0) {
      throw new UserError(
        "No readable content was found on this page. It may require JavaScript or sign-in; copy the content from your browser and paste it instead."
      );
    }

    return {
      html: clean.html,
      title: title || "Vendor Collateral",
      url: res.url,
      image_count: images,
    };
  }
}
