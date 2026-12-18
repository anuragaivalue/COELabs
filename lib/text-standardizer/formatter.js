/**
 * Text Standardizer – Formatter & Markdown Exporter.
 * Ported from OemFormatter in overviewapi.php Section 6.
 */

import { HtmlSanitizer } from "./html.js";
import { textStdCssFont, textStdEscText, textStdNum, textStdStripTagsText } from "./text.js";

export class Formatter {
  // ported from OemFormatter::typeCss
  static typeCss(style, std, before = null, after = null) {
    const b = before ?? Number(style.spaceBefore ?? 0);
    const a = after ?? Number(style.spaceAfter ?? std.paragraphSpacing);
    return (
      `font-family: ${textStdCssFont(std.fontFamily)}; ` +
      `font-size: ${textStdNum(Number(style.size))}pt; ` +
      `font-weight: ${Number(style.weight)}; ` +
      `line-height: ${textStdNum(Number(std.lineHeight))}; ` +
      `color: ${std.textColor}; ` +
      `margin: ${textStdNum(b)}pt 0 ${textStdNum(a)}pt 0`
    );
  }

  // ported from OemFormatter::renderBlock
  static renderBlock(block, std, index, tagged = true) {
    const k = (v, extra = "") => (tagged ? ` data-k="${v}"${extra}` : "");
    const font = textStdCssFont(std.fontFamily);
    const lh = textStdNum(Number(std.lineHeight));
    const ps = Number(std.paragraphSpacing);

    switch (block.kind) {
      case "title":
        return `<p${k("title")} style="${Formatter.typeCss(std.title, std, 0)}">${block.html}</p>`;
      case "heading": {
        const lvl = Math.max(1, Math.min(3, Number(block.level)));
        const style = std[`h${lvl}`];
        return `<p${k(`h${lvl}`)} style="${Formatter.typeCss(style, std, index === 0 ? 0 : null)}">${block.html}</p>`;
      }
      case "paragraph":
        return `<p${k("p")} style="${Formatter.typeCss(std.body, std, 0, ps)}">${block.html}</p>`;
      case "list": {
        const tag = block.ordered ? "ol" : "ul";
        const css =
          `font-family: ${font}; font-size: ${textStdNum(Number(std.list.size))}pt; font-weight: ${Number(std.list.weight)}; ` +
          `line-height: ${lh}; color: ${std.textColor}; margin: 0 0 ${textStdNum(ps)}pt 0; padding-left: 20pt; list-style-type: ` +
          (block.ordered ? "decimal" : "disc");
        const items = block.items
          .map((item) => `<li style="margin-bottom: ${textStdNum(Math.round(ps / 2))}pt">${item}</li>`)
          .join("");
        return `<${tag}${k(tag)} style="${css}">${items}</${tag}>`;
      }
      case "table": {
        const css =
          `font-family: ${font}; font-size: ${textStdNum(Number(std.table.size))}pt; line-height: ${lh}; color: ${std.textColor}; ` +
          `border-collapse: collapse; width: 100%; margin: 0 0 ${textStdNum(ps)}pt 0`;
        const cell = "border: 1px solid #c9c9c9; padding: 4px 6px; text-align: left; vertical-align: top";
        let rows = "";
        block.rows.forEach((row, r) => {
          rows += "<tr>";
          for (const c of row) {
            const hdr = block.hasHeader && r === 0;
            const t = hdr ? "th" : "td";
            rows += `<${t} style="${cell}${hdr ? "; font-weight: 700; background: #f2f2f2" : ""}">${c}</${t}>`;
          }
          rows += "</tr>";
        });
        return `<table${k("table")} style="${css}"><tbody>${rows}</tbody></table>`;
      }
      case "callout": {
        const align = block.align === "left" ? "left" : "center";
        const css =
          `font-family: ${font}; font-size: ${textStdNum(Number(std.body.size) + 1)}pt; line-height: 1.5; color: ${std.textColor}; ` +
          `border: 1px solid #cbd5e1; border-radius: 6px; padding: 14px 20px; margin: 14pt 0 ${textStdNum(ps)}pt 0; background: #f8fafc; text-align: ${align}`;
        return `<div${k("callout", tagged ? ` data-align="${align}"` : "")} style="${css}">${block.html}</div>`;
      }
      case "image": {
        const imgCss =
          "display: block; max-width: 100%; height: auto; max-height: 520px; margin: 0 auto; border-radius: 6px; border: 1px solid #e2e8f0; box-shadow: 0 1px 3px rgba(0,0,0,0.06)";
        const cap = String(block.caption ?? "");
        const alt = String(block.alt ?? "");
        const capHtml =
          cap !== "" && cap !== alt && cap !== "Image" && !cap.startsWith("data:")
            ? `<p style="font-family: ${font}; font-size: ${textStdNum(Math.max(Number(std.body.size) - 2, 9))}pt; font-style: italic; color: #64748b; text-align: center; margin-top: 6px; margin-bottom: 0;">${textStdEscText(cap)}</p>`
            : "";
        const dims = block.width ? ` width="${Number(block.width)}"` : "";
        return `<div${k("image")} style="text-align: center; margin: ${textStdNum(ps)}pt 0 ${textStdNum(ps)}pt 0;"><img src="${textStdEscText(String(block.src))}" alt="${textStdEscText(alt)}"${dims} style="${imgCss}" />${capHtml}</div>`;
      }
      default:
        return "";
    }
  }

