import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { useCourseMistakes } from "../useCourseMistakes";

beforeEach(() => {
  localStorage.clear();
});

describe("useCourseMistakes", () => {
  it("records, resolves and clears wrong answers in this browser", () => {
    const { result } = renderHook(() => useCourseMistakes({ id: "c" }));

    act(() => result.current.record("q1"));
    act(() => result.current.record("q1"));
    act(() => result.current.record("q2"));

    expect(result.current.ids.sort()).toEqual(["q1", "q2"]);
    expect(result.current.count).toBe(2);
    expect(
      JSON.parse(localStorage.getItem("chatai.course.mistakes.v1:c")).q1.wrong,
    ).toBe(2);

    act(() => result.current.markCorrect("q1"));
    expect(result.current.ids).toContain("q1");
    expect(result.current.entries.q1.intervalDays).toBe(1);
    expect(result.current.dueIds).not.toContain("q1");

    act(() => result.current.resolve("q1"));
    expect(result.current.ids).toEqual(["q2"]);

    act(() => result.current.clear());
    expect(result.current.count).toBe(0);
    expect(localStorage.getItem("chatai.course.mistakes.v1:c")).toBeNull();
  });
});
