import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { beforeEach, describe, expect, it, vi } from "vitest";

import userSettingsReducer from "../../../Redux/reducers/userSettingsReducer";
import BrowserExtensionDetailsModal from "../BrowserExtensionDetailsModal";

const EXT_URL = "chrome-extension://bknpgnjodjmejhlbenhmppbhkbfcglfo/mcp";
const mocks = vi.hoisted(() => ({
  listTools: vi.fn(),
}));

vi.mock("../../BaseModal", () => ({
  default: ({ children }) => <div>{children}</div>,
}));
vi.mock("../../../agent/mcp", async (importOriginal) => ({
  ...(await importOriginal()),
  listMcpServerTools: (...args) => mocks.listTools(...args),
}));

const makeStore = (server) =>
  configureStore({
    reducer: { user_settings: userSettingsReducer },
    preloadedState: {
      user_settings: {
        ...userSettingsReducer(undefined, { type: "@@INIT" }),
        mcp_servers: [server],
      },
    },
  });

beforeEach(() => {
  mocks.listTools.mockReset();
  mocks.listTools.mockResolvedValue([
    { name: "browser_open", description: "Open a page" },
    { name: "browser_close_tab", description: "Close a tab" },
  ]);
});

describe("BrowserExtensionDetailsModal", () => {
  it("saves action permissions and the self-created-pages category", async () => {
    const server = { id: "ext", name: "Browser control", url: EXT_URL };
    const store = makeStore(server);
    const onClose = vi.fn();
    render(
      <Provider store={store}>
        <BrowserExtensionDetailsModal
          isOpen
          onClose={onClose}
          server={server}
        />
      </Provider>,
    );

    await waitFor(() =>
      expect(screen.getByText("browser_open")).toBeInTheDocument(),
    );
    // Sensible defaults: existing pages ask first, self-created pages allow.
    expect(
      screen.getByLabelText("browser_open: Existing pages").value,
    ).toBe("ask");
    expect(
      screen.getByLabelText("browser_open: Self-created pages").value,
    ).toBe("allow");
    fireEvent.change(
      screen.getByLabelText("browser_open: Existing pages"),
      { target: { value: "never" } },
    );
    fireEvent.change(
      screen.getByLabelText("browser_open: Self-created pages"),
      { target: { value: "ask" } },
    );
    fireEvent.change(
      screen.getByLabelText("browser_close_tab: Self-created pages"),
      { target: { value: "never" } },
    );
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    const saved = store.getState().user_settings.mcp_servers[0];
    expect(saved).toMatchObject({
      id: "ext",
      existingToolPolicies: { browser_open: "never" },
      selfCreatedToolPolicies: {
        browser_open: "ask",
        browser_close_tab: "never",
      },
    });
    expect(mocks.listTools).toHaveBeenCalledWith(
      expect.objectContaining({ url: EXT_URL }),
    );
  });
});