  // ported from OemFormatter::render
  static render(model, std, tagged = true) {
    const body = model.blocks.map((b, i) => Formatter.renderBlock(b, std, i, tagged));
    const wrap =
      `font-family: ${textStdCssFont(std.fontFamily)}; font-size: ${textStdNum(Number(std.body.size))}pt; ` +
      `line-height: ${textStdNum(Number(std.lineHeight))}; color: ${std.textColor}`;
    return `<div${tagged ? ' data-k="doc"' : ""} style="${wrap}">\n${body.join("\n")}\n</div>`;
  }

  // ported from OemFormatter::counts
  static counts(model) {
    const c = {
      titles: 0,
      headings: 0,
      paragraphs: 0,
      lists: 0,
      listItems: 0,
      tables: 0,
      images: 0,
      blocks: model.blocks.length,
    };
    for (const b of model.blocks) {
      switch (b.kind) {
        case "title": c.titles++; break;
        case "heading": c.headings++; break;
        case "paragraph": c.paragraphs++; break;
        case "table":
        case "callout": c.tables++; break;
        case "image": c.images++; break;
        case "list": c.lists++; c.listItems += b.items.length; break;
      }
    }
    return c;
  }

  // ported from OemFormatter::summarize
  static summarize(model) {
    const c = Formatter.counts(model);
    const s = model.stats;
    const sizes = [...s.fontSizes].sort((a, b) => b - a);
    const actions =
      Math.max(s.fonts.length - 1, 0) +
      Math.max(s.fontSizes.length - 1, 0) +
      s.colors.length +
      c.titles +
      c.headings +
      c.lists * 2 +
      (s.emptyLines > 2 ? 1 : 0) +
      (s.inlineStyledNodes > 0 ? 1 : 0);
    return {
      ...c,
      fontsRemoved: s.fonts,
      sizesRemoved: sizes,
      colorsRemoved: s.colors.length,
      manualActionsBefore: actions,
    };
  }

