import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { readAllCoursePlans, useCoursePlan } from "../useCoursePlan";

beforeEach(() => {
  localStorage.clear();
});

describe("useCoursePlan", () => {
  it("stores the goal, weekly sessions and focus per course", () => {
    const { result } = renderHook(() => useCoursePlan({ id: "c" }));

    act(() =>
      result.current.update({
        goalDate: "2027-02-01",
        weeklySessions: 4,
        focusSkill: "zeiger",
      }),
    );
    act(() => result.current.markSession());

    expect(result.current.plan).toMatchObject({
      goalDate: "2027-02-01",
      weeklySessions: 4,
      focusSkill: "zeiger",
    });
    expect(result.current.plan.lastSessionAt).toEqual(expect.any(Number));

    const all = readAllCoursePlans(["c", "d"]);
    expect(all[0]).toMatchObject({ courseId: "c", focusSkill: "zeiger" });
    expect(all[1].goalDate).toBe("");
  });
});
