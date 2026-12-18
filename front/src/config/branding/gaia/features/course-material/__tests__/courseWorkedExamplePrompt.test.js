import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  ensureCourse: vi.fn(),
}));

vi.mock("../../../../../../utils/courseCatalog", () => ({
  ensureCourse: mocks.ensureCourse,
}));

import {
  COURSE_WORKED_EXAMPLE_TOOL,
  findWorkedExample,
  formatWorkedExampleToolResult,
  parseWorkedExampleFence,
  pickCourseWorkedExample,
  workedExampleFenceFor,
} from "../courseWorkedExamplePrompt";
import { courseWorkedExampleTool } from "../courseWorkedExampleTool";

const course = {
  id: "c",
  title: "C",
  skillsDoc: {
    skills: [{ key: "arrays", name: "Arrays" }],
  },
  workedExamples: [
    {
      id: "we-1",
      title: "Sum a list",
      status: "active",
      infotext: "Trace a loop.",
      tutorPrompt: "Secret tutor prompt",
      skills: ["arrays"],
      content: [
        {
          id: "s1",
          type: "step",
          heading: "First step",
          thoughts: "Secret thought",
          example: "Secret example",
          instruction: "Secret instruction",
        },
        {
          id: "q1",
          type: "question",
          question: "Secret question",
          answer: "Secret reference answer",
          instruction: "Secret question instruction",
        },
      ],
    },
    {
      id: "we-draft",
      title: "Draft",
      status: "draft",
      content: [{ id: "s", type: "step", heading: "Draft" }],
    },
  ],
};

beforeEach(() => {
  mocks.ensureCourse.mockReset();
  mocks.ensureCourse.mockResolvedValue(course);
});

describe("worked-example chat helpers", () => {
  it("parses only the course and id from a fence", () => {
    expect(
      parseWorkedExampleFence(
        JSON.stringify({ course: "c", id: "we-1", title: "ignored" }),
      ),
    ).toEqual({ course: "c", id: "we-1" });
    expect(parseWorkedExampleFence("not json")).toBeNull();
  });

  it("finds and picks active examples", () => {
    expect(findWorkedExample(course, "we-1")?.title).toBe("Sum a list");
    expect(findWorkedExample(course, "we-draft")).toBeNull();
    expect(pickCourseWorkedExample(course, { skill: "Arrays" })?.id).toBe("we-1");
    expect(pickCourseWorkedExample(course, { search: "trace" })?.id).toBe("we-1");
  });

  it("keeps steps, future events and tutor-only fields out of the tool result", () => {
    const result = formatWorkedExampleToolResult({
      course,
      example: course.workedExamples[0],
    });
    expect(result).toContain("Sum a list");
    expect(result).toContain("Arrays");
    expect(result).toContain(workedExampleFenceFor(course, course.workedExamples[0]));
    expect(result).not.toContain("Secret");
    expect(result).not.toContain("First step");
  });

  it("runs the tool and returns the block", async () => {
    const tool = courseWorkedExampleTool({ courseId: "c" });
    const answer = await tool.run(COURSE_WORKED_EXAMPLE_TOOL, { skill: "Arrays" });
    expect(answer).toContain('"id":"we-1"');
    expect(mocks.ensureCourse).toHaveBeenCalledWith("c");
  });

  it("answers helpfully when the course has no worked examples", async () => {
    mocks.ensureCourse.mockResolvedValue({ ...course, workedExamples: [] });
    const tool = courseWorkedExampleTool({ courseId: "c" });
    const answer = await tool.run(COURSE_WORKED_EXAMPLE_TOOL, {});
    expect(answer).toMatch(/no worked examples/i);
  });
});
