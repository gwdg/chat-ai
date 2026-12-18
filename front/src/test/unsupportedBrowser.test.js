import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const html = fs.readFileSync(path.resolve(process.cwd(), "index.html"), "utf8");

describe("unsupported browser notice", () => {
  it("probes modern regex support before loading the app", () => {
    expect(html).toContain('"(?<=a)b"');
    expect(html).toContain('"(?<!a)b"');
    expect(html).toContain('"\\\\p{L}"');
    expect(html).toContain('"(?<name>a)"');
    expect(html).toContain("unsupportedBrowser");
    expect(html).toContain("window.addEventListener(");
    expect(html).toContain("SyntaxError");
  });

  it("shows the update notice instead of a blank page", () => {
    expect(html).toContain("Browser too old / please update");
    expect(html).toContain("Chat AI needs a newer browser to run");
    expect(html).toContain("Chat AI benötigt einen neueren Browser");
    expect(html).toContain('overlay.setAttribute("role", "alert")');
  });
});
