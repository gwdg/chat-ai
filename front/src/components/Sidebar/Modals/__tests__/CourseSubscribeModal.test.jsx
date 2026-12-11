import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import CourseSubscribeModal from "../CourseSubscribeModal";

const mocks = vi.hoisted(() => ({
  listCourses: vi.fn(),
  subscribe: vi.fn(),
  unsubscribe: vi.fn(),
  subscriptions: [],
  notifySuccess: vi.fn(),
}));

vi.mock("../../../../utils/courseCatalog", () => ({
  listCourses: mocks.listCourses,
}));
vi.mock("../../../../utils/courseSubscriptions", () => ({
  useCourseSubscriptions: () => mocks.subscriptions,
  subscribeCourse: mocks.subscribe,
  unsubscribeCourse: mocks.unsubscribe,
}));

const courses = [
  {
    id: "c-programmierung",
    title: "Programmierung",
    description: "Grundlagen",
  },
  { id: "c-algebra", title: "Algebra" },
];

beforeEach(() => {
  mocks.listCourses.mockReset();
  mocks.subscribe.mockReset();
  mocks.unsubscribe.mockReset();
  mocks.notifySuccess.mockReset();
  mocks.subscriptions = [];
  mocks.listCourses.mockResolvedValue(courses);
});

describe("CourseSubscribeModal", () => {
  it("lists courses and subscribes one", async () => {
    render(
      <CourseSubscribeModal
        isOpen
        onClose={vi.fn()}
        notifySuccess={mocks.notifySuccess}
      />,
    );

    expect(await screen.findByText("Programmierung")).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Subscribe" })[0]);

    expect(mocks.subscribe).toHaveBeenCalledWith(courses[0]);
    expect(mocks.notifySuccess).toHaveBeenCalledWith(
      "Subscribed to “Programmierung”.",
    );
  });

  it("marks subscribed courses and lets the user unsubscribe", async () => {
    mocks.subscriptions = [courses[0]];
    render(<CourseSubscribeModal isOpen onClose={vi.fn()} />);

    expect(await screen.findByText("Programmierung")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Subscribed" }));

    expect(mocks.unsubscribe).toHaveBeenCalledWith("c-programmierung");
  });

  it("filters the list", async () => {
    render(<CourseSubscribeModal isOpen onClose={vi.fn()} />);

    expect(await screen.findByText("Programmierung")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Search courses"), {
      target: { value: "algebra" },
    });

    expect(screen.queryByText("Programmierung")).not.toBeInTheDocument();
    expect(screen.getByText("Algebra")).toBeInTheDocument();
  });

  it("shows the catalogue error and retries it", async () => {
    mocks.listCourses.mockRejectedValueOnce(new Error("GitHub is down"));
    render(<CourseSubscribeModal isOpen onClose={vi.fn()} />);

    expect(
      await screen.findByText("Courses could not be loaded: GitHub is down"),
    ).toBeInTheDocument();

    mocks.listCourses.mockResolvedValueOnce(courses);
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    await waitFor(() =>
      expect(mocks.listCourses).toHaveBeenLastCalledWith({ force: true }),
    );
    expect(await screen.findByText("Programmierung")).toBeInTheDocument();
  });
});
