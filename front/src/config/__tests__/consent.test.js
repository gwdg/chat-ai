import { describe, expect, it } from "vitest";

import {
  brandConsentPurposeState,
  brandConsentGate,
  CHAT_CONTENT_CONSENT_PURPOSE,
  consentObjection,
  consentPurposes,
  consentText,
  defaultConsentAnswers,
  requiresBrandConsent,
} from "../consent";

const gate = {
  version: "2026-02",
  purposes: [
    { id: "surveys", label: { en: "Surveys", de: "Umfragen" } },
    { id: "logging", label: "Logging" },
    // Ignored: no usable id.
    { id: "", label: "Broken" },
    { label: "Also broken" },
  ],
};

describe("brand consent helpers", () => {
  it("returns the gate only when the brand declares one", () => {
    expect(brandConsentGate({ consentGate: gate })).toBe(gate);
    // Arrays and primitives never count as a gate.
    expect(brandConsentGate({ consentGate: [] })).toBeNull();
    expect(brandConsentGate({ consentGate: true })).toBeNull();
    expect(brandConsentGate({})).toBeNull();
    expect(brandConsentGate(null)).toBeNull();
  });

  it("keeps the purposes that have an id", () => {
    expect(consentPurposes(gate).map((purpose) => purpose.id)).toEqual([
      "surveys",
      "logging",
    ]);
    expect(consentPurposes(null)).toEqual([]);
  });

  it("defaults every purpose to off", () => {
    expect(defaultConsentAnswers(gate)).toEqual({
      surveys: false,
      logging: false,
    });
  });

  it("treats an objection as allowed until the user objects", () => {
    const objection = { id: "usage_analysis", label: "Object" };
    expect(consentObjection(gate)).toBeNull();
    expect(consentObjection({ objection })).toBe(objection);
    expect(consentObjection({ objection: { id: "" } })).toBeNull();
    expect(consentObjection({ objection: true })).toBeNull();
    expect(defaultConsentAnswers({ ...gate, objection })).toEqual({
      surveys: false,
      logging: false,
      usage_analysis: true,
    });
  });

  it("requires acceptance until a matching version is recorded", () => {
    const brand = { consentGate: gate };
    expect(requiresBrandConsent(brand, null)).toBe(true);
    expect(requiresBrandConsent(brand, { version: "2026-01" })).toBe(true);
    expect(requiresBrandConsent(brand, { version: "2026-02" })).toBe(false);
    // The stored version is compared as a string, so a number still matches.
    expect(
      requiresBrandConsent({ consentGate: { ...gate, version: 3 } }, { version: "3" }),
    ).toBe(false);
  });

  it("requires nothing when the brand has no gate", () => {
    expect(requiresBrandConsent({}, null)).toBe(false);
    expect(requiresBrandConsent({}, { version: "1" })).toBe(false);
  });

  it("grants a purpose only when the matching record answers true", () => {
    const brand = { consentGate: gate };
    expect(
      brandConsentPurposeState(brand, null, CHAT_CONTENT_CONSENT_PURPOSE),
    ).toEqual({ required: false, granted: true });

    const chatGate = {
      version: "2026-02",
      purposes: [{ id: CHAT_CONTENT_CONSENT_PURPOSE }],
    };
    const chatBrand = { consentGate: chatGate };
    expect(brandConsentPurposeState(chatBrand, null, CHAT_CONTENT_CONSENT_PURPOSE))
      .toEqual({ required: true, granted: false });
    expect(
      brandConsentPurposeState(
        chatBrand,
        { version: "2026-01", answers: { advanced_logging: true } },
        CHAT_CONTENT_CONSENT_PURPOSE,
      ),
    ).toEqual({ required: true, granted: false });
    expect(
      brandConsentPurposeState(
        chatBrand,
        { version: "2026-02", answers: { advanced_logging: false } },
        CHAT_CONTENT_CONSENT_PURPOSE,
      ),
    ).toEqual({ required: true, granted: false });
    expect(
      brandConsentPurposeState(
        chatBrand,
        { version: "2026-02", answers: { advanced_logging: true } },
        CHAT_CONTENT_CONSENT_PURPOSE,
      ),
    ).toEqual({ required: true, granted: true });
  });

  it("localizes a brand text value", () => {
    expect(consentText({ en: "Terms", de: "Bedingungen" }, "de-DE")).toBe(
      "Bedingungen",
    );
    expect(consentText({ en: "Terms" }, "de")).toBe("Terms");
    expect(consentText("plain", "de")).toBe("plain");
  });
});
