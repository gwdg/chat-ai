import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import i18n from "../../../i18n";
import TopicProgressBar from "../TopicProgressBar";

describe("TopicProgressBar", () => {
  it("shows the min-max range of a topic and names it for assistive tech", async () => {
    await i18n.changeLanguage("en");
    render(
      <TopicProgressBar
        progress={{ min: 2, max: 8, average: 5, practiced: 2, total: 3 }}
      />,
    );

    expect(screen.getByText("2.0–8.0")).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: /2\.0–8\.0; 2 of 3 skills practised/ }),
    ).toBeInTheDocument();
  });

  it("marks an untouched topic instead of drawing a fake range", async () => {
    await i18n.changeLanguage("en");
    render(
      <TopicProgressBar
        progress={{ min: 0, max: 0, average: 0, practiced: 0, total: 4 }}
      />,
    );

    expect(screen.getByText("—")).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: /not started; 0 of 4 skills practised/ }),
    ).toBeInTheDocument();
  });
});
