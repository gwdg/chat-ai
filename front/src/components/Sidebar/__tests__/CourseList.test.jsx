import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import CourseList from "../CourseList";

const mocks = vi.hoisted(() => ({
  openModal: vi.fn(),
  confirmAction: vi.fn(),
  navigate: vi.fn(),
  pathname: "/chat",
  dispatch: vi.fn(),
  unsubscribe: vi.fn(),
  deleteConversation: vi.fn(),
  notifySuccess: vi.fn(),
  notifyError: vi.fn(),
  subscriptions: [],
  collapsed: [],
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
  useModal: () => ({
    openModal: mocks.openModal,
    confirmAction: mocks.confirmAction,
  }),
}));
vi.mock("../../../db", () => ({
  deleteConversation: mocks.deleteConversation,
}));
vi.mock("../../../hooks/useToast", () => ({
  useToast: () => ({
    notifySuccess: mocks.notifySuccess,
    notifyError: mocks.notifyError,
  }),
}));
vi.mock("../../../Redux/reducers/interfaceSettingsSlice", () => ({
  selectCollapsedTopics: () => mocks.collapsed,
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
  mocks.confirmAction.mockReset();
  mocks.deleteConversation.mockReset();
  mocks.notifySuccess.mockReset();
  mocks.notifyError.mockReset();
  mocks.deleteConversation.mockResolvedValue(undefined);
  mocks.subscriptions = [];
  mocks.collapsed = [];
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

  it("lists course chats under their course", () => {
    mocks.subscriptions = courses;
    const renderConversationRow = vi.fn((conv) => (
      <div key={conv.id}>{conv.title}</div>
    ));

    render(
      <CourseList
        conversationsByCourse={
          new Map([["c-programmierung", [{ id: "chat-1", title: "Variablen" }]]])
        }
        renderConversationRow={renderConversationRow}
      />,
    );

    const group = screen
      .getByText("Programmierung")
      .closest("[data-guide='course-group']");
    expect(within(group).getByText("Variablen")).toBeInTheDocument();
    expect(
      within(group).queryByRole("button", { name: /New Chat/ }),
    ).not.toBeInTheDocument();
  });

  it("folds a course like a chat group", () => {
    mocks.subscriptions = courses;
    mocks.collapsed = ["__course__:c-programmierung"];
    const renderConversationRow = vi.fn((conv) => (
      <div key={conv.id}>{conv.title}</div>
    ));

    render(
      <CourseList
        conversationsByCourse={
          new Map([["c-programmierung", [{ id: "chat-1", title: "Variablen" }]]])
        }
        renderConversationRow={renderConversationRow}
      />,
    );

    const group = screen
      .getByText("Programmierung")
      .closest("[data-guide='course-group']");
    expect(within(group).queryByText("Variablen")).not.toBeInTheDocument();

    fireEvent.click(
      within(group).getByRole("button", { name: "Expand course" }),
    );

    expect(mocks.dispatch).toHaveBeenCalledWith({
      type: "toggleTopic",
      id: "__course__:c-programmierung",
    });
  });

  it("keeps chats of unsubscribed courses visible", () => {
    const renderConversationRow = vi.fn((conv) => (
      <div key={conv.id}>{conv.title}</div>
    ));

    render(
      <CourseList
        conversationsByCourse={
          new Map([
            [
              "c-algebra",
              [
                {
                  id: "chat-2",
                  title: "Bruchrechnung",
                  persona: { courseId: "c-algebra", title: "Algebra" },
                },
              ],
            ],
          ])
        }
        renderConversationRow={renderConversationRow}
      />,
    );

    expect(screen.getByText("Algebra")).toBeInTheDocument();
    expect(screen.getByText("Bruchrechnung")).toBeInTheDocument();
  });

  it("warns before unsubscribing and deletes the course chats", async () => {
    mocks.subscriptions = courses;
    mocks.pathname = "/chat/chat-a1";
    render(
      <CourseList
        conversationsByCourse={
          new Map([
            [
              "c-algebra",
              [
                { id: "chat-a1", title: "Gruppen" },
                { id: "chat-a2", title: "Ringe" },
              ],
            ],
          ])
        }
      />,
    );

    const row = screen.getByText("Algebra").closest(".group");
    fireEvent.click(
      within(row).getByRole("button", { name: "Course options" }),
    );
    fireEvent.click(await screen.findByText("Unsubscribe"));

    expect(mocks.confirmAction).toHaveBeenCalledTimes(1);
    expect(mocks.unsubscribe).not.toHaveBeenCalled();
    const [options, onConfirm] = mocks.confirmAction.mock.calls[0];
    expect(options).toMatchObject({
      messageKey: "courses.unsubscribe_warning",
      messageValues: { title: "Algebra" },
      confirmKey: "courses.unsubscribe_confirm",
      danger: true,
      showDontShowAgain: false,
    });

    await act(async () => {
      await onConfirm();
    });

    expect(mocks.deleteConversation).toHaveBeenCalledWith("chat-a1");
    expect(mocks.deleteConversation).toHaveBeenCalledWith("chat-a2");
    expect(mocks.unsubscribe).toHaveBeenCalledWith("c-algebra");
    expect(mocks.navigate).toHaveBeenCalledWith("/chat/");
  });
});
