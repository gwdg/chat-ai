import { useMemo, useState } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { ensureCourse } = vi.hoisted(() => ({ ensureCourse: vi.fn() }));
vi.mock("../../../../utils/courseCatalog", () => ({
  ensureCourse,
  loadCourseDocument: vi.fn(),
}));
vi.mock("react-redux", () => ({ useSelector: () => undefined }));

import MarkdownRenderer from "../MarkdownRenderer";
import { AssistantMessageContext } from "../AssistantMessageContext";
import { clearBrandFeatureCache } from "../../../../config/brandFeatures";
import { getBrandProfile, setCurrentBrand } from "../../../../config/brands";

const course = {
  id: "c",
  title: "C",
  questions: [
    {
      id: "q-open",
      type: "open_end",
      question: "Why does call by value leave the variable unchanged?",
      answers: [],
      correct: [],
      skills: [],
      tags: [],
      status: "active",
      explanation: "",
    },
  ],
};

/**
 * A message whose meta the fence writes to, like the real assistant message:
 * every keystroke patches `meta`, which re-renders the markdown subtree.
 */
function Harness() {
  const [meta, setMeta] = useState({});
  const value = useMemo(
    () => ({
      getMessage: () => ({ meta }),
      setMessageMeta: (next) =>
        setMeta((current) =>
          typeof next === "function"
            ? { ...current, ...next(current) }
            : { ...current, ...next },
        ),
    }),
    [meta],
  );
  return (
    <AssistantMessageContext.Provider value={value}>
      <MemoryRouter>
        <MarkdownRenderer verdicts={[]}>
          {'```gaia-quiz\n{"course":"c","id":"q-open"}\n```'}
        </MarkdownRenderer>
      </MemoryRouter>
    </AssistantMessageContext.Provider>
  );
}

beforeEach(() => {
  ensureCourse.mockReset();
  ensureCourse.mockResolvedValue(course);
});

describe("typing in an open answer", () => {
  it("keeps the caret when the fence writes its answer to the message", async () => {
    setCurrentBrand(getBrandProfile("gaia"));
    clearBrandFeatureCache();
    try {
      render(<Harness />);
      const field = await screen.findByRole("textbox");
      field.focus();

      fireEvent.change(field, { target: { value: "a" } });
      await waitFor(() =>
        expect(screen.getByRole("textbox")).toHaveValue("a"),
      );
      // The fence remounting on the message update would leave focus on <body>.
      expect(document.activeElement).toBe(screen.getByRole("textbox"));

      fireEvent.change(screen.getByRole("textbox"), {
        target: { value: "ab" },
      });
      expect(screen.getByRole("textbox")).toHaveValue("ab");
      expect(document.activeElement).toBe(screen.getByRole("textbox"));
    } finally {
      setCurrentBrand(null);
      clearBrandFeatureCache();
    }
  });
});
