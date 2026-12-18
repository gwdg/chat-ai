import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../Code", () => ({
  default: ({ language }) => (
    <code data-testid="plain-code" data-language={language || ""} />
  ),
}));
vi.mock("../TypstBlock", () => ({
  default: () => <div data-testid="typst-block" />,
}));

import { rendererComponents } from "../MarkdownRenderer";

const fence = (language) =>
  rendererComponents.code({
    className: language ? `language-${language}` : undefined,
    children: "body\n",
    node: { parent: { tagName: "pre" } },
  });

/**
 * Typst is a renderer for "typst" blocks, not a fallback. A Python or shell
 * fence used to arrive in TypstBlock with `defaultRender={false}`, which put a
 * "Render as Typst" control on code that is not Typst at all.
 */
describe("fenced code renderers", () => {
  it.each(["python", "js", "bash", "cpp", "c"])(
    "renders a %s fence as plain code, never as Typst",
    (language) => {
      render(fence(language));
      expect(screen.getByTestId("plain-code")).toHaveAttribute(
        "data-language",
        language,
      );
      expect(screen.queryByTestId("typst-block")).toBeNull();
    },
  );

  it.each(["typst", "typ"])("renders a %s fence with the Typst block", (language) => {
    render(fence(language));
    expect(screen.getByTestId("typst-block")).toBeInTheDocument();
    expect(screen.queryByTestId("plain-code")).toBeNull();
  });
});
