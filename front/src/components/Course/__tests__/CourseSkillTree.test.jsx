import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../../hooks/useToast", () => ({
  useToast: () => ({ notifyError: vi.fn(), notifySuccess: vi.fn() }),
}));
vi.mock("../../../context/FilePreviewContext", () => ({
  useFilePreview: () => ({ openFilePreview: vi.fn() }),
}));

import i18n from "../../../i18n";
import CourseSkillTree from "../CourseSkillTree";

const skill = (key, topicKey, prerequisites = []) => ({
  key,
  topicKey,
  name: key,
  concept: key,
  description: `${key} description`,
  prerequisites,
  prerequisiteSkills: prerequisites.map((prerequisite) => ({
    key: prerequisite,
    name: prerequisite,
    known: true,
  })),
});

const course = {
  skillsDoc: {
    skills: [
      skill("a", "one"),
      skill("b", "one", ["a"]),
      skill("c", "two"),
    ],
  },
  groups: [
    { topic: { key: "one", name: "One" }, skills: [] },
    { topic: { key: "two", name: "Two" }, skills: [] },
  ],
  questions: [],
  lernseiten: [],
};

beforeEach(async () => {
  await i18n.changeLanguage("en");
});

describe("CourseSkillTree", () => {
  it("draws one node per skill and shows the prerequisite detail", () => {
    render(<CourseSkillTree course={course} />);

    expect(screen.getByTitle(/^a —/)).toBeInTheDocument();
    fireEvent.click(screen.getByTitle(/^b —/));

    expect(screen.getByText("b description")).toBeInTheDocument();
    expect(screen.getByText(/needs: a/i)).toBeInTheDocument();
  });

  it("hands the selected skill to the chat action", () => {
    const onChatSkill = vi.fn();
    render(<CourseSkillTree course={course} onChatSkill={onChatSkill} />);

    fireEvent.click(screen.getByTitle(/^a —/));
    fireEvent.click(screen.getByRole("button", { name: /^ask$/i }));

    expect(onChatSkill).toHaveBeenCalledWith(
      expect.objectContaining({ key: "a" }),
    );
  });

  it("filters the tree to one topic", () => {
    render(<CourseSkillTree course={course} />);

    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "two" },
    });

    expect(screen.getByTitle(/^c —/)).toBeInTheDocument();
    expect(screen.queryByTitle(/^a —/)).toBeNull();
  });
});
