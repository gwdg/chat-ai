import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import i18n from "../../../i18n";
import { parseSkillsDocument } from "../../../utils/gaiaContent";

vi.mock("../../../hooks/useToast", () => ({
  useToast: () => ({ notifyError: vi.fn(), notifySuccess: vi.fn() }),
}));
vi.mock("../../../context/FilePreviewContext", () => ({
  useFilePreview: () => ({ openFilePreview: vi.fn() }),
}));
vi.mock("../../../hooks/useCourseKnowledge", () => ({
  useCourseKnowledge: () => ({
    status: "idle",
    payload: null,
    consent: false,
    reload: vi.fn(),
  }),
}));

import CourseSkillDetail from "../CourseSkillDetail";

const skillsDoc = parseSkillsDocument({
  topics: [{ key: "intro", name: "Intro" }],
  skills: [
    {
      key: "hello_world",
      topic_key: "intro",
      name: "Hello world",
      description: "Write your first program.",
      prerequisites: [],
    },
  ],
});

const course = {
  id: "c",
  persona: {},
  skillsDoc,
  groups: skillsDoc.groups,
  questions: [
    {
      id: "q1",
      type: "single_choice",
      question: "Which one?",
      answers: ["a", "b"],
      correct: [1],
      skills: ["hello_world"],
    },
  ],
  lernseiten: [
    {
      skill: "hello_world",
      title: "Hello page",
      url: "https://example.org/hello.html",
    },
  ],
};

beforeEach(async () => {
  await i18n.changeLanguage("en");
});

describe("CourseSkillDetail", () => {
  it("collects the skill's learning page, quiz and material in one place", async () => {
    render(
      <CourseSkillDetail
        course={course}
        skillKey="hello_world"
        onOpenLernseite={vi.fn()}
        onQuizSkill={vi.fn()}
        onChatSkill={vi.fn()}
      />,
    );

    expect(screen.getByText("Hello world")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Hello page/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Practise" })).toBeInTheDocument();
    expect(
      await screen.findByText("No material is tagged for this skill yet."),
    ).toBeInTheDocument();
  });

  it("hands the skill to the quiz, the chat and the learning path", async () => {
    const onOpenLernseite = vi.fn();
    const onQuizSkill = vi.fn();
    const onChatSkill = vi.fn();
    const onFocusSkill = vi.fn();
    render(
      <CourseSkillDetail
        course={course}
        skillKey="hello_world"
        onOpenLernseite={onOpenLernseite}
        onQuizSkill={onQuizSkill}
        onChatSkill={onChatSkill}
        onFocusSkill={onFocusSkill}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Hello page/ }));
    fireEvent.click(screen.getByRole("button", { name: "Practise" }));
    fireEvent.click(screen.getByRole("button", { name: "Ask" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Work on this skill" }),
    );

    expect(onOpenLernseite).toHaveBeenCalledWith(
      expect.objectContaining({ skill: "hello_world" }),
    );
    expect(onQuizSkill).toHaveBeenCalledWith(
      expect.objectContaining({ key: "hello_world" }),
    );
    expect(onChatSkill).toHaveBeenCalledWith(
      expect.objectContaining({ key: "hello_world" }),
    );
    expect(onFocusSkill).toHaveBeenCalledWith(
      expect.objectContaining({ key: "hello_world" }),
    );
  });
});
