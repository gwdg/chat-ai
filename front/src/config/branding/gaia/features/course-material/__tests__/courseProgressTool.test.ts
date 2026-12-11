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

  it("returns every skill of the course, not only the weakest ones", async () => {
    const manySkills = Array.from({ length: 20 }, (_, index) => ({
      key: `skill${index}`,
      name: `Skill ${index}`,
      concept: `Skill ${index}`,
    }));
    mocks.ensureCourse.mockResolvedValue({
      id: "c",
      title: "C",
      skillsDoc: { skills: manySkills },
    });
    mocks.getCourseProfile.mockResolvedValue({
      overall: 4.2,
      skills: manySkills.map((skill, index) => ({
        skill: skill.key,
        level: index,
        attempts: 1,
        next_review: null,
      })),
    });

    const tool = courseProgressTool({ courseId: "c" });
    const answer = await tool.run(COURSE_PROGRESS_TOOL, {});

    expect(answer).toContain("All 20 skills, weakest first");
    for (const skill of manySkills) {
      expect(answer).toContain(`(skill${manySkills.indexOf(skill)}):`);
    }
  });

  it("reads the course named by the course argument", async () => {
    const otherCourse = {
      id: "d",
      title: "D",
      skillsDoc: {
        skills: [{ key: "rekursion", name: "Rekursion", concept: "Rekursion" }],
      },
    };
    mocks.ensureCourse.mockImplementation(async (courseId: string) =>
      courseId === "d" ? otherCourse : course,
    );
    mocks.getCourseProfile.mockResolvedValue({
      overall: 7.0,
      skills: [{ skill: "rekursion", level: 7.0, attempts: 3, next_review: null }],
    });

    const tool = courseProgressTool({ courseId: "c" });
    const answer = await tool.run(COURSE_PROGRESS_TOOL, { course: "d" });

    expect(mocks.ensureCourse).toHaveBeenCalledWith("d");
    expect(mocks.getCourseProfile).toHaveBeenCalledWith("d", ["rekursion"]);
    expect(answer).toContain("Course: D (d)");
    expect(answer).toContain("Rekursion (rekursion): 7.0/10");
  });

  it("does not invent levels when the service is unavailable", async () => {
    mocks.getCourseProfile.mockRejectedValue(new Error("offline"));
    const tool = courseProgressTool({ courseId: "c" });
    const answer = await tool.run(COURSE_PROGRESS_TOOL, {});
    expect(answer).toMatch(/not available/i);
    expect(answer).not.toMatch(/\d+\/10 \(/);
  });
});
