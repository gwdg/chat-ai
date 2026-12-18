import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../../modals/ModalContext", () => ({
  useModal: () => ({ openModal: vi.fn() }),
}));

import TemperatureSlider from "../TemperatureSlider";
import TopPSlider from "../TopPSlider";

describe("chat setting sliders", () => {
  it("names the temperature slider for assistive tech", () => {
    render(
      <TemperatureSlider
        localState={{ settings: { temperature: 0.5 } }}
        setLocalState={vi.fn()}
      />,
    );

    expect(screen.getByRole("slider", { name: "Temperature" })).toBeInTheDocument();
  });

  it("names the top_p slider for assistive tech", () => {
    render(
      <TopPSlider
        localState={{ settings: { top_p: 0.5 } }}
        setLocalState={vi.fn()}
      />,
    );

    expect(screen.getByRole("slider", { name: "Top-p" })).toBeInTheDocument();
  });
});
