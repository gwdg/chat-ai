import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("react-redux", () => ({
  useSelector: (selector) =>
    selector({ user_settings: {}, interface_settings: {} }),
}));

import i18n from "../../../../i18n";
import MarkdownRenderer from "../MarkdownRenderer";

beforeEach(async () => {
  await i18n.changeLanguage("en");
});

describe("answer verification markers", () => {
  it("marks a flagged sentence and opens the verdict dialog", async () => {
    const text = "Der Median ist robust. Das ist ein Zusatz.";
    const verdicts = [
      {
        start: 0,
        end: 22,
        label: "unsupported",
        source: 1,
        quote: null,
      },
    ];
    render(
      <MemoryRouter>
        <MarkdownRenderer isLoading={false} verdicts={verdicts}>
          {text}
        </MarkdownRenderer>
      </MemoryRouter>,
    );

    const marker = screen.getByRole("button", {
      name: /no cited source supports/i,
    });
    expect(marker).toBeInTheDocument();
    fireEvent.click(marker);
    expect(screen.getByRole("dialog")).toHaveTextContent(
      "No cited source supports this sentence.",
    );
    expect(screen.getByRole("dialog")).toHaveTextContent("Excerpt 1");
  });
});
