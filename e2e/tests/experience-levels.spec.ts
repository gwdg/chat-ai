import {
  expect,
  isCompactViewport,
  openApp,
  seedUserSettings,
  test,
} from "./fixtures";

/**
 * The three experience presets as the browser sees them. Desktop only: the
 * compact shell has its own checks in layout-panels.spec.ts.
 *
 * The level is seeded before the app boots. `interface_settings` also disables
 * the welcome tour and the one-time level chooser, so a test asserts the matrix
 * rather than dismissing dialogs.
 */
const levelSeed = (level: "beginner" | "intermediate" | "advanced") => ({
  experience: {
    level,
    manage: {
      arcanas: level === "advanced",
      mcp_servers: level === "advanced",
      agents: level === "advanced",
    },
    ui: {},
  },
  suggest_user_prompts: null,
  show_timestamps: null,
});

const open = async (
  page: Parameters<typeof openApp>[0],
  level: "beginner" | "intermediate" | "advanced",
) => {
  await seedUserSettings(page, levelSeed(level), {
    show_tour: false,
    experience_onboarding_dismissed: true,
  });
  await openApp(page);
};

const openSettings = async (page: Parameters<typeof openApp>[0]) => {
  await page.locator('[data-guide="user-settings"]').first().click();
  await expect(page.locator('[data-guide="settings-tab-profile"]')).toBeVisible();
};

const openChatSettings = async (page: Parameters<typeof openApp>[0]) => {
  await page.locator(".settings-toggle button:visible").first().click();
  await expect(
    page.locator('[data-guide="conversation-settings-panel"]'),
  ).toBeVisible();
};

const closeSettings = async (page: Parameters<typeof openApp>[0]) => {
  await page.keyboard.press("Escape");
  await expect(
    page.locator('[data-guide="settings-tab-profile"]'),
  ).toHaveCount(0);
};

const closeChatSettings = async (page: Parameters<typeof openApp>[0]) => {
  await page.keyboard.press("Escape");
  await expect(
    page.locator('[data-guide="conversation-settings-panel"]'),
  ).toHaveCount(0);
};

