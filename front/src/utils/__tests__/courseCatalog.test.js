import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  fetchPersona: vi.fn(),
  loadPersonaCatalog: vi.fn(),
}));

vi.mock("../personaCatalog", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    fetchPersona: mocks.fetchPersona,
    loadPersonaCatalog: mocks.loadPersonaCatalog,
  };
});

import {
  clearCourseCache,
  coursePersonaPath,
  ensureCourse,
  isLocalCourseSource,
  listCourses,
  loadCourse,
  loadCourseDocument,
} from "../courseCatalog";

const SKILLS = JSON.stringify({
  topics: [{ key: "t", name: "Topic" }],
  skills: [{ key: "s", topic_key: "t", name: "Skill" }],
});
const QUIZ = JSON.stringify({
  questions: [
    { type: "single_choice", question: "Q", answers: ["A"], correct: [1], skills: ["s"] },
  ],
});
const WORKED = JSON.stringify({
  format: "gaia-worked-examples",
  version: 1,
  worked_examples: [
    {
      id: "we-1",
      title: "Worked example",
      infotext: "Watch.",
      skills: ["s"],
      attachments: ["trace.png"],
      content: [{ type: "step", heading: "One", thoughts: "Text", example: "Code" }],
    },
  ],
});

const personaData = {
  title: "C-Programmierung",
  subtitle: "A course",
  messages: [{ role: "system", content: "Tutor" }],
  course: {
    id: "c-programmierung",
    title: "C",
    language: "de",
    baseUrl: "c-programmierung/",
    skills: "skills.json",
    quiz: "quiz.json",
    overviews: { skills: "skills.html", quiz: "quiz.html" },
    lernseiten: [
      { skill: "s", file: "lernseiten/page.html", title: "Page one" },
      "lernseiten/two.html",
    ],
  },
};

function mockFetch() {
  vi.spyOn(globalThis, "fetch").mockImplementation(async (url) => {
    const text = String(url);
    if (text.endsWith("/skills.json")) {
      return new Response(SKILLS, { status: 200 });
    }
    if (text.endsWith("/quiz.json")) {
      return new Response(QUIZ, { status: 200 });
    }
    if (text.endsWith("/page.html")) {
      return new Response("<html>page</html>", { status: 200 });
    }
    return new Response("missing", { status: 404 });
  });
}

beforeEach(() => {
  clearCourseCache();
  mocks.fetchPersona.mockReset();
  mocks.loadPersonaCatalog.mockReset();
  vi.restoreAllMocks();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("courseCatalog paths", () => {
  it("maps a course id to its persona path and rejects traversal", () => {
    expect(coursePersonaPath("c-programmierung")).toBe(
      "courses/c-programmierung.json",
    );
    expect(coursePersonaPath("courses/x.json")).toBe("courses/x.json");
    expect(() => coursePersonaPath("../x")).toThrow();
    expect(() => coursePersonaPath("courses//x.json")).toThrow();
  });

  it("maps a course id to the course directory when one is configured", () => {
    vi.stubEnv("VITE_COURSE_BASE_PATH", "/course-source/");

    expect(isLocalCourseSource()).toBe(true);
    expect(coursePersonaPath("c-programmierung")).toBe(
      "c-programmierung.json",
    );
    expect(coursePersonaPath("courses/x.json")).toBe("courses/x.json");
  });
});
describe("listCourses", () => {
  it("keeps course personas only, deduplicated and sorted by title", async () => {
    mocks.loadPersonaCatalog.mockResolvedValue([
      {
        path: "courses/c-programmierung.json",
        title: "C-Programmierung",
        description: "Grundlagen",
        course: { id: "c-programmierung", title: "Programmierung" },
      },
      {
        path: "courses/c-programmierung-copy.json",
        title: "Copy",
        course: { id: "c-programmierung", title: "Copy" },
      },
      {
        path: "courses/c-algebra.json",
        title: "Algebra",
        course: { id: "c-algebra", title: "" },
      },
      { path: "personas/tutor.json", title: "Tutor", course: null },
    ]);

    await expect(listCourses()).resolves.toEqual([
      {
        id: "c-algebra",
        path: "courses/c-algebra.json",
        title: "Algebra",
        description: "",
      },
      {
        id: "c-programmierung",
        path: "courses/c-programmierung.json",
        title: "Programmierung",
        description: "Grundlagen",
      },
    ]);
  });

  it("reads the configured course directory instead of the persona catalog", async () => {
    vi.stubEnv("VITE_COURSE_BASE_PATH", "/course-source/");
    vi.stubEnv(
      "VITE_COURSE_PATHS",
      JSON.stringify(["c-programmierung.json", "c-algebra.json"]),
    );
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      const file = url.split("/").pop();
      if (file === "c-programmierung.json") {
        return new Response(
          JSON.stringify({
            title: "C-Programmierung",
            subtitle: "Grundlagen",
            course: { id: "c-programmierung", title: "Programmierung" },
          }),
          { status: 200 },
        );
      }
      if (file === "c-algebra.json") {
        return new Response(
          JSON.stringify({
            title: "Algebra",
            course: { id: "c-algebra", title: "" },
          }),
          { status: 200 },
        );
      }
      return new Response("missing", { status: 404 });
    });

    await expect(listCourses()).resolves.toEqual([
      {
        id: "c-algebra",
        path: "c-algebra.json",
        title: "Algebra",
        description: "",
      },
      {
        id: "c-programmierung",
        path: "c-programmierung.json",
        title: "Programmierung",
        description: "Grundlagen",
      },
    ]);
    expect(mocks.loadPersonaCatalog).not.toHaveBeenCalled();
  });
});

