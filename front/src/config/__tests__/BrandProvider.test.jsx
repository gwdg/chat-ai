import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";

vi.mock("../../apis/getUserData", () => ({
  getUserDataCached: vi.fn(async () => ({ brand: "UGOE" })),
}));

import { BRAND_OVERRIDE_KEY, BrandProvider, useBrand } from "../BrandProvider";
import BrandLogo from "../../components/Others/BrandLogo";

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
});
