import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import CourseSubscribeModal from "../CourseSubscribeModal";

const mocks = vi.hoisted(() => ({
  listCourses: vi.fn(),
  subscribe: vi.fn(),
  unsubscribe: vi.fn(),
  subscriptions: [],
  notifySuccess: vi.fn(),
  deleteConversation: vi.fn(),
  listConversationMetas: vi.fn(),
  navigate: vi.fn(),
  pathname: "/chat",
}));

vi.mock("react-router", () => ({
  useNavigate: () => mocks.navigate,
  useLocation: () => ({ pathname: mocks.pathname }),
}));
vi.mock("../../../../db", () => ({
  deleteConversation: mocks.deleteConversation,
  listConversationMetas: mocks.listConversationMetas,
}));
vi.mock("../../../../hooks/useToast", () => ({
  useToast: () => ({
    notifySuccess: vi.fn(),
    notifyError: vi.fn(),
  }),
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
  mocks.deleteConversation.mockReset();
  mocks.listConversationMetas.mockReset();
  mocks.navigate.mockReset();
  mocks.pathname = "/chat";
  mocks.listConversationMetas.mockResolvedValue([
    { id: "chat-1", persona: { courseId: "c-programmierung" } },
    { id: "chat-2", persona: { courseId: "c-algebra" } },
  ]);
  mocks.deleteConversation.mockResolvedValue(undefined);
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

  it("warns before unsubscribing and deletes the course chats", async () => {
    mocks.subscriptions = [courses[0]];
    render(
      <CourseSubscribeModal
        isOpen
        onClose={vi.fn()}
        notifySuccess={mocks.notifySuccess}
      />,
    );

    expect(await screen.findByText("Programmierung")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Subscribed" }));

    expect(screen.getByRole("alertdialog")).toHaveTextContent(
      "Unsubscribing from “Programmierung” deletes",
    );
    expect(mocks.unsubscribe).not.toHaveBeenCalled();

    fireEvent.click(
      screen.getByRole("button", { name: "Unsubscribe and delete chats" }),
    );

    await waitFor(() =>
      expect(mocks.deleteConversation).toHaveBeenCalledWith("chat-1"),
    );
    expect(mocks.deleteConversation).not.toHaveBeenCalledWith("chat-2");
    expect(mocks.unsubscribe).toHaveBeenCalledWith("c-programmierung");
    expect(mocks.notifySuccess).toHaveBeenCalledWith(
      "Unsubscribed from “Programmierung”.",
    );
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("keeps the subscription when the warning is cancelled", async () => {
    mocks.subscriptions = [courses[0]];
    render(<CourseSubscribeModal isOpen onClose={vi.fn()} />);

    expect(await screen.findByText("Programmierung")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Subscribed" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(mocks.unsubscribe).not.toHaveBeenCalled();
    expect(mocks.deleteConversation).not.toHaveBeenCalled();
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
