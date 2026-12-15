import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import TeamFollowUps from "../TeamFollowUps";
import { PROMPT_INSERT_EVENT } from "../../../../utils/promptSend";

describe("TeamFollowUps", () => {
  it("renders each suggested prompt and asks the composer to insert it", () => {
    const received = [];
    const listener = (event) => received.push(event.detail.text);
    window.addEventListener(PROMPT_INSERT_EVENT, listener);
    try {
      render(
        <TeamFollowUps suggestions={["Check run 4", "", " Plot residuals "]} />,
      );
      expect(screen.getByText("Check run 4")).toBeInTheDocument();
      expect(screen.getAllByRole("button")).toHaveLength(2);

      fireEvent.click(screen.getByRole("button", { name: "Plot residuals" }));
      expect(received).toEqual(["Plot residuals"]);
    } finally {
      window.removeEventListener(PROMPT_INSERT_EVENT, listener);
    }
  });

  it("renders nothing without suggestions", () => {
    const { container } = render(<TeamFollowUps suggestions={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