describe("loadCourse", () => {
  it("resolves assets from baseUrl and normalizes the course", async () => {
    mocks.fetchPersona.mockResolvedValue({
      entry: {
        title: "C-Programmierung",
        description: "A course",
        category: "courses",
        url: "https://raw.example/repo/main/courses/c-programmierung.json",
      },
      data: personaData,
    });
    mockFetch();

    const course = await loadCourse("c-programmierung");

    expect(course.id).toBe("c-programmierung");
    expect(course.title).toBe("C");
    expect(course.baseUrl).toBe(
      "https://raw.example/repo/main/courses/c-programmierung/",
    );
    expect(course.overviews).toEqual({
      skills:
        "https://raw.example/repo/main/courses/c-programmierung/skills.html",
      quiz: "https://raw.example/repo/main/courses/c-programmierung/quiz.html",
    });
    expect(course.lernseiten).toEqual([
      expect.objectContaining({ skill: "s", title: "Page one" }),
      expect.objectContaining({ skill: "", title: "two" }),
    ]);
    expect(course.questions).toHaveLength(1);
    expect(course.stats.questions).toBe(1);
  });

  it("loads worked examples and resolves their attachments", async () => {
    mocks.fetchPersona.mockResolvedValue({
      entry: { url: "https://raw.example/courses/c.json" },
      data: {
        ...personaData,
        course: { ...personaData.course, workedExamples: "worked-examples.json" },
      },
    });
    vi.spyOn(globalThis, "fetch").mockImplementation(async (url) => {
      const text = String(url);
      if (text.endsWith("/skills.json")) return new Response(SKILLS, { status: 200 });
      if (text.endsWith("/quiz.json")) return new Response(QUIZ, { status: 200 });
      if (text.endsWith("/worked-examples.json")) {
        return new Response(WORKED, { status: 200 });
      }
      return new Response("missing", { status: 404 });
    });

    const course = await loadCourse("c");

    expect(course.workedExamples).toHaveLength(1);
    expect(course.workedExamples[0].attachmentUrls).toEqual({
      "trace.png": "https://raw.example/courses/c-programmierung/trace.png",
    });
    expect(course.stats.workedExamples).toBe(1);
  });

  it("resolves assets of a locally served persona directory", async () => {
    mocks.fetchPersona.mockResolvedValue({
      entry: {
        title: "C-Programmierung",
        description: "A course",
        category: "courses",
        // A local persona library is served from this root-relative path,
        // which is not a valid URL base by itself.
        url: "/persona-source/courses/c-programmierung.json",
      },
      data: personaData,
    });
    mockFetch();

    const course = await loadCourse("c-programmierung");

    expect(course.baseUrl).toBe(
      `${window.location.origin}/persona-source/courses/c-programmierung/`,
    );
    expect(course.overviews.skills).toBe(
      `${window.location.origin}/persona-source/courses/c-programmierung/skills.html`,
    );
    expect(globalThis.fetch).toHaveBeenCalledWith(
      `${window.location.origin}/persona-source/courses/c-programmierung/skills.json`,
      expect.anything(),
    );
  });

  it("loads a course from the configured course directory", async () => {
    vi.stubEnv("VITE_COURSE_BASE_PATH", "/course-source/");
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith("/course-source/c-programmierung.json")) {
        return new Response(JSON.stringify(personaData), { status: 200 });
      }
      if (url.endsWith("/skills.json")) {
        return new Response(SKILLS, { status: 200 });
      }
      if (url.endsWith("/quiz.json")) {
        return new Response(QUIZ, { status: 200 });
      }
      return new Response("missing", { status: 404 });
    });

    const course = await loadCourse("c-programmierung");

    expect(mocks.fetchPersona).not.toHaveBeenCalled();
    expect(course.personaPath).toBe("c-programmierung.json");
    expect(course.baseUrl).toBe(
      `${window.location.origin}/course-source/c-programmierung/`,
    );
    expect(globalThis.fetch).toHaveBeenCalledWith(
      `${window.location.origin}/course-source/c-programmierung/skills.json`,
      expect.anything(),
    );
  });

  it("falls back to a legacy persona course path", async () => {
    vi.stubEnv("VITE_COURSE_BASE_PATH", "/course-source/");
    mocks.fetchPersona.mockResolvedValue({
      entry: { url: "/persona-source/courses/c.json" },
      data: personaData,
    });
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes("/course-source/")) {
        return new Response("missing", { status: 404 });
      }
      if (url.endsWith("/skills.json")) {
        return new Response(SKILLS, { status: 200 });
      }
      if (url.endsWith("/quiz.json")) {
        return new Response(QUIZ, { status: 200 });
      }
      return new Response("missing", { status: 404 });
    });

    await loadCourse("courses/c.json");

    expect(mocks.fetchPersona).toHaveBeenCalledWith("courses/c.json");
  });

  it("caches a loaded course until cleared", async () => {
    mocks.fetchPersona.mockResolvedValue({
      entry: { url: "https://raw.example/courses/c.json" },
      data: personaData,
    });
    mockFetch();

    await loadCourse("c");
    await loadCourse("c");

    expect(mocks.fetchPersona).toHaveBeenCalledTimes(1);
  });

  it("refuses a persona without a course block", async () => {
    mocks.fetchPersona.mockResolvedValue({
      entry: { url: "https://raw.example/courses/c.json" },
      data: { title: "Plain persona" },
    });

    await expect(loadCourse("c")).rejects.toThrow("NOT_A_COURSE");
  });

  it("caches fetched documents", async () => {
    mockFetch();

    const first = await loadCourseDocument("https://raw.example/page.html");
    const second = await loadCourseDocument("https://raw.example/page.html");

    expect(first).toBe("<html>page</html>");
    expect(second).toBe(first);
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });
});

describe("ensureCourse", () => {
  it("shares one load between concurrent callers", async () => {
    mocks.fetchPersona.mockResolvedValue({
      entry: { url: "https://raw.example/courses/c.json" },
      data: personaData,
    });
    mockFetch();

    const [first, second] = await Promise.all([
      ensureCourse("c"),
      ensureCourse("c"),
    ]);

    expect(first).toBe(second);
    expect(mocks.fetchPersona).toHaveBeenCalledTimes(1);
  });

  it("forgets a failed load, so the next attempt can succeed", async () => {
    mocks.fetchPersona.mockRejectedValueOnce(new Error("offline"));
    await expect(ensureCourse("c")).rejects.toThrow("offline");

    mocks.fetchPersona.mockResolvedValue({
      entry: { url: "https://raw.example/courses/c.json" },
      data: personaData,
    });
    mockFetch();

    const course = await ensureCourse("c");
    expect(course.id).toBe("c-programmierung");
  });
});
