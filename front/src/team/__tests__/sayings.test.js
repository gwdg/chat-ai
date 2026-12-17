import { describe, expect, it } from "vitest";

import { catalogueFor } from "../catalogue";
import {
  DEFAULT_TEAM_SAYING,
  profileSayingFor,
  sayingForParticipant,
  sayingText,
} from "../sayings";

describe("team sayings", () => {
  it("stores an English and German saying for every catalogue character", () => {
    for (const entry of catalogueFor("en")) {
      expect(entry.saying.en).toBeTruthy();
      expect(entry.saying.de).toBeTruthy();
    }
    expect(profileSayingFor("ada", "Ada Lovelace")).toEqual({
      en: "The elegant next question:",
      de: "Die elegante nächste Frage:",
    });
    expect(profileSayingFor("", "Master Yoda")?.de).toBe(
      "Hmm. Fragen könntest du:",
    );
  });

  it("uses a stored participant saying first and falls back by language", () => {
    expect(
      sayingForParticipant(
        { slug: "ada", name: "Ada Lovelace", saying: { en: "Custom EN", de: "Eigene DE" } },
        "de",
      ),
    ).toBe("Eigene DE");
    expect(sayingForParticipant({ slug: "ada" }, "en")).toBe(
      "The elegant next question:",
    );
    expect(sayingForParticipant({ name: "Nobody" }, "de")).toBe(
      DEFAULT_TEAM_SAYING.de,
    );
    expect(sayingText(DEFAULT_TEAM_SAYING, "en")).toBe("My suggestion");
  });
});
