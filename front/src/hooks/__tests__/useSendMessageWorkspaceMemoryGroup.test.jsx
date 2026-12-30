import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useSendMessage } from "../useSendMessage";

const mocks = vi.hoisted(() => ({
  sendMessage: vi.fn(async () => {}),
  workspaceIds: ["w1"],
  workspaces: [
    { id: "w1", name: "Research", memoryGroupId: "work" },
  ],
  folder: null,
  userSettings: {
    memories: [
      { text: "work note", groupId: "work" },
      { text: "default note", groupId: "default" },
    ],
    memory_groups: [
      { id: "work", name: "Work" },
      { id: "private", name: "Private" },
    ],
    default_memory_group: "default",
    memory_mode: 1,
    mcp_servers: [],
    timeout: 300000,
    suggest_user_prompts: false,
    set_title_once: false,
    mcp_tool_policy: "ask",
  },
}));

vi.mock("../../utils/sendMessage", () => ({
  default: (...args) => mocks.sendMessage(...args),
}));
vi.mock("../../db/workspaceDb", () => ({
  getConversationWorkspaceIds: vi.fn(async () => mocks.workspaceIds),
  listWorkspacesByIds: vi.fn(async () => mocks.workspaces),
}));
vi.mock("../../db", () => ({
  getFolder: vi.fn(async () => mocks.folder),
}));
vi.mock("react-redux", () => ({
  useDispatch: () => vi.fn(),
  useSelector: (selector) => selector({ user_settings: mocks.userSettings }),
}));
vi.mock("../../modals/ModalContext", () => ({
  useModal: () => ({ openModal: vi.fn(), confirmAction: vi.fn() }),
}));
vi.mock("../useToast", () => ({
  useToast: () => ({ notifyError: vi.fn(), notifySuccess: vi.fn() }),
}));
vi.mock("../../config/deployment", async (importOriginal) => ({
  ...(await importOriginal()),
  isFeatureEnabled: (name) => name === "memories",
}));
vi.mock("../useExperience", () => ({
  useExperience: () => ({ level: "advanced" }),
}));

const localState = (settings = {}) => ({
  id: "chat-1",
  settings: {
    memory_mode_override: "default",
    memory_group_override: "default",
    ...settings,
  },
  messages: [{ role: "user", content: [{ type: "text", text: "hi" }] }],
});

beforeEach(() => {
  mocks.sendMessage.mockClear();
  mocks.workspaceIds = ["w1"];
  mocks.workspaces = [
    { id: "w1", name: "Research", memoryGroupId: "work" },
  ];
  mocks.folder = null;
});

describe("useSendMessage with workspace memory groups", () => {
  it("uses the attached workspace memory group when the chat follows the default", async () => {
    const { result } = renderHook(() => useSendMessage());
    await act(async () => {
      await result.current({
        localState: localState(),
        setLocalState: vi.fn(),
      });
    });

    expect(mocks.sendMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        memoryGroupId: "work",
        memoryMode: 1,
        memories: [{ text: "work note", groupId: "work" }],
      }),
    );
  });

  it("lets the chat's own memory group override the workspace group", async () => {
    const { result } = renderHook(() => useSendMessage());
    await act(async () => {
      await result.current({
        localState: localState({ memory_group_override: "private" }),
        setLocalState: vi.fn(),
      });
    });

    expect(mocks.sendMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        memoryGroupId: "private",
        memories: [],
      }),
    );
  });

  it("uses the topic memory group when the chat is in a topic", async () => {
    mocks.workspaceIds = [];
    mocks.workspaces = [];
    mocks.folder = { id: "f1", name: "Project", memoryGroupId: "private" };
    const { result } = renderHook(() => useSendMessage());
    await act(async () => {
      await result.current({
        localState: { ...localState(), folderId: "f1" },
        setLocalState: vi.fn(),
      });
    });

    expect(mocks.sendMessage).toHaveBeenCalledWith(
      expect.objectContaining({ memoryGroupId: "private" }),
    );
  });

  it("falls back to the global default when the linked workspace has no group", async () => {
    mocks.workspaces = [{ id: "w1", name: "Research" }];
    const { result } = renderHook(() => useSendMessage());
    await act(async () => {
      await result.current({
        localState: localState(),
        setLocalState: vi.fn(),
      });
    });

    expect(mocks.sendMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        memoryGroupId: "default",
        memories: [{ text: "default note", groupId: "default" }],
      }),
    );
  });
});
