import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { ensureCourse } = vi.hoisted(() => ({
  ensureCourse: vi.fn(),
}));
vi.mock("../../../utils/courseCatalog", () => ({ ensureCourse }));
vi.mock("../../../hooks/useCourseProgressConsent", () => ({
  useCourseProgressConsent: () => false,
}));
vi.mock("../../Conversation/MessageAssistant/MarkdownRenderer", () => ({
  default: ({ children }) => <div>{children}</div>,
}));

import i18n from "../../../i18n";
import CourseWorkedExampleBlock from "../../../config/branding/gaia/features/course-material/CourseWorkedExampleBlock";

const course = {
  id: "c",
  title: "C",
  skillsDoc: { skills: [{ key: "arrays", name: "Arrays" }] },
  workedExamples: [
    {
      id: "we-1",
      title: "Sum a list",
      status: "active",
      infotext: "Watch the example.",
      skills: ["arrays"],
      content: [
        { id: "s", type: "step", heading: "Secret step", thoughts: "Secret thought" },
        { id: "q", type: "question", question: "Secret question", answer: "Secret answer" },
      ],
    },
  ],
};

const renderBlock = (source) =>
  render(
    <MemoryRouter>
      <CourseWorkedExampleBlock source={source} />
    </MemoryRouter>,
  );

beforeEach(async () => {
  await i18n.changeLanguage("en");
  ensureCourse.mockReset();
  ensureCourse.mockResolvedValue(course);
});

describe("CourseWorkedExampleBlock", () => {
  it("renders the public card and links to the player", async () => {
    renderBlock('{"course":"c","id":"we-1"}');
    expect(await screen.findByText("Sum a list")).toBeInTheDocument();
    expect(screen.getByText("Watch the example.")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /open on course page/i }),
    ).toHaveAttribute(
      "href",
      "/course/c?tab=worked-examples&example=we-1",
    );
    expect(screen.queryByText(/Secret thought/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Secret answer/)).not.toBeInTheDocument();
  });

  it("starts the player directly inside the chat card", async () => {
    renderBlock('{"course":"c","id":"we-1"}');
    expect(await screen.findByText("Sum a list")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^start$/i }));
    expect(screen.getByText("Watch the example.")).toBeInTheDocument();
    // The first step is revealed on start, so the tutor has visible content.
    expect(screen.getAllByText("Secret step").length).toBeGreaterThan(0);
    expect(
      screen.getByRole("button", { name: /^continue$/i }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Secret question/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Secret answer/)).not.toBeInTheDocument();
  });

  it("reports a malformed or missing example without rendering content", async () => {
    const { unmount } = renderBlock("not json");
    expect(screen.getByText(/could not be loaded/i)).toBeInTheDocument();
    unmount();

    renderBlock('{"course":"c","id":"gone"}');
    expect(await screen.findByText(/no longer part of the course/i)).toBeInTheDocument();
  });
});
