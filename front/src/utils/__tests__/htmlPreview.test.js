import { describe, expect, it } from "vitest";

import { relocateHeadAssets, sanitizeSvgHtml } from "../htmlPreview";

const PAGE = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
<style>body { margin: 0; }</style>
</head>
<body>
<canvas id="c"></canvas>
<script>
new Chart(document.getElementById("c"), {});
</script>
</body>
</html>`;

const position = (haystack, needle) => haystack.indexOf(needle);

describe("relocateHeadAssets", () => {
  it("keeps head assets ahead of body content", () => {
    const result = relocateHeadAssets(PAGE);

    expect(result).not.toMatch(/<head\b/i);
    expect(position(result, "cdn.jsdelivr.net")).toBeGreaterThan(-1);
    expect(position(result, "cdn.jsdelivr.net")).toBeLessThan(
      position(result, "<canvas")
    );
    expect(position(result, "margin: 0")).toBeLessThan(position(result, "<canvas"));
  });

  it("prepends the assets when the page has no body tag", () => {
    const result = relocateHeadAssets(
      `<head><script src="lib.js"></script></head>\n<p>content</p>`
    );

    expect(position(result, "lib.js")).toBeLessThan(position(result, "<p>"));
  });

  it("leaves a page without a head untouched", () => {
    const page = "<body><p>content</p></body>";
    expect(relocateHeadAssets(page)).toBe(page);
  });
});

describe("sanitized document script order", () => {
  it("runs a head library before the body script that uses it", () => {
    const safe = sanitizeSvgHtml(relocateHeadAssets(PAGE), true, true);

    // The library survives (external references on) and, crucially, is emitted
    // before the inline script that calls `new Chart(...)`.
    expect(position(safe, "cdn.jsdelivr.net")).toBeLessThan(
      position(safe, "new Chart")
    );
  });

  it("strips the external library when external references are off", () => {
    const safe = sanitizeSvgHtml(relocateHeadAssets(PAGE), false, true);

    expect(safe).not.toMatch(/cdn\.jsdelivr\.net/);
    expect(safe).toMatch(/new Chart/);
  });
});
