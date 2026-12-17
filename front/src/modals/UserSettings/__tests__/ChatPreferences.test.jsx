import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { describe, expect, it, vi } from "vitest";

import { setCurrentBrand } from "../../../config/brands";
import userSettingsReducer, {
  setExperienceLevel,
} from "../../../Redux/reducers/userSettingsReducer";
import interfaceSettingsReducer from "../../../Redux/reducers/interfaceSettingsSlice";
import UserSettingsModal from "../UserSettingsModal";

const feedbackMock = vi.hoisted(() => ({ enabled: false }));

vi.mock("../../../apis/feedback", async (importOriginal) => ({
  ...(await importOriginal()),
  isChatFeedbackEnabled: () => feedbackMock.enabled,
}));

vi.mock("../../ModalContext", () => ({
  useModal: () => ({ openModal: vi.fn() }),
}));
vi.mock("../../../hooks/useToast", () => ({
  useToast: () => ({ notifySuccess: vi.fn(), notifyError: vi.fn() }),
}));
// Suggestions only render when the choices module is on and the MCP policy only
// when the tools module is on; this test checks the layout, so force both on and
// keep every other module accessor as it is.
vi.mock("../../../utils/modules", async (importOriginal) => ({
  ...(await importOriginal()),
  isChoicesEnabled: () => true,
  isToolsEnabled: () => true,
  isFeedbackEnabled: () => feedbackMock.enabled,
}));
// The model list is unrelated to the preferences under test.
vi.mock("../DefaultModelSelector", () => ({
  default: () => <div data-testid="default-model-selector" />,
}));
// GAIA switches the memories feature off; this profile stands in for it so the
// tab list can be checked against a deployment that narrowed it.
vi.mock("../../../config/deployment", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    isFeatureEnabled: (name) =>
      name === "memories" ? false : actual.isFeatureEnabled(name),
  };
});

const makeStore = () =>
  configureStore({
    reducer: {
      user_settings: userSettingsReducer,
      interface_settings: interfaceSettingsReducer,
    },
  });

const renderTab = (
  initialTab,
  userData = { username: "user" },
  level = "beginner",
) => {
  const store = makeStore();
  store.dispatch(setExperienceLevel(level));
  render(
    <Provider store={store}>
      <UserSettingsModal
        isOpen
        onClose={() => {}}
        userData={userData}
        modelsData={[]}
        localState={{ settings: {} }}
        initialTab={initialTab}
      />
    </Provider>,
  );
  return store;
};

