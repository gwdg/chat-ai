import { describe, expect, it } from "vitest";

import { getBrandProfile } from "../brands";
import {
  dataClassificationDefault,
  isDataClassificationActive,
  isDataClassificationConfidential,
  isDataClassificationEnabled,
  isDataClassificationForced,
  normalizeDataClassification,
} from "../dataClassification";

const state = (value, extra = {}) => ({
  id: "chat-1",
  settings: { data_classification: value, ...extra },
});

describe("data classification configuration", () => {
  it("is on for the Chat AI brand and off for the GAIA brand", () => {
    expect(isDataClassificationEnabled(getBrandProfile("chat-ai"))).toBe(true);
    expect(isDataClassificationEnabled(getBrandProfile("gaia"))).toBe(false);
  });

  it("is on and forced for the OHB brand", () => {
    const mpg = getBrandProfile("mpg-test");
    expect(isDataClassificationEnabled(mpg)).toBe(true);
    expect(isDataClassificationForced(mpg)).toBe(true);
    expect(dataClassificationDefault(mpg)).toBe("confidential");
  });

  it("defaults to confidential and accepts the public value", () => {
    const mpg = getBrandProfile("mpg-test");
    expect(normalizeDataClassification(undefined, mpg)).toBe("confidential");
    expect(normalizeDataClassification("public", mpg)).toBe("public");
    expect(normalizeDataClassification("nonsense", mpg)).toBe("confidential");
  });

  it("covers normal chats and, when forced, the Meta chat", () => {
    const mpg = getBrandProfile("mpg-test");
    expect(isDataClassificationActive(state("confidential"), mpg)).toBe(true);
    expect(
      isDataClassificationActive(
        { id: "meta-chat", isMetaChat: true, settings: {} },
        mpg,
      ),
    ).toBe(true);
    expect(
      isDataClassificationConfidential(state("confidential"), mpg),
    ).toBe(true);
    expect(
      isDataClassificationConfidential(state("public"), mpg),
    ).toBe(false);
  });
});
