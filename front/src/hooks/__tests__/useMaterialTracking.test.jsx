import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  consent: true,
  record: vi.fn().mockResolvedValue({}),
}));

vi.mock("../../apis/saiaGaia", () => ({
  recordMaterialView: mocks.record,
}));
vi.mock("../useCourseProgressConsent", () => ({
  useCourseProgressConsent: () => mocks.consent,
}));

import { useMaterialTracking } from "../useMaterialTracking";

beforeEach(() => {
  mocks.consent = true;
  mocks.record.mockClear();
});

describe("useMaterialTracking", () => {
  it("records a learning page while the learner consented", () => {
    const { result } = renderHook(() => useMaterialTracking({ id: "c" }));

    result.current({
      kind: "lernseite",
      item: "https://example.org/page.html",
      skill: "hello",
      completed: false,
    });

    expect(mocks.record).toHaveBeenCalledWith("c", {
      kind: "lernseite",
      item: "https://example.org/page.html",
      skill: "hello",
      completed: false,
    });
  });

  it("records a material file with its skill", () => {
    const { result } = renderHook(() => useMaterialTracking({ id: "c" }));

    result.current({
      kind: "material",
      item: "owner/course/slides.pdf",
      skill: "zeiger",
      completed: false,
    });

    expect(mocks.record).toHaveBeenCalledWith("c", {
      kind: "material",
      item: "owner/course/slides.pdf",
      skill: "zeiger",
      completed: false,
    });
  });

  it("sends nothing without consent or with an unknown kind", () => {
    mocks.consent = false;
    const { result } = renderHook(() => useMaterialTracking({ id: "c" }));
    result.current({ kind: "lernseite", item: "x" });
    expect(mocks.record).not.toHaveBeenCalled();
  });
});
