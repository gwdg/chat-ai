import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  ensureCourse: vi.fn(),
  getCourseProfile: vi.fn(),
}));

vi.mock("../../../../../../utils/courseCatalog", () => ({
  ensureCourse: mocks.ensureCourse,
}));
vi.mock("../../../../../../apis/saiaGaia", () => ({
  getCourseProfile: mocks.getCourseProfile,
}));

import {
  COURSE_PROGRESS_TOOL,
  courseProgressTool,
} from "../courseProgressTool";

const course = {
  id: "c",
  title: "C",
  skillsDoc: {
    skills: [
      { key: "zeiger", name: "Zeiger verstehen", concept: "Zeiger" },
      { key: "felder", name: "Felder", concept: "Felder" },
    ],
  },
};

beforeEach(() => {
  mocks.ensureCourse.mockReset();
  mocks.getCourseProfile.mockReset();
  mocks.ensureCourse.mockResolvedValue(course);
});

describe("courseProgressTool", () => {
  it("returns the weakest skills with their numeric level", async () => {
    mocks.getCourseProfile.mockResolvedValue({
      overall: 3.5,
      skills: [
        { skill: "zeiger", level: 1.2, attempts: 2, next_review: null },
        { skill: "felder", level: 5.0, attempts: 1, next_review: null },
      ],
    });
    const tool = courseProgressTool({ courseId: "c" });
    const answer = await tool.run(COURSE_PROGRESS_TOOL, {});

    expect(mocks.getCourseProfile).toHaveBeenCalledWith("c", [
      "zeiger",
      "felder",
    ]);
    expect(answer).toContain("Overall level: 3.5/10");
    expect(answer).toContain("Zeiger verstehen (zeiger): 1.2/10");
  });

  it("narrows to a requested skill", async () => {
    mocks.getCourseProfile.mockResolvedValue({
      overall: 3.5,
      skills: [
        { skill: "zeiger", level: 1.2, attempts: 2, next_review: null },
        { skill: "felder", level: 5.0, attempts: 1, next_review: null },
      ],
    });
    const tool = courseProgressTool({ courseId: "c" });
    const answer = await tool.run(COURSE_PROGRESS_TOOL, { skill: "Felder" });

    expect(answer).toContain("Felder (felder): 5.0/10");
    expect(answer).not.toContain("Zeiger verstehen (zeiger)");
  });

  it("does not invent levels when the service is unavailable", async () => {
    mocks.getCourseProfile.mockRejectedValue(new Error("offline"));
    const tool = courseProgressTool({ courseId: "c" });
    const answer = await tool.run(COURSE_PROGRESS_TOOL, {});
    expect(answer).toMatch(/not available/i);
    expect(answer).not.toMatch(/\d+\/10 \(/);
  });
});