  // ported from OemFormatter::tree
  static tree(blocks) {
    const roots = [];
    const stack = [];
    const attach = (node) => {
      if (stack.length) {
        stack[stack.length - 1].node.children.push(node);
      } else {
        roots.push(node);
      }
    };
    const push = (node, level) => {
      while (stack.length && stack[stack.length - 1].level >= level) {
        const done = stack.pop();
        if (stack.length) {
          stack[stack.length - 1].node.children.push(done.node);
        } else {
          roots.push(done.node);
        }
      }
      stack.push({ level, node });
    };

    for (const b of blocks) {
      if (b.kind === "title") {
        push({ label: b.text, tag: "Title", children: [] }, 0);
      } else if (b.kind === "heading") {
        push({ label: b.text, tag: `H${b.level}`, children: [] }, Number(b.level));
      } else if (b.kind === "list") {
        for (const it of b.items.slice(0, 6)) {
          attach({ label: textStdStripTagsText(it), tag: "Item", children: [] });
        }
        if (b.items.length > 6) {
          attach({ label: `+${b.items.length - 6} more items`, tag: "Item", children: [] });
        }
      } else if (b.kind === "table") {
        attach({ label: `Table · ${b.rows.length} rows`, tag: "Table", children: [] });
      } else if (b.kind === "callout") {
        attach({ label: [...textStdStripTagsText(b.html)].slice(0, 80).join(""), tag: "Callout", children: [] });
      } else if (b.kind === "image") {
        attach({ label: b.caption || b.alt || "Image", tag: "Image", children: [] });
      }
    }
    while (stack.length) {
      const done = stack.pop();
      if (stack.length) {
        stack[stack.length - 1].node.children.push(done.node);
      } else {
        roots.push(done.node);
      }
    }
    return roots;
  }

  // ported from OemFormatter::mdInline
  static mdInline(html) {
    const { root } = HtmlSanitizer.load(html);
    const walk = (n) => {
      let o = "";
      for (const c of Array.from(n.childNodes)) {
        if (c.nodeType === 3) {
          o += (c.nodeValue ?? "").replace(/([\\`*_[\]])/g, "\\$1");
          continue;
        }
        if (c.nodeType !== 1) continue;
        const t = c.nodeName.toLowerCase();
        const inner = walk(c);
        if (t === "b" || t === "strong") {
          o += inner.trim() === "" ? inner : `**${inner}**`;
        } else if (t === "i" || t === "em") {
          o += inner.trim() === "" ? inner : `*${inner}*`;
        } else if (t === "code") {
          o += `\`${c.textContent || ""}\``;
        } else if (t === "a") {
          o += `[${inner}](${c.getAttribute("href") || ""})`;
        } else if (t === "br") {
          o += "  \n";
        } else if (t === "img") {
          o += `![${c.getAttribute("alt") || ""}](${c.getAttribute("src") || ""})`;
        } else {
          o += inner;
        }
      }
      return o;
    };
    return walk(root).replace(/[ \t\u00A0]+/gu, " ").trim();
  }

  // ported from OemFormatter::markdown
  static markdown(model) {
    const parts = [];
    for (const b of model.blocks) {
      switch (b.kind) {
        case "title":
          parts.push(`# ${b.text}\n`);
          break;
        case "heading":
          parts.push(`${"#".repeat(Math.min(Number(b.level) + 1, 4))} ${b.text}\n`);
          break;
        case "paragraph":
          parts.push(`${Formatter.mdInline(b.html)}\n`);
          break;
        case "callout":
          parts.push(`> ${Formatter.mdInline(b.html).replace(/\n/g, "\n> ")}\n`);
          break;
        case "list": {
          const lines = b.items.map((it, i) => `${b.ordered ? `${i + 1}. ` : "* "}${Formatter.mdInline(it)}`);
          parts.push(`${lines.join("\n")}\n`);
          break;
        }
        case "table": {
          if (!b.rows.length) break;
          const cols = Math.max(...b.rows.map((r) => r.length));
          const pad = (row) => [...row, ...Array(Math.max(0, cols - row.length)).fill("")];
          const cell = (c) => Formatter.mdInline(c).replace(/\|/g, "\\|").replace(/\n/g, " ");
          const lines = [
            `| ${pad(b.rows[0]).map(cell).join(" | ")} |`,
            `| ${Array(cols).fill("---").join(" | ")} |`,
            ...b.rows.slice(1).map((row) => `| ${pad(row).map(cell).join(" | ")} |`),
          ];
          parts.push(`${lines.join("\n")}\n`);
          break;
        }
        case "image":
          parts.push(`![${b.alt || "Image"}](${b.src})\n`);
          if (b.caption) parts.push(`*${b.caption}*\n`);
          break;
      }
    }
    return parts.join("\n").trim();
  }
}