describe("User settings tabs", () => {
  it("keeps the model choice on a Beginner's chat tab but hides rendering", () => {
    renderTab("chat");

    expect(screen.getByTestId("default-model-selector")).toBeInTheDocument();
    expect(
      screen.queryByRole("radio", { name: /^Advanced/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("switch", { name: "Render Typst blocks" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("switch", { name: "Show message timestamps" }),
    ).toBeInTheDocument();
  });

  it("offers the model choice and the rendering switches in the chat tab from Intermediate", () => {
    renderTab("chat", undefined, "intermediate");

    expect(screen.getByTestId("default-model-selector")).toBeInTheDocument();
    expect(
      screen.getByRole("switch", { name: "Render Typst blocks" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("switch", { name: "Render LaTeX blocks" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("switch", { name: "Keep reasoning collapsed while streaming" }),
    ).toBeInTheDocument();
  });

  it("hides the encryption tab at Beginner and shows it from Intermediate", () => {
    renderTab("profile");
    expect(
      screen.queryByRole("button", { name: "Encryption" }),
    ).not.toBeInTheDocument();

    cleanup();
    renderTab("profile", undefined, "intermediate");
    expect(
      screen.getByRole("button", { name: "Encryption" }),
    ).toBeInTheDocument();
  });

  it("flattens the chat tab: no section headers, separators or help button", () => {
    const store = renderTab("chat");
    const panel = screen.getByRole("region", { name: "Chat preferences" });

    for (const name of ["Suggestions", "Conversation summaries", "Messages"]) {
      expect(screen.queryByRole("heading", { name })).not.toBeInTheDocument();
    }
    expect(panel.querySelectorAll(".border-t")).toHaveLength(0);
    expect(
      screen.queryByRole("button", { name: "Learn about follow-up prompts" }),
    ).not.toBeInTheDocument();

    const suggestions = screen.getByRole("switch", {
      name: "Suggest follow-up prompts",
    });
    const summaries = screen.getByRole("switch", {
      name: "Show summaries on hover",
    });
    const timestamps = screen.getByRole("switch", {
      name: "Show message timestamps",
    });
    expect(summaries).toBeInTheDocument();
    expect(timestamps).toBeInTheDocument();
    // Beginner defaults both switches on without storing an explicit choice.
    expect(suggestions).toBeChecked();
    expect(timestamps).toBeChecked();
    expect(store.getState().user_settings.suggest_user_prompts).toBeNull();
    expect(store.getState().user_settings.conversation_summaries).toBe(true);
    expect(store.getState().user_settings.show_timestamps).toBeNull();

    fireEvent.click(suggestions);
    fireEvent.click(summaries);
    fireEvent.click(timestamps);

    expect(store.getState().user_settings.suggest_user_prompts).toBe(false);
    expect(store.getState().user_settings.conversation_summaries).toBe(false);
    expect(store.getState().user_settings.show_timestamps).toBe(false);
  });

  it("turns suggestions and timestamps off by default from Intermediate", () => {
    renderTab("chat", undefined, "intermediate");

    expect(
      screen.getByRole("switch", { name: "Suggest follow-up prompts" }),
    ).not.toBeChecked();
    expect(
      screen.getByRole("switch", { name: "Show message timestamps" }),
    ).not.toBeChecked();
  });

  it("offers the title-once switch only at Advanced", () => {
    renderTab("chat", undefined, "intermediate");
    expect(
      screen.queryByRole("switch", {
        name: "Set title only on first prompt",
      }),
    ).not.toBeInTheDocument();

    cleanup();
    renderTab("chat", undefined, "advanced");
    expect(
      screen.getByRole("switch", {
        name: "Set title only on first prompt",
      }),
    ).toBeInTheDocument();
  });

  it("offers the data classification switch in the privacy tab, not in chat", () => {
    const store = renderTab("privacy");
    const toggle = screen.getByRole("switch", {
      name: "Show the data classification switch",
    });
    expect(toggle).toBeChecked();

    fireEvent.click(toggle);
    expect(store.getState().user_settings.show_data_classification).toBe(false);
  });

  it("does not show the data classification switch in the chat tab", () => {
    renderTab("chat");

    expect(
      screen.queryByRole("switch", {
        name: "Show the data classification switch",
      }),
    ).not.toBeInTheDocument();
  });

  it("offers Usage and Experience in the tab list, with Experience last", () => {
    renderTab("profile");

    expect(screen.getByRole("button", { name: "Usage" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Experience" }),
    ).toBeInTheDocument();
    const tabs = [
      ...document.querySelectorAll('[data-guide^="settings-tab-"]'),
    ];
    expect(tabs.at(-1)).toHaveAttribute("data-guide", "settings-tab-advanced");
  });

  it("drops the Memories tab when the deployment disables memories", () => {
    renderTab("memories");

    expect(
      screen.queryByRole("button", { name: "Memories" }),
    ).not.toBeInTheDocument();
    // The requested tab falls back to Profile rather than rendering nothing.
    expect(
      screen.getByRole("button", { name: "Profile" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("offers the experience levels in the experience tab", () => {
    const store = renderTab("advanced");

    const beginner = screen.getByRole("radio", { name: /^Beginner/ });
    const intermediate = screen.getByRole("radio", {
      name: /^Intermediate/,
    });
    const advanced = screen.getByRole("radio", { name: /^Advanced/ });

    expect(beginner).toHaveAttribute("aria-checked", "true");
    expect(intermediate).toBeEnabled();
    expect(advanced).toBeEnabled();
    // Beginner is a view preset, not a permissions gate.
    expect(store.getState().user_settings.experience.level).toBe("beginner");

    fireEvent.click(advanced);

    expect(store.getState().user_settings.experience.level).toBe("advanced");
    expect(store.getState().user_settings).not.toHaveProperty("advanced_mode");
    expect(advanced).toHaveAttribute("aria-checked", "true");
    // Advanced seeds the per-area edit switches on. MCP servers have no switch:
    // adding them is an Advanced capability of its own.
    expect(
      screen.getByRole("switch", { name: "Allow editing Arcanas" }),
    ).toBeChecked();
    expect(
      screen.queryByRole("switch", { name: "Allow configuring MCP servers" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("switch", { name: "Allow adding and editing agents" }),
    ).toBeChecked();

    // Rendering moved back to the Chat tab; the Experience tab holds the level
    // and the edit switches only.
    expect(
      screen.queryByRole("switch", { name: "Render Typst blocks" }),
    ).not.toBeInTheDocument();
  });

  it("keeps Intermediate read-only and offers no edit or interface switches", () => {
    renderTab("advanced", undefined, "intermediate");

    expect(
      screen.queryByRole("switch", { name: "Allow editing Arcanas" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(
        /Editing Arcanas and Agents, and managing MCP servers, starts at Advanced/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("switch", { name: "Tools button" }),
    ).not.toBeInTheDocument();
  });

  it("lets Advanced hide interface pieces, including the Pinned section", () => {
    const store = renderTab("advanced", undefined, "advanced");
    const tools = screen.getByRole("switch", { name: "Tools button" });
    expect(tools).toBeChecked();

    fireEvent.click(tools);
    expect(store.getState().user_settings.experience.ui.tools).toBe(false);
    expect(tools).not.toBeChecked();

    const pinned = screen.getByRole("switch", { name: "Pinned section" });
    expect(pinned).toBeChecked();
    fireEvent.click(pinned);
    expect(store.getState().user_settings.experience.ui.pinned).toBe(false);
    expect(pinned).not.toBeChecked();

    fireEvent.click(screen.getByRole("button", { name: "Show all again" }));
    expect(store.getState().user_settings.experience.ui.pinned).toBe(true);
    expect(store.getState().user_settings.experience.ui.tools).toBe(true);
  });

  it("hides the Data tab at Beginner and shows it from Intermediate", () => {
    renderTab("profile");
    expect(
      screen.queryByRole("button", { name: "Data" }),
    ).not.toBeInTheDocument();

    cleanup();
    renderTab("profile", undefined, "intermediate");
    expect(screen.getByRole("button", { name: "Data" })).toBeInTheDocument();
  });

  it("turns a single edit area off without changing the level", () => {
    const store = renderTab("advanced");
    fireEvent.click(screen.getByRole("radio", { name: /^Advanced/ }));

    const switchArcanas = screen.getByRole("switch", {
      name: "Allow editing Arcanas",
    });
    fireEvent.click(switchArcanas);

    expect(store.getState().user_settings.experience.manage.arcanas).toBe(
      false,
    );
    expect(store.getState().user_settings.experience.level).toBe("advanced");
    expect(switchArcanas).not.toBeChecked();
  });

  it("removes the HTML rendering controls when the brand fixes them", () => {
    setCurrentBrand({
      id: "locked-rendering",
      restrictions: { locks: { html_rendering: true } },
    });
    try {
      renderTab("chat", undefined, "intermediate");

      expect(
        screen.queryByRole("switch", { name: "Load external references" }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("group", { name: "Render HTML blocks" }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("group", { name: "Sanitization" }),
      ).not.toBeInTheDocument();
      // The rest of the rendering preferences stay available.
      expect(
        screen.getByRole("switch", { name: "Render Typst blocks" }),
      ).toBeInTheDocument();
    } finally {
      setCurrentBrand(null);
    }
  });

  it("offers the MCP tool policy in the experience tab from Intermediate", () => {
    const store = renderTab("advanced", undefined, "intermediate");
    const group = screen.getByRole("group", {
      name: "MCP tool calls in chats",
    });

    expect(store.getState().user_settings.mcp_tool_policy).toBe("ask");

    fireEvent.click(within(group).getByRole("button", { name: "Always" }));
    expect(store.getState().user_settings.mcp_tool_policy).toBe("always");

    fireEvent.click(within(group).getByRole("button", { name: "Never" }));
    expect(store.getState().user_settings.mcp_tool_policy).toBe("never");

    expect(
      screen.getByText(
        "This setting only covers your MCP servers; Chat AI's own read, write and workspace tools are always available.",
      ),
    ).toBeInTheDocument();
  });

  it("shows the usage tab with an honest empty state when the account has no limits", () => {
    renderTab("usage", { username: "user" });

    expect(
      screen.getByText("No usage limits are recorded for this account."),
    ).toBeInTheDocument();
  });

  it("shows the sidebar switch beside the limits in the usage tab", () => {
    renderTab("usage", {
      username: "user",
      limits: {
        user: { monthly_usage: 12, monthly_limit: 100 },
      },
    });

    expect(
      screen.getByRole("switch", { name: "Show usage in sidebar" }),
    ).toBeInTheDocument();
  });

  it("prints the Experience title and description once", () => {
    renderTab("advanced", undefined, "intermediate");

    expect(screen.getAllByRole("heading", { name: "Experience" })).toHaveLength(
      1,
    );
    expect(
      screen.getAllByText(/Integration areas appear from Intermediate/),
    ).toHaveLength(1);
  });

  it("searches options the level hides and reveals the matching one", () => {
    renderTab("profile");

    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "Typst" },
    });
    // The Beginner has no rendering block, but the search still finds it.
    expect(
      screen.queryByRole("switch", { name: "Render Typst blocks" }),
    ).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /Render Typst blocks/ }),
    );

    expect(
      screen.getByRole("region", { name: "Chat preferences" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("switch", { name: "Render Typst blocks" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/hidden at your experience level/),
    ).toBeInTheDocument();
  });

  it("reports a search without matches", () => {
    renderTab("profile");

    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "no such setting" },
    });

    expect(
      screen.getByText("No setting matches “no such setting”."),
    ).toBeInTheDocument();
  });

  it("lets Advanced users turn answer feedback off when the feedback module is enabled", () => {
    feedbackMock.enabled = true;
    try {
      const store = renderTab("advanced", undefined, "advanced");
      const preference = screen.getByRole("switch", {
        name: "Send answer feedback to the operator",
      });
      expect(preference).toBeChecked();
      fireEvent.click(preference);
      expect(store.getState().user_settings.feedback_enabled).toBe(false);
    } finally {
      feedbackMock.enabled = false;
    }
  });
});
