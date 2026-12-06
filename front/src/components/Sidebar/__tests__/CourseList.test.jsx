import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import CourseList from "../CourseList";

const mocks = vi.hoisted(() => ({
  openModal: vi.fn(),
  navigate: vi.fn(),
  pathname: "/chat",
  dispatch: vi.fn(),
  unsubscribe: vi.fn(),
  subscriptions: [],
}));

vi.mock("react-redux", () => ({
  useSelector: (selector) =>
    selector({ interface_settings: { dark_mode: false } }),
  useDispatch: () => mocks.dispatch,
}));
vi.mock("react-router", () => ({
  useNavigate: () => mocks.navigate,
  useLocation: () => ({ pathname: mocks.pathname }),
}));
vi.mock("../../../modals/ModalContext", () => ({
  useModal: () => ({ openModal: mocks.openModal }),
}));
vi.mock("../../../Redux/reducers/interfaceSettingsSlice", () => ({
  selectCollapsedTopics: () => [],
  toggleTopic: (id) => ({ type: "toggleTopic", id }),
}));
vi.mock("../../../utils/courseSubscriptions", () => ({
  useCourseSubscriptions: () => mocks.subscriptions,
  unsubscribeCourse: mocks.unsubscribe,
}));

const courses = [
  {
    id: "c-programmierung",
    title: "Programmierung",
    description: "Grundlagen der Programmierung",
  },
  { id: "c-algebra", title: "Algebra" },
];

beforeEach(() => {
  mocks.openModal.mockReset();
  mocks.navigate.mockReset();
  mocks.pathname = "/chat";
  mocks.dispatch.mockReset();
  mocks.unsubscribe.mockReset();
  mocks.subscriptions = [];
});

describe("CourseList", () => {
  it("offers the subscribe dialog when no course is subscribed", () => {
    render(<CourseList />);

    expect(screen.getByText("Courses")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Subscribe to your first course"));

    expect(mocks.openModal).toHaveBeenCalledWith("courseSubscribe");
  });

  it("subscribes another course from the header", () => {
    render(<CourseList />);

    fireEvent.click(
      screen.getByRole("button", { name: "Subscribe to a course" }),
    );

    expect(mocks.openModal).toHaveBeenCalledWith("courseSubscribe");
  });

  it("lists subscriptions and opens a course page", () => {
    mocks.subscriptions = courses;
    render(<CourseList />);

    expect(screen.getByText("Programmierung")).toBeInTheDocument();
    expect(
      screen.getByText("Grundlagen der Programmierung"),
    ).toBeInTheDocument();
    expect(screen.getByText("Algebra")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Algebra"));

    expect(mocks.navigate).toHaveBeenCalledWith("/course/c-algebra");
  });

  it("marks the open course like the other sidebar rows", () => {
    mocks.subscriptions = courses;
    mocks.pathname = "/course/c-programmierung";
    render(<CourseList />);

    expect(
      screen.getByText("Programmierung").closest(".group")?.className,
    ).toContain("bg-base-200 shadow-sm");
  });

  it("unsubscribes from the row menu", async () => {
    mocks.subscriptions = courses;
    render(<CourseList />);

    const row = screen.getByText("Algebra").closest(".group");
    fireEvent.click(
      within(row).getByRole("button", { name: "Course options" }),
    );
    fireEvent.click(await screen.findByText("Unsubscribe"));

    expect(mocks.unsubscribe).toHaveBeenCalledWith("c-algebra");
  });
});
