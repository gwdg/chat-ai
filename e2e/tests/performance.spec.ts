import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { dismissWelcome, mockApi } from "./fixtures";

declare global {
  interface Window {
    __chatAiLongTasks?: number[];
    __chatAiInputDispatchDurations?: number[];
    __chatAiInputFrameDurations?: number[];
  }
}

/**
 * Responsiveness budgets for the production preview.
 *
 * `npm run test:perf` builds and serves the production bundle, so the budgets
 * describe shipped work rather than Vite dev-server transform time. Override
 * any budget with the matching PERF_* environment variable.
 */
const LOAD_BUDGET_MS = Number(process.env.PERF_LOAD_BUDGET_MS ?? 2_000);
const INTERACTION_BUDGET_MS = Number(
  process.env.PERF_INTERACTION_BUDGET_MS ?? 1_500,
);
const INPUT_BUDGET_MS = Number(process.env.PERF_INPUT_BUDGET_MS ?? 5_000);
const INPUT_DISPATCH_BUDGET_MS = Number(
  process.env.PERF_INPUT_DISPATCH_BUDGET_MS ?? 8,
);
const INPUT_FRAME_BUDGET_MS = Number(
  process.env.PERF_INPUT_FRAME_BUDGET_MS ?? 32,
);
const LONG_TASK_BUDGET_MS = Number(
  process.env.PERF_LONG_TASK_BUDGET_MS ?? 500,
);

async function installLongTaskObserver(page: Page) {
  await page.addInitScript(() => {
    window.__chatAiLongTasks = [];
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          window.__chatAiLongTasks?.push(entry.duration);
        }
      }).observe({ type: "longtask", buffered: true });
    } catch {
      // Browsers without long-task support still run the timing checks.
    }
  });
}

test.describe("performance budgets", () => {
  test.beforeEach(async ({ page }) => {
    await installLongTaskObserver(page);
    await mockApi(page);
  });

  test("the chat shell becomes interactive and opens settings quickly", async ({
    page,
  }) => {
    const start = Date.now();
    await page.goto("/");
    await dismissWelcome(page);
    await expect(page.getByRole("button", { name: "Chat settings" })).toBeVisible();
    const readyMs = Date.now() - start;

    const navigation = await page.evaluate(() => {
      const entry = performance.getEntriesByType("navigation")[0] as
        | PerformanceNavigationTiming
        | undefined;
      return {
        domContentLoaded: entry?.domContentLoadedEventEnd ?? 0,
        load: entry?.loadEventEnd ?? 0,
      };
    });

    const interactionStart = Date.now();
    await page.getByRole("button", { name: "Chat settings" }).click();
    await expect(page.getByRole("heading", { name: "Memories" })).toBeVisible();
    const interactionMs = Date.now() - interactionStart;
    const tasks = await page.evaluate(() => window.__chatAiLongTasks ?? []);
    const longestTask = Math.max(0, ...tasks);

    test.info().annotations.push(
      { type: "perf", description: `ready=${readyMs}ms` },
      { type: "perf", description: `dom=${navigation.domContentLoaded.toFixed(0)}ms` },
      { type: "perf", description: `load=${navigation.load.toFixed(0)}ms` },
      { type: "perf", description: `settings=${interactionMs}ms` },
      { type: "perf", description: `longest-task=${longestTask.toFixed(0)}ms` },
    );

    expect(readyMs).toBeLessThan(LOAD_BUDGET_MS);
    expect(navigation.domContentLoaded).toBeLessThan(LOAD_BUDGET_MS);
    expect(interactionMs).toBeLessThan(INTERACTION_BUDGET_MS);
    expect(longestTask).toBeLessThan(LONG_TASK_BUDGET_MS);
  });

  test("typing a long prompt does not block the main thread", async ({ page }) => {
    await page.goto("/");
    await dismissWelcome(page);
    const input = page.locator('textarea[name="prompt"]');
    await expect(input).toBeVisible();
    await input.click();
    await page.evaluate(() => {
      window.__chatAiLongTasks = [];
      window.__chatAiInputDispatchDurations = [];
      window.__chatAiInputFrameDurations = [];
    });

    const start = Date.now();
    await page.evaluate(async () => {
      const element = document.querySelector(
        'textarea[name="prompt"]',
      ) as HTMLTextAreaElement | null;
      if (!element) throw new Error("prompt textarea not found");
      const setter = Object.getOwnPropertyDescriptor(
        HTMLTextAreaElement.prototype,
        "value",
      )?.set;
      element.focus();
      for (let index = 0; index < 120; index += 1) {
        const updateStarted = performance.now();
        setter?.call(element, "x".repeat(index + 1));
        element.dispatchEvent(new Event("input", { bubbles: true }));
        window.__chatAiInputDispatchDurations?.push(
          performance.now() - updateStarted,
        );
        const { promise, resolve } = Promise.withResolvers<void>();
        requestAnimationFrame(() => {
          window.__chatAiInputFrameDurations?.push(
            performance.now() - updateStarted,
          );
          resolve();
        });
        await promise;
      }
    });
    const inputMs = Date.now() - start;
    const timings = await page.evaluate(() => ({
      dispatch: window.__chatAiInputDispatchDurations ?? [],
      frame: window.__chatAiInputFrameDurations ?? [],
      longTasks: window.__chatAiLongTasks ?? [],
    }));
    const p95 = (values: number[]) => {
      if (values.length === 0) return 0;
      const sorted = [...values].sort((left, right) => left - right);
      return sorted[Math.ceil(sorted.length * 0.95) - 1];
    };
    const dispatchP95 = p95(timings.dispatch);
    const dispatchMax = Math.max(0, ...timings.dispatch);
    const frameP95 = p95(timings.frame);
    const frameMax = Math.max(0, ...timings.frame);
    const longestTask = Math.max(0, ...timings.longTasks);

    test.info().annotations.push(
      { type: "perf", description: `input=${inputMs}ms` },
      {
        type: "perf",
        description: `dispatch-p95=${dispatchP95.toFixed(1)}ms`,
      },
      {
        type: "perf",
        description: `dispatch-max=${dispatchMax.toFixed(1)}ms`,
      },
      { type: "perf", description: `frame-p95=${frameP95.toFixed(1)}ms` },
      { type: "perf", description: `frame-max=${frameMax.toFixed(1)}ms` },
      { type: "perf", description: `longest-task=${longestTask.toFixed(0)}ms` },
    );

    expect(inputMs).toBeLessThan(INPUT_BUDGET_MS);
    expect(dispatchP95).toBeLessThan(INPUT_DISPATCH_BUDGET_MS);
    expect(dispatchMax).toBeLessThan(INPUT_DISPATCH_BUDGET_MS);
    expect(frameP95).toBeLessThan(INPUT_FRAME_BUDGET_MS);
    expect(frameMax).toBeLessThan(INPUT_FRAME_BUDGET_MS);
    expect(longestTask).toBeLessThan(LONG_TASK_BUDGET_MS);
  });
});
