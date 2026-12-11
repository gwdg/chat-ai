import { beforeEach, describe, expect, it, vi } from "vitest";

const STORAGE_KEY = "chatai.course-subscriptions.v1";

// The store keeps its list in module state and reads localStorage on import, so
// every test gets a fresh module instance.
const freshStore = async () => {
  vi.resetModules();
  return import("../courseSubscriptions");
};

beforeEach(() => {
  localStorage.clear();
});

describe("courseSubscriptions", () => {
  it("subscribes once and persists the shell the sidebar needs", async () => {
    const store = await freshStore();

    store.subscribeCourse({
      id: "c-programmierung",
      path: "courses/c-programmierung.json",
      title: "Programmierung",
      description: "Grundlagen",
    });
    store.subscribeCourse({
      id: "c-programmierung",
      title: "Doppelt",
    });

    expect(store.getCourseSubscriptions()).toEqual([
      {
        id: "c-programmierung",
        path: "courses/c-programmierung.json",
        title: "Programmierung",
        description: "Grundlagen",
      },
    ]);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY))).toHaveLength(1);
  });

  it("removes a subscription and reports whether an id is subscribed", async () => {
    const store = await freshStore();
    store.subscribeCourse({ id: "c-algebra", title: "Algebra" });

    expect(store.isCourseSubscribed("c-algebra")).toBe(true);

    store.unsubscribeCourse("c-algebra");

    expect(store.isCourseSubscribed("c-algebra")).toBe(false);
    expect(store.getCourseSubscriptions()).toEqual([]);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY))).toEqual([]);
  });

  it("falls back to the id when a stored course has no title", async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([
        { id: "c-chemie" },
        { id: "c-chemie", title: "Duplicate" },
        { title: "Without id" },
      ]),
    );
    const store = await freshStore();

    expect(store.getCourseSubscriptions()).toEqual([
      { id: "c-chemie", title: "c-chemie" },
    ]);
  });
});
