import {
  expect,
  isCompactViewport,
  openApp,
  openSidebar,
  seedUserSettings,
  sendPrompt,
  test,
} from "./fixtures";

/**
 * The three-panel stack of the app shell, checked on every viewport class:
 *
 *   left side panel (chats)  |  central panel  |  right side panel (files)
 *                                                 + a preview layer above it
 *
 * In the compact layout (phones, landscape phones and short windows) one panel
 * is visible at a time: the top bar opens the left sheet, a chat click shows the
 * chat, and the right panel replaces the chat only when it is explicitly opened.
 * The rail tier (768–1279 px) and the docked desktop tier keep the panel beside
 * the content. `chrome-landscape` and `chrome-small-laptop` run this spec only.
 */
const WORKSPACE_NAME = "Layout workspace";

const viewportOf = (page: Parameters<typeof isCompactViewport>[0]) =>
  page.viewportSize() ?? { width: 1440, height: 900 };

const rightPanel = (page: Parameters<typeof isCompactViewport>[0]) =>
  page
    .locator("aside")
    .filter({ has: page.locator('[data-guide="meta-tab-strip"]') })
    .last();

// The layout specs are about the shell, not the experience presets: the right
// panel and the Data tab are Intermediate surfaces, so the profile is seeded at
// that level before each test. A partial interface seed replaces the slice, so
// the docked sidebar is named as well.
test.beforeEach(async ({ page }) => {
  await seedUserSettings(
    page,
    {
      experience: {
        level: "intermediate",
        manage: { arcanas: false, mcp_servers: false, agents: false },
        ui: {},
      },
    },
    {
      show_tour: false,
      experience_onboarding_dismissed: true,
      show_sidebar: true,
      show_settings: false,
    },
  );
});

