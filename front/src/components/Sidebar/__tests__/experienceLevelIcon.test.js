import { Compass, Sparkles, Sprout } from "lucide-react";
import { describe, expect, it } from "vitest";

import { experienceLevelIcon } from "../experienceLevelIcon";

describe("experienceLevelIcon", () => {
  it("names each level with its own icon", () => {
    expect(experienceLevelIcon("beginner")).toBe(Sprout);
    expect(experienceLevelIcon("intermediate")).toBe(Compass);
    expect(experienceLevelIcon("advanced")).toBe(Sparkles);
    // An unknown value falls back to the simplest level.
    expect(experienceLevelIcon("bogus")).toBe(Sprout);
  });
});
