import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import McpServerIcon from "../McpServerIcon";

describe("McpServerIcon", () => {
  it("shows a lock next to the icon only when credentials are stored", () => {
    const { rerender } = render(
      <McpServerIcon server={{ id: "plain", url: "http://localhost:9000/mcp" }} />,
    );
    expect(screen.queryByLabelText("Uses stored credentials")).toBeNull();

    rerender(
      <McpServerIcon
        server={{
          id: "plain",
          url: "http://localhost:9000/mcp",
          headers: { Authorization: "Bearer secret" },
        }}
      />,
    );
    expect(screen.getByLabelText("Uses stored credentials")).toBeInTheDocument();

    rerender(
      <McpServerIcon
        server={{ id: "oauth", url: "http://localhost:9001/mcp", authMode: "oauth" }}
      />,
    );
    expect(screen.getByLabelText("Uses stored credentials")).toBeInTheDocument();
  });

  it("gives different servers different icons", () => {
    const { container, rerender } = render(
      <McpServerIcon server={{ id: "alpha", url: "http://alpha.test/mcp" }} />,
    );
    const first = container
      .querySelector("[data-mcp-icon]")
      ?.getAttribute("data-mcp-icon");
    rerender(
      <McpServerIcon server={{ id: "beta", url: "http://beta.test/mcp" }} />,
    );
    const second = container
      .querySelector("[data-mcp-icon]")
      ?.getAttribute("data-mcp-icon");
    expect(first).toBeTruthy();
    expect(second).toBeTruthy();
    expect(first).not.toBe(second);
  });
});