test.describe("panel layout", () => {
  test("keeps the left sheet, the chat and the right panel in one stack", async ({
    page,
  }) => {
    const viewport = viewportOf(page);
    const compact = isCompactViewport(page);
    const docked = viewport.width >= 1280 && !compact;

    await openApp(page);

    // The top bar belongs to the compact layout only. It carries navigation and
    // the side-panel toggle, not the brand logo (that lives in the left sheet).
    const nav = page.locator("nav").first();
    if (compact) {
      await expect(nav).toBeVisible();
      await expect(nav.locator("img")).toHaveCount(0);

      // Footer controls stay on one line and are small enough that four of them
      // do not cost a second row.
      const footerControls = page.locator(
        '.interface-toggles [data-guide]:visible',
      );
      const footerBoxes = await footerControls.evaluateAll((controls) =>
        controls.map((control) => control.getBoundingClientRect().toJSON()),
      );
      expect(Math.max(...footerBoxes.map((box) => box.height))).toBeLessThanOrEqual(26);
      expect(
        Math.max(...footerBoxes.map((box) => box.y)) -
          Math.min(...footerBoxes.map((box) => box.y)),
      ).toBeLessThanOrEqual(1);
    } else {
      await expect(page.locator("nav")).toHaveCount(0);
    }

    const waitDrawerClosed = async () => {
      if (docked) return;
      await expect
        .poll(
          async () =>
            (await page.locator("#sidebardrawer").boundingBox())?.x ?? 0,
        )
        .toBeLessThan(0);
    };

    if (docked) {
      // The sidebar is a docked column; there is no overlay sheet to measure.
      await expect(
        page.getByRole("button", { name: "New Chat" }).first(),
      ).toBeVisible();
    } else {
      await openSidebar(page);
      const drawer = page.locator("#sidebardrawer");
      await expect(drawer).toBeVisible();
      const drawerBox = await drawer.boundingBox();
      expect(drawerBox).not.toBeNull();
      if (compact) {
        // A phone's left sheet is the whole content area.
        expect(drawerBox!.width).toBeGreaterThanOrEqual(viewport.width - 2);
      } else {
        // Tablet/small-laptop sheet: 22 rem, never the whole width.
        expect(drawerBox!.width).toBeLessThanOrEqual(22 * 16 + 1);
      }

      if (compact) {
        // The user avatar lives in the sheet header, not in the footer block, so
        // the list keeps the height the old profile card used.
        const userBox = await page
          .locator('#sidebardrawer [data-guide="user-settings"]:visible')
          .first()
          .boundingBox();
        const listBox = await page
          .locator('#sidebardrawer [data-guide="sidebar-list"]')
          .boundingBox();
        expect(userBox!.y).toBeLessThan(listBox!.y);
        await expect(page.locator(".user-profile-block:visible")).toHaveCount(0);
      }

      if (compact) {
        // A compact sheet folds the help/meta, new-chat, import and user
        // actions into the brand row and spends the rest of the height on the
        // list.
        const actions = page.locator('[data-guide="sidebar-compact-actions"]');
        await expect(actions).toBeVisible();
        const actionBoxes = await actions
          .locator("button:visible")
          .evaluateAll((buttons) =>
            buttons.map((button) => button.getBoundingClientRect().toJSON()),
          );
        const actionY = Math.min(...actionBoxes.map((box) => box.y));
        expect(
          Math.max(...actionBoxes.map((box) => box.y)) - actionY,
        ).toBeLessThanOrEqual(2);
        // The user and Chatty sit next to the brand on the same line.
        for (const guide of ["user-settings", "meta-chat"]) {
          const box = await page
            .locator(`[data-guide="${guide}"]:visible`)
            .first()
            .boundingBox();
          expect(box).not.toBeNull();
          expect(Math.abs(box!.y - actionY)).toBeLessThanOrEqual(2);
        }
      }

      // The sheet's own close control returns to the content.
      await drawer.getByRole("button", { name: "Close Sidebar" }).click();
      await waitDrawerClosed();
      await openSidebar(page);
    }

    // A new chat from the left sheet shows up immediately; the sheet steps
    // aside so the chat is not left behind an overlay.
    // The rail keeps its own New Chat icon; the expanded panel or the overlay
    // sheet is rendered after it, so its copy is the last one.
    await page
      .getByRole("button", { name: "New Chat" })
      .last()
      .click();
    await waitDrawerClosed();
    await expect(page.locator('textarea[name="prompt"]')).toBeVisible();

    // Selecting another chat must land on the chat, never on the Files panel —
    // even though a chat can have a workspace and the row used to carry that
    // intent.
    if (!docked) await openSidebar(page);
    const chatsHeader = page
      .getByRole("button", { name: /^Chats/ })
      .first();
    if ((await chatsHeader.getAttribute("aria-expanded")) === "false") {
      await chatsHeader.click();
    }
    const otherChat = page
      .locator('[data-current="false"]')
      .filter({ hasText: "Untitled Chat" })
      .first();
    // Dispatch the row's own handler; its menu button and the sticky section
    // header would otherwise take a coordinate click on a short viewport.
    await otherChat.evaluate((row) => (row as HTMLElement).click());
    await waitDrawerClosed();
    const promptBox = page.locator('textarea[name="prompt"]');
    await expect(promptBox).toBeVisible();
    await expect(page.locator('[data-guide="meta-tab-strip"]')).toHaveCount(0);
    if (compact && viewport.height <= 520) {
      // A landscape phone keeps the composer to one compact line.
      const promptBoxSize = await promptBox.boundingBox();
      expect(promptBoxSize!.height).toBeLessThanOrEqual(60);
    }

    if (!compact) {
      // Let the opened chat hydrate its id; the per-chat fold key resets the
      // panel when it changes, and a click before that would be undone.
      await page.waitForTimeout(300);
    }

    if (compact) {
      // The right panel is a full-width replacement, opened from the top bar.
      await page.locator('[data-guide="open-right-side-panel"]').click();
      const panel = rightPanel(page);
      await expect(panel).toBeVisible();
      const panelBox = await panel.boundingBox();
      expect(panelBox).not.toBeNull();
      expect(panelBox!.width).toBeGreaterThanOrEqual(viewport.width - 2);
      // The chat gives the column up instead of being squeezed beside it.
      await expect(page.locator('textarea[name="prompt"]')).toBeHidden();

      await panel.getByRole("button", { name: "Back" }).click();
      await expect(page.locator('textarea[name="prompt"]')).toBeVisible();
      await expect(page.locator('[data-guide="meta-tab-strip"]')).toHaveCount(0);
    } else {
      // Docked layouts keep the chat and put the panel beside it.
      const expand = page.getByRole("button", {
        name: "Expand right side panel",
      });
      if (await expand.isVisible().catch(() => false)) await expand.click();
      const panel = rightPanel(page);
      await expect(panel).toBeVisible();
      expect(await page.locator('textarea[name="prompt"]').isVisible()).toBe(
        true,
      );
      const panelBox = await panel.boundingBox();
      expect(panelBox!.width).toBeLessThan(viewport.width - 200);
      await panel.getByRole("button", { name: "Collapse right side panel" }).click();
    }

    // Creating a workspace opens its chat home. Files stay one click away; the
    // page never lands on the panel by itself.
    await openSidebar(page);
    await page
      .getByRole("button", { name: "New workspace" })
      .evaluate((button) => (button as HTMLElement).click());
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Workspace name").fill(WORKSPACE_NAME);
    await page.getByTestId("create-workspace-create").click();
    await expect(page).toHaveURL(/\/workspace\/[^/]+$/);
    await expect(
      page.getByRole("heading", { name: WORKSPACE_NAME }),
    ).toBeVisible();
    await waitDrawerClosed();

    if (compact) {
      await expect(page.locator('[data-guide="meta-tab-strip"]')).toHaveCount(0);
      await page.locator('[data-guide="open-right-side-panel"]').click();
      await expect(rightPanel(page)).toBeVisible();
      await expect(
        page.getByRole("heading", { name: WORKSPACE_NAME }),
      ).toHaveCount(0);
      await rightPanel(page).getByRole("button", { name: "Back" }).click();
      await expect(
        page.getByRole("heading", { name: WORKSPACE_NAME }),
      ).toBeVisible();
    } else if (docked) {
      // Docked layouts start with the panel open.
      await expect(rightPanel(page)).toBeVisible();
    } else {
      // Rail layouts start folded, like a chat's Files rail.
      const expand = page.getByRole("button", {
        name: "Expand right side panel",
      });
      if (await expand.isVisible().catch(() => false)) await expand.click();
      await expect(rightPanel(page)).toBeVisible();
    }

    // The preview is the fourth layer: a chat attachment opens it above the
    // panel stack, full screen in compact mode.
    await openApp(page, "/chat");
    // `/chat` resolves to a stored conversation (or a new one) in an effect, so
    // the URL settles a moment after the page loads. Sending before that lands
    // on a conversation the navigation then replaces.
    await expect(page).toHaveURL(/\/chat\/[0-9a-f-]{36}/);
    await page
      .locator('.prompt-area input[type="file"]:not([accept])')
      .first()
      .setInputFiles({
        name: "layout-check.txt",
        mimeType: "text/plain",
        buffer: Buffer.from("layout check\n"),
      });
    await expect(
      page
        .locator('[data-guide="attachment-card"]')
        .filter({ hasText: "layout-check.txt" }),
    ).toBeVisible();
    await sendPrompt(page, "Confirm the layout");
    await expect(
      page.getByText(/Mocked reply to: Confirm the layout/),
    ).toBeVisible({ timeout: 20_000 });

    await page
      .getByText("layout-check.txt", { exact: true })
      .last()
      .evaluate((name) => (name as HTMLElement).click());
    if (compact) {
      const preview = page.locator('aside[aria-label="layout-check.txt"]');
      await expect(preview).toBeVisible();
      const previewBox = await preview.boundingBox();
      expect(previewBox).not.toBeNull();
      expect(previewBox!.width).toBeGreaterThanOrEqual(viewport.width - 2);
      await preview.getByRole("button", { name: "Back" }).click();
      await expect(preview).toHaveCount(0);
    } else {
      // Docked layouts host the preview in the right panel's Preview tab.
      const preview = page.locator('[data-guide="workspace-preview-panel"]');
      await expect(preview).toBeVisible();
      await expect(preview).toContainText("layout-check.txt");
      await preview
        .locator('button[data-guide="workspace-preview-close"]')
        .click();
      await expect(preview).toHaveCount(0);
    }
    await expect(page.locator('textarea[name="prompt"]')).toBeVisible();
  });
});

