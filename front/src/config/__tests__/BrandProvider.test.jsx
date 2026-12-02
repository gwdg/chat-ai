import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";

vi.mock("../../apis/getUserData", () => ({
  getUserDataCached: vi.fn(async () => ({ brand: "UGOE" })),
}));

import { BRAND_OVERRIDE_KEY, BrandProvider, useBrand } from "../BrandProvider";
import BrandLogo from "../../components/Others/BrandLogo";
import { isFeatureEnabled } from "../deployment";

function Probe() {
  const { brand, brandId } = useBrand();
  return <span data-testid="probe">{`${brandId}:${brand.name}`}</span>;
}

function PinProbe() {
  const { pinned, canChangeBrand } = useBrand();
  return (
    <span data-testid="pin">{`${pinned}:${canChangeBrand}`}</span>
  );
}

function WorkspacesProbe() {
  return <span data-testid="ws">{String(isFeatureEnabled("workspaces"))}</span>;
}

describe("BrandProvider", () => {
  afterEach(() => {
    window.history.replaceState({}, "", "/");
    sessionStorage.clear();
  });

  it("resolves the brand from the user profile and applies the document", async () => {
    render(
      <BrandProvider>
        <Probe />
        <BrandLogo />
      </BrandProvider>,
    );

    await waitFor(() =>
      expect(screen.getByTestId("probe")).toHaveTextContent("ugoe:Chat AI"),
    );
    await waitFor(() =>
      expect(document.documentElement.dataset.brand).toBe("ugoe"),
    );
    expect(document.getElementById("brand-theme")?.textContent).toContain(
      "--color-primary: #13306a;",
    );

    // A brand with a dark asset renders both and lets CSS choose.
    const logos = await screen.findAllByRole("img");
    const sources = logos.map((img) => img.getAttribute("src"));
    expect(sources.some((src) => src?.includes("branding/ugoe/logo.svg"))).toBe(
      true,
    );
    expect(
      sources.some((src) => src?.includes("branding/ugoe/logo-dark.svg")),
    ).toBe(true);
  });

  it("keeps the default brand when the profile is unknown", async () => {
    const { getUserDataCached } = await import("../../apis/getUserData");
    getUserDataCached.mockResolvedValueOnce({ brand: "not-a-brand" });

    render(
      <BrandProvider>
        <Probe />
      </BrandProvider>,
    );

    await waitFor(() =>
      expect(screen.getByTestId("probe")).toHaveTextContent("chat-ai:Chat AI"),
    );
    expect(document.getElementById("brand-theme")?.textContent).toBe("");
  });

  it("pins a claim-rule brand and refuses the query override", async () => {
    const { getUserDataCached } = await import("../../apis/getUserData");
    getUserDataCached.mockResolvedValueOnce({ oidc_claim_ou: "A030" });
    window.history.replaceState({}, "", "/?brand=ugoe");

    render(
      <BrandProvider>
        <Probe />
        <PinProbe />
      </BrandProvider>,
    );

    await waitFor(() =>
      expect(screen.getByTestId("probe")).toHaveTextContent("a030:Chat AI"),
    );
    expect(screen.getByTestId("pin")).toHaveTextContent("true:false");
    await waitFor(() =>
      expect(sessionStorage.getItem(BRAND_OVERRIDE_KEY)).toBeNull(),
    );
  });

  it("waits for the profile before painting brand-gated UI", async () => {
    const { getUserDataCached } = await import("../../apis/getUserData");
    let answer;
    getUserDataCached.mockReturnValueOnce(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );

    render(
      <BrandProvider>
        <Probe />
        <WorkspacesProbe />
      </BrandProvider>,
    );

    // The deployment default has Workspaces on; nothing may paint until the
    // profile has proven whether a pin applies to this identity.
    expect(screen.queryByTestId("probe")).toBeNull();
    expect(screen.queryByTestId("ws")).toBeNull();

    answer({ organization: "A030" });
    await waitFor(() =>
      expect(screen.getByTestId("probe")).toHaveTextContent("a030:Chat AI"),
    );
    expect(screen.getByTestId("ws")).toHaveTextContent("false");
    expect(JSON.parse(sessionStorage.getItem("chatai.brand.resolved"))).toEqual({
      brandId: "a030",
      pinned: true,
    });
  });

  it("paints the tab's pinned brand before its own profile answers", async () => {
    // sessionStorage is copied into a tab opened from a link, so the resolved
    // pin must survive that new tab even while its profile request is in flight.
    sessionStorage.setItem(
      "chatai.brand.resolved",
      JSON.stringify({ brandId: "a030", pinned: true }),
    );
    const { getUserDataCached } = await import("../../apis/getUserData");
    getUserDataCached.mockReturnValueOnce(new Promise(() => {}));

    render(
      <BrandProvider>
        <Probe />
        <PinProbe />
        <WorkspacesProbe />
      </BrandProvider>,
    );

    expect(screen.getByTestId("probe")).toHaveTextContent("a030:Chat AI");
    expect(screen.getByTestId("pin")).toHaveTextContent("true:false");
    expect(screen.getByTestId("ws")).toHaveTextContent("false");
  });
});
