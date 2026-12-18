import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import i18n from "../../../i18n";
import CourseMasteryChart from "../CourseMasteryChart";

describe("CourseMasteryChart", () => {
  it("draws one point per attempt", async () => {
    await i18n.changeLanguage("en");
    const { container } = render(
      <CourseMasteryChart
        points={[
          { attempt: 1, level: 3, learners: 2 },
          { attempt: 2, level: 6.5, learners: 3 },
        ]}
      />,
    );

    const polyline = container.querySelector("polyline");
    expect(polyline).not.toBeNull();
    expect(polyline.getAttribute("points").split(" ")).toHaveLength(2);
    expect(container.querySelectorAll("circle")).toHaveLength(2);
  });

  it("explains an empty curve", async () => {
    await i18n.changeLanguage("en");
    render(<CourseMasteryChart points={[]} />);
    expect(screen.getByText("No attempts to trace yet.")).toBeInTheDocument();
  });

  it("centres a single attempt instead of dividing by zero", async () => {
    await i18n.changeLanguage("en");
    const { container } = render(
      <CourseMasteryChart points={[{ attempt: 1, level: 5 }]} />,
    );
    expect(container.querySelector("polyline").getAttribute("points")).toMatch(
      /^\d+\.\d,\d+\.\d$/,
    );
  });
});
