import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  openModal: vi.fn(),
  topicId: "topic-1",
  folders: [{ id: "topic-1", name: "Research", icon: "default", color: "violet" }],
  setFolderSettings: vi.fn(async () => {}),
  composerProps: null,
}));

vi.mock("react-router", () => ({
  useNavigate: () => vi.fn(),
  useParams: () => ({ topicId: mocks.topicId }),
}));
vi.mock("react-redux", () => ({
  useSelector: (selector) =>
    selector({ user_settings: {}, interface_settings: {} }),
}));
vi.mock("../../db", () => ({
  setFolderColor: vi.fn(),
  setFolderIcon: vi.fn(),
  setFolderSettings: mocks.setFolderSettings,
  useConversationList: () => [],
  useFolderList: () => mocks.folders,
}));
vi.mock("../../modals/ModalContext", () => ({
  useModal: () => ({ openModal: mocks.openModal }),
}));
vi.mock("../../hooks/useUpdateModelsData", () => ({
  useUpdateModelsData: () => ({}),
}));
vi.mock("../../hooks/useUpdateUserData", () => ({
  useUpdateUserData: () => ({}),
}));
vi.mock("../../components/Sidebar/SidebarWrapper", () => ({
  default: () => <div data-testid="sidebar" />,
}));
vi.mock("../../components/Header/AnnouncementBar", () => ({ default: () => null }));
vi.mock("../../components/Header/Header", () => ({ default: () => null }));
vi.mock("../../components/Footer/CollapsibleFooter", () => ({ default: () => null }));
vi.mock("../../components/TopicMaster/TopicComposer", () => ({
  default: (props) => {
    mocks.composerProps = props;
    return null;
  },
}));

vi.mock("../../components/Layout/AppFrame", () => ({
  default: ({ children }) => <div>{children}</div>,
}));

import TopicMasterPage from "../TopicMasterPage";

beforeEach(() => {
  mocks.openModal.mockReset();
  mocks.setFolderSettings.mockClear();
  mocks.composerProps = null;
  mocks.topicId = "topic-1";
  mocks.folders = [{ id: "topic-1", name: "Research", icon: "default", color: "violet" }];
});

describe("TopicMasterPage header", () => {
  it("starts the name at the sidebar edge, not in the centred column", () => {
    render(<TopicMasterPage />);

    const header = screen.getByTestId("topic-page-header");
    expect(header.querySelector(".mx-auto")).toBeNull();
    expect(header.querySelector(".max-w-3xl")).toBeNull();
    expect(header).toHaveTextContent("Research");
  });

  it("hydrates the composer from topic settings and preserves edits", async () => {
    mocks.folders = [
      {
        id: "topic-1",
        name: "Research",
        icon: "default",
        color: "violet",
        settings: { temperature: 0.75, tools: { web_search: true } },
        systemPrompt: "Topic system prompt",
      },
    ];
    render(<TopicMasterPage />);

    await waitFor(() =>
      expect(mocks.composerProps?.draftState.settings.temperature).toBe(0.75),
    );
    expect(mocks.composerProps.draftState.messages[0].content[0].text).toBe(
      "Topic system prompt",
    );

    await act(async () => {
      mocks.composerProps.setDraftState((previous) => ({
        ...previous,
        settings: { ...previous.settings, temperature: 0.15 },
      }));
    });

    await waitFor(() =>
      expect(mocks.setFolderSettings).toHaveBeenCalledWith(
        "topic-1",
        expect.objectContaining({ temperature: 0.15 }),
        "Topic system prompt",
      ),
    );
  });

  it("floats the topic's delete where a chat floats Close Chat", () => {
    render(<TopicMasterPage />);

    const button = screen.getByTestId("topic-page-delete");
    expect(button.closest("div.absolute").className).toContain("right-2");
    expect(button.className).toContain("btn-circle");
    expect(screen.getByTestId("topic-page-header")).not.toContainElement(
      button,
    );
  });

  it("clamps the icon picker to a narrow phone viewport", () => {
    render(<TopicMasterPage />);

    fireEvent.click(screen.getByTestId("topic-header-icon"));
    expect(screen.getByTestId("topic-header-picker").parentElement).toHaveClass(
      "max-w-[calc(100vw-2rem)]",
    );
  });

  it("offers no delete for Unsorted Chats", () => {
    mocks.topicId = "__unsorted__";
    render(<TopicMasterPage />);

    expect(screen.getByTestId("topic-page-header")).toHaveTextContent(
      "Unsorted Chats",
    );
    expect(screen.queryByTestId("topic-page-delete")).toBeNull();
  });
});
