import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import i18n from "../../../i18n";
import { parseSkillsDocument } from "../../../utils/gaiaContent";

vi.mock("react-redux", () => ({
  useSelector: (selector) =>
    selector({ user_settings: {}, interface_settings: {} }),
}));
vi.mock("../../../apis/saiaGaia", () => ({
  getCourseStatistics: vi.fn(),
}));
vi.mock("../../../utils/courseCatalog", () => ({
  loadCourseDocument: vi.fn(),
}));

import { getCourseStatistics } from "../../../apis/saiaGaia";
import { loadCourseDocument } from "../../../utils/courseCatalog";
import CourseLearningPageReview from "../CourseLearningPageReview";

const skillsDoc = parseSkillsDocument({
  topics: [{ key: "intro", name: "Intro" }],
  skills: [
    {
      key: "hello",
      topic_key: "intro",
      name: "Hello",
      prerequisites: [],
    },
  ],
});

const course = {
  id: "c",
  skillsDoc,
  groups: skillsDoc.groups,
  lernseiten: [
    {
      skill: "hello",
      title: "Hello page",
      url: "https://example.org/hello.html",
    },
  ],
};

beforeEach(async () => {
  await i18n.changeLanguage("en");
  getCourseStatistics.mockReset();
  getCourseStatistics.mockResolvedValue({
    materials: [
      {
        kind: "lernseite",
        item: "https://example.org/hello.html",
        skill: "hello",
        views: 4,
        learners: 2,
        last_viewed: 100,
      },
    ],
    skills: [],
    questions: [],
  });
  loadCourseDocument.mockReset();
  loadCourseDocument.mockResolvedValue("<html><body>Preview</body></html>");
});

describe("CourseLearningPageReview", () => {
  it("shows usage and previews the clicked page", async () => {
    render(<CourseLearningPageReview course={course} />);

    expect(await screen.findByText("Hello page")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Hello page" }));

    expect(loadCourseDocument).toHaveBeenCalledWith(
      "https://example.org/hello.html",
    );
    expect(await screen.findByTitle("Hello page")).toBeInTheDocument();
  });

  it("keeps the pages usable when the statistics are unavailable", async () => {
    getCourseStatistics.mockRejectedValue(new Error("offline"));
    render(<CourseLearningPageReview course={course} />);

    expect(
      await screen.findByText("Usage statistics are not available right now."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hello page" })).toBeInTheDocument();
  });
});
