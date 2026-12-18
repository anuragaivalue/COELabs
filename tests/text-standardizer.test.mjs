import test from "node:test";
import assert from "node:assert/strict";
import { normalizeStandard, textStdSamples } from "../lib/text-standardizer/config.js";
import { HtmlSanitizer } from "../lib/text-standardizer/html.js";
import { Analyzer } from "../lib/text-standardizer/analyzer.js";
import { Formatter } from "../lib/text-standardizer/formatter.js";
import { PreviewParser } from "../lib/text-standardizer/previewParser.js";

test("all sample documents run through sanitize -> analyze -> render -> parse -> markdown", () => {
  const samples = textStdSamples();
  const std = normalizeStandard(null);
  assert.equal(samples.length, 5);

  for (const sample of samples) {
    const clean = HtmlSanitizer.sanitizeForSource(sample.html);
    assert.ok(clean.html.length > 0, `${sample.id} sanitized html should not be empty`);

    const model = new Analyzer().analyze(clean.html);
    assert.ok(model.blocks.length > 0, `${sample.id} should produce > 0 blocks`);

    const rendered = Formatter.render(model, std, true);
    assert.ok(rendered.includes('data-k="doc"'), `${sample.id} rendered html should have doc wrapper`);

    const reparsed = PreviewParser.parse(rendered);
    assert.equal(reparsed.blocks.length, model.blocks.length, `${sample.id} roundtrip block count`);

    const md = Formatter.markdown(reparsed);
    assert.ok(md.length > 0, `${sample.id} markdown should not be empty`);
  }
});
