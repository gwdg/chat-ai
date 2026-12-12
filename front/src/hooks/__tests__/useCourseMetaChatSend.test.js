import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  loadCourse: vi.fn(),
  getCourseProfile: vi.fn(),
}));

vi.mock("../../apis/saiaGaia", () => ({
  getCourseProfile: mocks.getCourseProfile,
}));
vi.mock("../../utils/courseCatalog", () => ({
  loadCourse: mocks.loadCourse,
}));

import { createCourseToolRunner } from "../useCourseMetaChatSend";

const course = {
  id: "c",
  title: "C-Programmierung",
  skillsDoc: {
    skills: [
      { key: "zeiger", name: "Zeiger", topicKey: "grundlagen" },
      { key: "malloc", name: "Speicher", topicKey: "grundlagen" },
    ],
  },
  groups: [
    { topic: { key: "grundlagen", name: "Grundlagen" }, skills: [] },
  ],
};

beforeEach(() => {
  mocks.loadCourse.mockReset();
  mocks.getCourseProfile.mockReset();
  mocks.loadCourse.mockResolvedValue(course);
});

describe("createCourseToolRunner course progress", () => {
  it("reads the learner's levels for a course title", async () => {
    mocks.getCourseProfile.mockResolvedValue({
      overall: 6,
      skills: [
        { skill: "zeiger", level: 9, attempts: 3, correct: 3 },
        { skill: "malloc", level: 3, attempts: 2, correct: 1 },
      ],
    });
    const runner = createCourseToolRunner({
      courses: [
        { id: "c", title: "C-Programmierung" },
        { id: "d", title: "Datenbanken" },
      ],
      consent: true,
    });

    const result = JSON.parse(
      await runner("get_course_progress", { course: "c-programmierung" }),
    );

    expect(mocks.getCourseProfile).toHaveBeenCalledWith("c", [
      "zeiger",
      "malloc",
    ]);
    expect(result).toMatchObject({
      consent: true,
      course: { id: "c", title: "C-Programmierung" },
      summary: { skills: 2, practised: 2, mastered: 1, averageLevel: 6 },
    });
    expect(result.skills[0]).toMatchObject({
      name: "Zeiger",
      level: 9,
      mastered: true,
    });
  });

  it("finds a course from a slightly different spelling", async () => {
    mocks.loadCourse.mockResolvedValueOnce({
      ...course,
      id: "c-programmierung",
      title: "C-Programmierung",
    });
    mocks.getCourseProfile.mockResolvedValue({ skills: [] });
    const runner = createCourseToolRunner({
      courses: [
        { id: "c-programmierung", title: "C-Programmierung" },
        { id: "datenbanken", title: "Datenbanken" },
      ],
      consent: true,
    });

    const result = JSON.parse(
      await runner("get_course_progress", { course: "C-programmieren" }),
    );

    expect(result.course).toMatchObject({
      id: "c-programmierung",
      title: "C-Programmierung",
    });
  });

  it("names the skills but no levels without consent", async () => {
    const runner = createCourseToolRunner({
      courses: [{ id: "c", title: "C-Programmierung" }],
      consent: false,
    });

    const result = JSON.parse(
      await runner("get_course_progress", { course: "c" }),
    );

    expect(mocks.getCourseProfile).not.toHaveBeenCalled();
    expect(result.consent).toBe(false);
    expect(result.skills.map((row) => row.name)).toEqual([
      "Speicher",
      "Zeiger",
    ]);
  });

  it("explains an unknown course instead of guessing", async () => {
    const runner = createCourseToolRunner({ courses: [], consent: true });
    const result = await runner("get_course_progress", { course: "nope" });
    expect(result).toContain("Unknown course");
  });
});
