import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import i18n from "../../../i18n";
import CoursePlannerPanel from "../CoursePlannerPanel";
import { writePlanner } from "../../../utils/coursePlanner";

const courses = [{ id: "c", title: "C-Programmierung" }];

beforeEach(() => {
  localStorage.clear();
  writePlanner({ exams: [], next: [], notes: "" });
});

describe("CoursePlannerPanel", () => {
  it("stores an exam and a next action and shows them as upcoming", () => {
    render(<CoursePlannerPanel courses={courses} />);

    fireEvent.change(screen.getByLabelText("Exam or deadline"), {
      target: { value: "Klausur" },
    });
    fireEvent.change(screen.getByLabelText("Date"), {
      target: { value: "2027-02-01" },
    });
    const examSection = screen.getByText("Add an exam").closest("div");
    fireEvent.click(within(examSection).getByRole("button", { name: "Add" }));

    expect(screen.getByText("Exam: Klausur")).toBeInTheDocument();
    expect(
      JSON.parse(localStorage.getItem("chatai.course.planner.v1")).exams[0],
    ).toMatchObject({ title: "Klausur", date: "2027-02-01" });

    fireEvent.change(screen.getByLabelText("Next step"), {
      target: { value: "Blatt 4" },
    });
    const actionSection = screen.getByText("What's next").closest("div");
    fireEvent.click(within(actionSection).getByRole("button", { name: "Add" }));

    expect(screen.getByText("Blatt 4")).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Mark as done"));
    expect(
      JSON.parse(localStorage.getItem("chatai.course.planner.v1")).next[0].done,
    ).toBe(true);
  });

  it("stores a free note", () => {
    render(<CoursePlannerPanel courses={courses} />);
    fireEvent.change(screen.getByLabelText("Note"), {
      target: { value: "Fokus: Zeiger" },
    });
    expect(
      JSON.parse(localStorage.getItem("chatai.course.planner.v1")).notes,
    ).toBe("Fokus: Zeiger");
  });
});
