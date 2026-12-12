import { beforeEach, describe, expect, it } from "vitest";

import {
  addExam,
  addNextAction,
  normalizePlanner,
  readPlanner,
  setPlannerNotes,
  toggleNextAction,
  upcomingItems,
  writePlanner,
} from "../coursePlanner";

beforeEach(() => {
  localStorage.clear();
  writePlanner({ exams: [], next: [], notes: "" });
});

describe("course planner", () => {
  it("drops malformed entries instead of failing", () => {
    expect(
      normalizePlanner({
        exams: [{ title: "" }, { title: "Klausur", date: "2027-02-01" }],
        next: [{ text: "  " }, { text: "Übungsblatt 4" }],
        notes: 7,
      }),
    ).toEqual({
      exams: [
        {
          id: expect.any(String),
          courseId: "",
          title: "Klausur",
          date: "2027-02-01",
          note: "",
        },
      ],
      next: [
        {
          id: expect.any(String),
          courseId: "",
          text: "Übungsblatt 4",
          due: "",
          done: false,
          doneAt: null,
        },
      ],
      notes: "7",
    });
  });

  it("stores exams and next actions across courses", () => {
    let planner = readPlanner();
    planner = addExam(planner, {
      courseId: "c",
      title: "Klausur",
      date: "2027-02-01",
    });
    planner = addNextAction(planner, {
      courseId: "c",
      text: "Blatt 4",
      due: "2026-12-20",
    });
    planner = addNextAction(planner, {
      courseId: "d",
      text: "Ohne Datum",
    });
    planner = setPlannerNotes(planner, "Fokus: Zeiger");
    writePlanner(planner);

    expect(readPlanner().exams).toHaveLength(1);
    expect(readPlanner().notes).toBe("Fokus: Zeiger");

    const upcoming = upcomingItems(
      readPlanner(),
      [
        { id: "c", title: "C-Programmierung" },
        { id: "d", title: "Datenbanken" },
      ],
      new Date("2026-12-12T12:00:00").getTime(),
    );
    expect(upcoming.map((item) => item.text || item.title)).toEqual([
      "Blatt 4",
      "Klausur",
      "Ohne Datum",
    ]);
    expect(upcoming[0]).toMatchObject({
      kind: "next",
      courseTitle: "C-Programmierung",
      daysLeft: 8,
      overdue: false,
    });
    expect(upcoming[1]).toMatchObject({ kind: "exam", daysLeft: 51 });
    expect(upcoming[2].daysLeft).toBeNull();

    const nextId = readPlanner().next[0].id;
    const done = toggleNextAction(readPlanner(), nextId, true);
    expect(done.next[0]).toMatchObject({ done: true });
    expect(upcomingItems(done, [], Date.now())).toHaveLength(2);
  });

  it("marks an overdue entry", () => {
    const planner = addNextAction(
      { exams: [], next: [], notes: "" },
      { text: "Nachholen", due: "2026-12-01" },
    );
    expect(
      upcomingItems(planner, [], new Date("2026-12-12T12:00:00").getTime())[0],
    ).toMatchObject({ overdue: true, daysLeft: -11 });
  });
});
