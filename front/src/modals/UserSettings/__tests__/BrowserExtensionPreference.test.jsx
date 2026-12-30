import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { beforeEach, describe, expect, it, vi } from "vitest";

import userSettingsReducer from "../../../Redux/reducers/userSettingsReducer";
import { BrowserExtensionPreference } from "../ChatPreferences";

const EXT_ID = "bknpgnjodjmejhlbenhmppbhkbfcglfo";
const EXT_URL = `chrome-extension://${EXT_ID}/mcp`;

const mocks = vi.hoisted(() => ({
  extensionId: "",
  firefox: false,
  firefoxUrl: "firefox-extension://browser-control/mcp",
  probe: vi.fn(),
}));

// The browser extension is built in: it must appear even when the deployment
// switched MCP servers off and the brand forbids external MCP.
vi.mock("../../../config/deployment", async (importOriginal) => ({
  ...(await importOriginal()),
  isFeatureEnabled: () => false,
}));
vi.mock("../../../config/brandPolicy", async (importOriginal) => ({
  ...(await importOriginal()),
  isBrandExternalAllowed: () => false,
  isBrandLocked: () => false,
}));

const FIREFOX_URL = mocks.firefoxUrl;

vi.mock("../../../agent/chromeExtensionMcp", () => ({
  FIREFOX_EXTENSION_MCP_URL: mocks.firefoxUrl,
  configuredChromeExtensionId: () => mocks.extensionId,
  chromeExtensionMcpUrl: (id) =>
    /^[a-p]{32}$/.test(id) ? `chrome-extension://${id}/mcp` : "",
  chromeExtensionStoreUrl: (id) =>
    /^[a-p]{32}$/.test(id)
      ? `https://chromewebstore.google.com/detail/${id}`
      : "",
  isBrowserExtensionMcpUrl: (url) => url === EXT_URL || url === mocks.firefoxUrl,
  isFirefoxBrowser: () => mocks.firefox,
  probeBrowserExtension: (...args) => mocks.probe(...args),
}));

const makeStore = (servers = []) =>
  configureStore({
    reducer: { user_settings: userSettingsReducer },
    preloadedState: {
      user_settings: {
        ...userSettingsReducer(undefined, { type: "@@INIT" }),
        mcp_servers: servers,
      },
    },
  });

beforeEach(() => {
  mocks.extensionId = EXT_ID;
  mocks.firefox = false;
  mocks.probe.mockReset();
  mocks.probe.mockResolvedValue({ ok: true, direct: true, url: EXT_URL });
});

describe("BrowserExtensionPreference", () => {
  it("shows the switch and adds the extension as an MCP server", async () => {
    const store = makeStore();
    render(
      <Provider store={store}>
        <BrowserExtensionPreference />
      </Provider>,
    );

    const toggle = screen.getByRole("switch", {
      name: "Use browser extension",
    });
    expect(toggle).not.toBeChecked();
    fireEvent.click(toggle);

    await waitFor(() =>
      expect(store.getState().user_settings.mcp_servers).toHaveLength(1),
    );
    const server = store.getState().user_settings.mcp_servers[0];
    expect(server).toMatchObject({ name: "Browser control", url: EXT_URL });
    expect(
      screen.getByRole("switch", { name: "Use browser extension" }),
    ).toBeChecked();
  });

  it("disables an existing extension server instead of removing it", async () => {
    const store = makeStore([
      { id: "ext", name: "Browser control", url: EXT_URL },
    ]);
    render(
      <Provider store={store}>
        <BrowserExtensionPreference />
      </Provider>,
    );

    const toggle = screen.getByRole("switch", {
      name: "Use browser extension",
    });
    expect(toggle).toBeChecked();
    fireEvent.click(toggle);
    await waitFor(() =>
      expect(store.getState().user_settings.mcp_servers[0].disabled).toBe(true),
    );
    // The definition and its per-tool policies survive a pause.
    expect(store.getState().user_settings.mcp_servers).toHaveLength(1);
  });

  it("re-enables a paused extension server", async () => {
    const store = makeStore([
      { id: "ext", name: "Browser control", url: EXT_URL, disabled: true },
    ]);
    render(
      <Provider store={store}>
        <BrowserExtensionPreference />
      </Provider>,
    );

    const toggle = screen.getByRole("switch", {
      name: "Use browser extension",
    });
    expect(toggle).not.toBeChecked();
    fireEvent.click(toggle);
    await waitFor(() =>
      expect(store.getState().user_settings.mcp_servers[0].disabled).toBe(false),
    );
  });

  it("explains when the extension is not detected in this browser", async () => {
    mocks.probe.mockResolvedValue(null);
    render(
      <Provider store={makeStore()}>
        <BrowserExtensionPreference />
      </Provider>,
    );
    await waitFor(() =>
      expect(
        screen.getByText(/not detected in this browser/i),
      ).toBeInTheDocument(),
    );
  });

  it("offers the Chrome Web Store link when the user enables a missing extension", async () => {
    mocks.probe.mockResolvedValue(null);
    const store = makeStore();
    render(
      <Provider store={store}>
        <BrowserExtensionPreference />
      </Provider>,
    );
    const toggle = screen.getByRole("switch", {
      name: "Use browser extension",
    });
    fireEvent.click(toggle);
    await waitFor(() =>
      expect(store.getState().user_settings.mcp_servers).toHaveLength(1),
    );
    const link = await screen.findByRole("link", {
      name: /install browser extension/i,
    });
    expect(link).toHaveAttribute(
      "href",
      `https://chromewebstore.google.com/detail/${EXT_ID}`,
    );
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("reports when browser control is paused in the extension", async () => {
    mocks.probe.mockResolvedValue({
      ok: true,
      direct: true,
      url: EXT_URL,
      status: { paused: true },
    });
    render(
      <Provider store={makeStore()}>
        <BrowserExtensionPreference />
      </Provider>,
    );
    await waitFor(() =>
      expect(
        screen.getByText(/paused in the extension/i),
      ).toBeInTheDocument(),
    );
    expect(
      screen.queryByRole("link", { name: /install browser extension/i }),
    ).not.toBeInTheDocument();
  });

  it("hides the install link once the extension is detected", async () => {
    render(
      <Provider store={makeStore()}>
        <BrowserExtensionPreference />
      </Provider>,
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("link", { name: /install browser extension/i }),
      ).not.toBeInTheDocument(),
    );
  });

  it("stays hidden when no extension id is configured", () => {
    mocks.extensionId = "";
    const { container } = render(
      <Provider store={makeStore()}>
        <BrowserExtensionPreference />
      </Provider>,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("detects and adds the Firefox bridge without a configured extension id", async () => {
    mocks.extensionId = "";
    mocks.firefox = true;
    mocks.probe.mockResolvedValue({
      ok: true,
      direct: true,
      kind: "firefox",
      url: FIREFOX_URL,
    });
    const store = makeStore();
    render(
      <Provider store={store}>
        <BrowserExtensionPreference />
      </Provider>,
    );
    const toggle = screen.getByRole("switch", {
      name: "Use browser extension",
    });
    fireEvent.click(toggle);
    await waitFor(() =>
      expect(store.getState().user_settings.mcp_servers).toHaveLength(1),
    );
    expect(store.getState().user_settings.mcp_servers[0]).toMatchObject({
      name: "Browser control",
      url: FIREFOX_URL,
    });
  });
});
