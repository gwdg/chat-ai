import { act, fireEvent, render, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

// The preview reads the same HTML preferences as fenced HTML blocks.
let settings = {};
vi.mock("react-redux", () => ({
  useSelector: (selector) =>
    selector({ user_settings: settings, interface_settings: {} }),
}));

import SandboxedHtmlPreview from "../SandboxedHtmlPreview";

const DOCUMENT = `<head><style>body { background: #fff; }</style></head>
<body>
<h3 id="x">Egress demo</h3>
<img src="http://127.0.0.1:8000/static-img">
<script>new Image().src = "http://127.0.0.1:8000/img-ping";</script>
</body>`;

const setup = ({ loadExternal = false, sanitization = "strict" } = {}) => {
  settings = {
    html_load_external: loadExternal,
    html_sanitization: sanitization,
  };
  const { container } = render(
    <SandboxedHtmlPreview content={DOCUMENT} title="preview" />
  );  const frame = () => container.querySelector("iframe");
  const doc = () => frame().getAttribute("srcdoc") || "";
  const csp = () =>
    doc().match(
      /^<meta http-equiv="Content-Security-Policy" content="([^"]*)">/i
    )?.[1] || "";
  return { container, frame, doc, csp };
};

describe("SandboxedHtmlPreview", () => {
  it("renders strictly by default and keeps the document's own styles", () => {
    const { frame, doc, csp } = setup();

    expect(frame().getAttribute("sandbox")).toBe("");
    expect(doc()).toContain("body { background: #fff; }");
    expect(doc()).not.toMatch(/<script\b/i);
    expect(csp()).toContain("script-src 'none'");
    expect(csp()).toContain("connect-src 'none'");
    expect(csp()).not.toMatch(/img-src[^;]*\*/);
  });

  it("runs the page's scripts after switching to relaxed, without network", () => {
    const { container, frame, doc, csp } = setup();

    fireEvent.click(
      within(container).getByRole("button", { name: "Relaxed" })
    );

    expect(frame().getAttribute("sandbox")).toBe("allow-scripts");
    expect(doc()).toMatch(/<script\b/i);
    // Same policy as a relaxed fenced HTML block with external refs off.
    expect(csp()).toContain("script-src 'unsafe-inline' 'unsafe-eval'");
    expect(csp()).toContain("connect-src 'none'");
    expect(csp()).toContain("frame-src 'none'");
    // Remote URLs are still stripped from the markup.
    expect(doc()).not.toContain("static-img");
  });

  it("switches back to strict from the same control", () => {
    const { container, frame, doc } = setup({ sanitization: "relaxed" });

    // The global preference starts the preview in relaxed mode.
    expect(frame().getAttribute("sandbox")).toBe("allow-scripts");

    fireEvent.click(
      within(container).getByRole("button", { name: "Strict" })
    );

    expect(frame().getAttribute("sandbox")).toBe("");
    expect(doc()).not.toMatch(/<script\b/i);
  });

  it("allows external resources and connections in relaxed mode when the setting is on", () => {
    const { csp, doc } = setup({ loadExternal: true, sanitization: "relaxed" });

    expect(csp()).toContain("script-src * 'unsafe-inline' 'unsafe-eval'");
    expect(csp()).toContain("connect-src *");
    expect(csp()).toContain("img-src * data: blob:");
    expect(doc()).toContain("static-img");
  });

  it("keeps passive external resources strict but scriptless", () => {
    const { csp, doc } = setup({ loadExternal: true, sanitization: "strict" });

    expect(csp()).toContain("script-src 'none'");
    expect(csp()).toContain("img-src * data: blob:");
    expect(doc()).not.toMatch(/<script\b/i);
  });

  it("strips meta refresh", () => {
    settings = { html_load_external: false, html_sanitization: "relaxed" };
    const { container } = render(
      <SandboxedHtmlPreview
        content={`<meta http-equiv="refresh" content="0;url=http://127.0.0.1:8000/refresh">${DOCUMENT}`}
        title="preview"
      />
    );

    expect(container.querySelector("iframe").getAttribute("srcdoc")).not.toMatch(
      /http-equiv\s*=\s*["']?refresh/i
    );
  });

  it("starts relaxed and hides the mode control for course material", () => {
    settings = { html_load_external: false, html_sanitization: "strict" };
    const { container } = render(
      <SandboxedHtmlPreview
        content={DOCUMENT}
        title="course"
        relaxedByDefault
        showModeToggle={false}
      />
    );

    expect(container.querySelector("iframe").getAttribute("sandbox")).toBe(
      "allow-scripts"
    );
    expect(
      within(container).queryByRole("button", { name: "Strict" })
    ).toBeNull();
    expect(
      within(container).queryByRole("button", { name: "Relaxed" })
    ).toBeNull();
  });

  it("puts the relaxed warning after the mode buttons", () => {
    settings = { html_load_external: true, html_sanitization: "relaxed" };
    const { container } = render(
      <SandboxedHtmlPreview content={DOCUMENT} title="preview" />
    );

    const relaxed = within(container).getByRole("button", { name: "Relaxed" });
    const warning = container.querySelector(
      '[title="This page can run scripts and load external resources."]'
    );

    expect(warning).toBeTruthy();
    expect(relaxed.closest(".join").nextElementSibling).toBe(warning);
  });

  it("takes the wrapper height from heightClass", () => {
    settings = { html_load_external: false, html_sanitization: "relaxed" };
    const { container } = render(
      <SandboxedHtmlPreview content={DOCUMENT} title="course" heightClass="h-96" />
    );

    expect(container.firstChild.className).toContain("h-96");
    expect(container.firstChild.className).not.toContain("min-h-[70vh]");
  });

  it("sizes an auto-height frame to the height its document reports", () => {
    settings = { html_load_external: false, html_sanitization: "strict" };
    const { container } = render(
      <SandboxedHtmlPreview
        content={DOCUMENT}
        title="course"
        relaxedByDefault
        showModeToggle={false}
        autoHeight
        heightClass="h-[26rem]"
      />
    );
    const frame = container.querySelector("iframe");

    // The reporter runs inside the frame; the parent cannot read its size.
    expect(frame.getAttribute("srcdoc")).toContain(
      "chatai-html-preview-height"
    );
    // The wrapper no longer fixes the height; the frame does, after measuring.
    expect(container.firstChild.className).not.toContain("h-[26rem]");
    expect(frame.className).toContain("h-[26rem]");

    act(() => {
      window.dispatchEvent(
        new MessageEvent("message", {
          data: { type: "chatai-html-preview-height", height: 1234 },
          source: frame.contentWindow,
        })
      );
    });

    expect(frame.style.height).toBe("1234px");
    expect(frame.className).not.toContain("h-[26rem]");
  });

  it("ignores height reports from anywhere but its own frame", () => {
    settings = { html_load_external: false, html_sanitization: "strict" };
    const { container } = render(
      <SandboxedHtmlPreview
        content={DOCUMENT}
        title="course"
        relaxedByDefault
        showModeToggle={false}
        autoHeight
      />
    );
    const frame = container.querySelector("iframe");

    act(() => {
      window.dispatchEvent(
        new MessageEvent("message", {
          data: { type: "chatai-html-preview-height", height: 1234 },
          source: window,
        })
      );
      window.dispatchEvent(
        new MessageEvent("message", {
          data: { type: "chatai-html-preview-height", height: 1234 },
        })
      );
    });

    expect(frame.style.height).toBe("");
  });

  it("keeps a fixed height when scripts are off, because nothing can measure", () => {
    settings = { html_load_external: false, html_sanitization: "strict" };
    const { container } = render(
      <SandboxedHtmlPreview
        content={DOCUMENT}
        title="course"
        autoHeight
        heightClass="h-96"
      />
    );
    const frame = container.querySelector("iframe");

    expect(frame.getAttribute("srcdoc")).not.toContain(
      "chatai-html-preview-height"
    );
    expect(container.firstChild.className).toContain("h-96");
  });
});
