import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import SidebarWrapper from "../SidebarWrapper";

const mocks = vi.hoisted(() => ({
  dispatch: vi.fn(),
  navigate: vi.fn(),
  pathname: "/chat/c-1",
  importConversation: vi.fn().mockResolvedValue(undefined),
  loadCourse: vi.fn(),
  createNewChatConversation: vi.fn(),
  notifyError: vi.fn(),
}));

vi.mock("react-redux", () => ({
  useSelector: () => false,
  useDispatch: () => mocks.dispatch,
}));
vi.mock("react-router", () => ({
  useNavigate: () => mocks.navigate,
  useLocation: () => ({ pathname: mocks.pathname }),
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key) => key }),
}));
vi.mock("../../../hooks/useWindowSize", () => ({
  useWindowSize: () => ({ isMobile: false, isTablet: false, isDesktop: true }),
}));
vi.mock("../../../hooks/usePanelLayout", () => ({
  usePanelLayout: () => ({
    isCompact: false,
    isDockedSidebar: true,
    sheetFullWidth: false,
  }),
}));
vi.mock("../../../hooks/useActiveWorkspaceId", () => ({
  useActiveWorkspaceId: () => null,
}));
vi.mock("../../../hooks/useImportConversation", () => ({
  useImportConversation: () => mocks.importConversation,
}));
vi.mock("../../../hooks/useToast", () => ({
  useToast: () => ({ notifyError: mocks.notifyError }),
}));
vi.mock("../../../utils/courseCatalog", () => ({
  loadCourse: mocks.loadCourse,
}));
vi.mock("../../../workspace/newChat", () => ({
  createNewChatConversation: mocks.createNewChatConversation,
}));
vi.mock("../SidebarRail", () => ({ default: () => null }));
vi.mock("../SidebarPanel", () => ({
  default: ({ children }) => <div>{children}</div>,
}));
vi.mock("../SidebarDrawer", () => ({ default: () => null }));
vi.mock("../SidebarContent", () => ({
  default: ({ handleNewConversation }) => (
    <button type="button" onClick={() => handleNewConversation()}>
      new chat
    </button>
  ),
}));

const course = {
  id: "c-prog",
  title: "Programmierung",
  subtitle: "Grundlagen",
  personaPath: "courses/c-prog.json",
  entry: { category: "Informatik" },
  persona: { messages: [{ role: "system", content: "Kurs" }] },
};

describe("SidebarWrapper new chat", () => {
  beforeEach(() => {
    mocks.navigate.mockReset();
    mocks.importConversation.mockClear();
    mocks.loadCourse.mockReset();
    mocks.createNewChatConversation.mockReset();
    mocks.notifyError.mockReset();
    mocks.pathname = "/chat/c-1";
    mocks.createNewChatConversation.mockResolvedValue({
      id: "new-chat",
      attached: false,
    });
  });

  it("starts a course chat when the open chat belongs to a course", async () => {
    mocks.loadCourse.mockResolvedValue(course);

    render(
      <SidebarWrapper
        localState={{ id: "c-1", persona: { courseId: "c-prog" } }}
        setLocalState={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByText("new chat"));

    await waitFor(() =>
      expect(mocks.importConversation).toHaveBeenCalledTimes(1),
    );
    expect(mocks.loadCourse).toHaveBeenCalledWith("c-prog");
    const [persona, , topicId, options] =
      mocks.importConversation.mock.calls[0];
    expect(persona).toBe(course.persona);
    expect(topicId).toBeNull();
    expect(options.persona).toMatchObject({
      title: "Programmierung",
      courseId: "c-prog",
      path: "courses/c-prog.json",
    });
    expect(mocks.createNewChatConversation).not.toHaveBeenCalled();
  });

  it("starts a course chat on a course page", async () => {
    mocks.pathname = "/course/c-prog";
    mocks.loadCourse.mockResolvedValue(course);

    render(<SidebarWrapper localState={{}} setLocalState={vi.fn()} />);

    fireEvent.click(screen.getByText("new chat"));

    await waitFor(() => expect(mocks.loadCourse).toHaveBeenCalledWith("c-prog"));
    expect(mocks.importConversation).toHaveBeenCalledTimes(1);
  });

  it("starts a plain chat outside a course", async () => {
    mocks.pathname = "/chat/plain";

    render(
      <SidebarWrapper localState={{ id: "plain" }} setLocalState={vi.fn()} />,
    );

    fireEvent.click(screen.getByText("new chat"));

    await waitFor(() =>
      expect(mocks.createNewChatConversation).toHaveBeenCalledTimes(1),
    );
    expect(mocks.navigate).toHaveBeenCalledWith("/chat/new-chat", undefined);
    expect(mocks.loadCourse).not.toHaveBeenCalled();
    expect(mocks.importConversation).not.toHaveBeenCalled();
  });
});