test.describe("experience levels", () => {
  test.beforeEach(async ({ page }) => {
    test.skip(isCompactViewport(page), "matrix checked on the desktop shell");
  });

  test("Beginner stays simple", async ({ page }) => {
    await open(page, "beginner");

    await expect(page.locator('[data-guide="workspace-list"]:visible')).toHaveCount(0);
    await expect(page.locator('[data-guide="arcanas"]:visible')).toHaveCount(0);
    await expect(page.locator('[data-guide="agents-list"]:visible')).toHaveCount(0);
    await expect(page.locator('[data-guide="mcp-servers-add"]:visible')).toHaveCount(0);
    await expect(page.locator('[data-guide="tools"]')).toHaveCount(0);
    await expect(page.locator('[data-guide="experience-level-button"]').first()).toBeVisible();

    await openSettings(page);
    await expect(
      page.locator('[data-guide="settings-tab-encryption"]'),
    ).toHaveCount(0);
    await expect(page.locator('[data-guide="settings-tab-data"]')).toHaveCount(0);
    await expect(page.locator('[data-guide="settings-tab-chat"]')).toBeVisible();

    await page.locator('[data-guide="settings-tab-chat"]').click();
    await expect(page.getByText("Default Model", { exact: true })).toBeVisible();
    await expect(
      page.locator('[data-guide="rendering-preference"]'),
    ).toHaveCount(0);
    const suggestions = page.getByRole("switch", {
      name: /Suggest follow-up prompts/,
    });
    const timestamps = page.getByRole("switch", {
      name: /Show message timestamps/,
    });
    await expect(suggestions).toBeChecked();
    await expect(timestamps).toBeChecked();
    await expect(
      page.getByRole("switch", { name: /Set title only on first prompt/ }),
    ).toHaveCount(0);

    await closeSettings(page);
    await openChatSettings(page);
    await expect(page.getByText("temp", { exact: true })).toHaveCount(0);
    await expect(page.getByText("top_p", { exact: true })).toHaveCount(0);
    await closeChatSettings(page);
  });

  test("Intermediate browses and stays read-only", async ({ page }) => {
    await open(page, "intermediate");

    await expect(page.locator('[data-guide="workspace-list"]:visible')).toHaveCount(1);
    await expect(page.locator('[data-guide="arcanas"]:visible')).toHaveCount(1);
    await expect(page.locator('[data-guide="mcp-servers-add"]:visible')).toHaveCount(0);
    await expect(page.locator('[data-guide="agents-list"]:visible')).toHaveCount(0);
    await expect(page.locator('[data-guide="arcanas-add"]')).toHaveCount(0);
    await expect(page.locator('[data-guide="mcp-servers-add"]')).toHaveCount(0);
    await expect(page.locator('[data-guide="agents-spawn"]')).toHaveCount(0);
    await expect(page.locator('[data-guide="tools"]')).toBeVisible();

    await openSettings(page);
    await expect(
      page.locator('[data-guide="settings-tab-encryption"]'),
    ).toBeVisible();
    await expect(page.locator('[data-guide="settings-tab-data"]')).toBeVisible();
    await page.locator('[data-guide="settings-tab-chat"]').click();
    await expect(
      page.locator('[data-guide="rendering-preference"]'),
    ).toBeVisible();
    await expect(
      page.getByRole("switch", { name: /Suggest follow-up prompts/ }),
    ).not.toBeChecked();
    await expect(
      page.getByRole("switch", { name: /Show message timestamps/ }),
    ).not.toBeChecked();

    await page.locator('[data-guide="settings-tab-advanced"]').click();
    await expect(
      page.locator('[data-guide^="experience-manage-"]'),
    ).toHaveCount(0);
    await expect(page.locator('[data-guide^="experience-ui-"]')).toHaveCount(0);
    await expect(
      page.getByText(
        /Editing Arcanas and Agents, and managing MCP servers, starts at Advanced/,
      ),
    ).toBeVisible();

    await closeSettings(page);
    await openChatSettings(page);
    await expect(page.getByText("temp", { exact: true })).toHaveCount(0);
    await expect(page.getByText("top_p", { exact: true })).toHaveCount(0);
    await closeChatSettings(page);

    await page.locator('[data-guide="tools"]').click();
    await expect(
      page.locator('[data-guide="agentic-mode-fixed"]'),
    ).toBeVisible();
    await expect(page.locator('[data-guide="agentic-mode"]')).toHaveCount(0);
  });

  test("Advanced unlocks editing, sampling and the interface list", async ({
    page,
  }) => {
    await open(page, "advanced");

    await expect(page.locator('[data-guide="agents-list"]:visible')).toHaveCount(1);
    await expect(page.locator('[data-guide="agents-spawn"]:visible')).toBeVisible();
    await expect(page.locator('[data-guide="arcanas-add"]:visible')).toBeVisible();
    await expect(page.locator('[data-guide="mcp-servers-add"]:visible')).toBeVisible();

    await openSettings(page);
    await page.locator('[data-guide="settings-tab-chat"]').click();
    await expect(
      page.getByRole("switch", { name: /Set title only on first prompt/ }),
    ).toBeVisible();
    await expect(
      page.locator('[data-guide="rendering-preference"]'),
    ).toBeVisible();

    await page.locator('[data-guide="settings-tab-advanced"]').click();
    // Arcanas and Agents have a read-only switch; MCP server management does not
    // need one, because Advanced is the capability.
    await expect(
      page.locator('[data-guide^="experience-manage-"]'),
    ).toHaveCount(2);
    await expect(
      page.locator(
        '[data-guide^="experience-ui-"]:not([data-guide="experience-ui-reset"])',
      ),
    ).toHaveCount(8);
    await expect(page.locator('[data-guide="experience-ui-reset"]')).toBeVisible();

    await closeSettings(page);
    await openChatSettings(page);
    await expect(page.getByText("temp", { exact: true })).toBeVisible();
    await expect(page.getByText("top_p", { exact: true })).toBeVisible();
    await closeChatSettings(page);

    await page.locator('[data-guide="tools"]').click();
    await expect(page.locator('[data-guide="agentic-mode"]')).toBeVisible();
  });
});