test.describe("user settings in every layout", () => {
  test("opens the same tabs and sections on phone, landscape and desktop", async ({
    page,
  }) => {
    const viewport = viewportOf(page);
    const docked = viewport.width >= 1280 && !isCompactViewport(page);
    await openApp(page);
    if (!docked) await openSidebar(page);

    // The rail and the expanded panel both render a user card; the open panel
    // covers the rail, so only one is visible.
    await page
      .locator('[data-guide="user-settings"]:visible')
      .last()
      .click();
    await expect(
      page.getByText("User Profile Settings", { exact: true }),
    ).toBeVisible();
    const dialog = page.locator('[data-guide="modal-panel"]:visible');

    // The dialog enters with a 200 ms scale animation; measure after it settled.
    await page.waitForTimeout(250);
    // The dialog must fit the viewport it was opened in, including a short
    // landscape window; BaseModal scrolls rather than clipping.
    const box = await dialog.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width + 1);
    expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height + 1);
    if (isCompactViewport(page)) {
      // A compact screen gives the settings dialog the whole screen; closing it
      // returns to the page (or left sheet) underneath.
      expect(box!.x).toBe(0);
      expect(box!.y).toBe(0);
      expect(box!.width).toBeGreaterThanOrEqual(viewport.width - 1);
      expect(box!.height).toBeGreaterThanOrEqual(viewport.height - 1);
    }

    // The tab ids are the deep-link vocabulary: `data` then its sections.
    await dialog.locator('[data-guide="settings-tab-data"]').click();
    await expect(
      dialog.locator('[data-guide="data-section-manage"]'),
    ).toBeVisible();
    const backup = dialog.locator('[data-guide="data-subtab-backup"]');
    if (await backup.isVisible().catch(() => false)) {
      await backup.click();
      await expect(
        dialog.locator('[data-guide="data-section-backup"]'),
      ).toBeVisible();
    }

    await page.locator('button[aria-label="Close dialog"]:visible').click();
    await expect(
      page.getByText("User Profile Settings", { exact: true }),
    ).toHaveCount(0);
    // The parent screen (the left sheet on compact, the sidebar otherwise) is
    // back, not an empty overlay.
    await expect(
      page.locator('[data-guide="user-settings"]:visible').last(),
    ).toBeVisible();
  });
});

test.describe("German settings title", () => {
  test("opens the same dialog as Benutzereinstellungen", async ({ page }) => {
    const viewport = viewportOf(page);
    await page.addInitScript(() => {
      localStorage.setItem("i18nextLng", "de");
    });
    await openApp(page);
    const docked = viewport.width >= 1280 && !isCompactViewport(page);
    if (!docked) await openSidebar(page);

    await page
      .locator('[data-guide="user-settings"]:visible')
      .last()
      .click();
    await expect(
      page.getByText("Benutzereinstellungen", { exact: true }),
    ).toBeVisible();
    await page.locator('button[aria-label="Close dialog"]:visible').click();
  });
});
