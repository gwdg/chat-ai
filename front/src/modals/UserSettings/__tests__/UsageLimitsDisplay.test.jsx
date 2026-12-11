import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import UserLimitsDisplay from "../UserLimitsDisplay";
import OrgLimitsDisplay from "../OrgLimitsDisplay";

describe("usage limits in the Usage tab", () => {
  it("shows the total budget next to the monthly one", () => {
    render(
      <UserLimitsDisplay
        limits={{
          user: {
            monthly_usage: 40,
            monthly_limit: 100,
            total_usage: 55.5,
            total_limit: 200,
          },
        }}
      />,
    );

    expect(screen.getByText("Monthly Usage")).toBeInTheDocument();
    expect(screen.getByText("€40.00 / €100.00")).toBeInTheDocument();
    // The sidebar has always read `total_*`; the tab has to show it too.
    expect(screen.getByText("Total Usage")).toBeInTheDocument();
    expect(screen.getByText("€55.50 / €200.00")).toBeInTheDocument();
  });

  it("shows a total that the deployment reports as a percentage", () => {
    render(
      <UserLimitsDisplay
        limits={{
          user: {
            monthly_usage_percent: 0.1,
            total_usage_percent: 0.25,
          },
        }}
      />,
    );

    expect(screen.getByText("Total Usage")).toBeInTheDocument();
    expect(screen.getByText("25.00%")).toBeInTheDocument();
  });

  it("adds nothing when the account has no total budget", () => {
    render(<UserLimitsDisplay limits={{ user: { monthly_usage: 40 } }} />);

    expect(screen.getByText("Monthly Usage")).toBeInTheDocument();
    expect(screen.queryByText("Total Usage")).not.toBeInTheDocument();
  });

  it("shows the organization total for an admin budget", () => {
    render(
      <OrgLimitsDisplay
        limits={{
          org: {
            monthly_usage: 10,
            monthly_limit: 50,
            total_usage: 90,
            total_limit: 500,
          },
        }}
      />,
    );

    expect(screen.getByText("Organization Budget Usage")).toBeInTheDocument();
    expect(screen.getByText("Organization Total Usage")).toBeInTheDocument();
    expect(screen.getByText("€90.00 / €500.00")).toBeInTheDocument();
  });

  it("shows an organization total percentage for a regular user", () => {
    render(
      <OrgLimitsDisplay
        limits={{ org: { monthly_usage_percent: 0.5, total_usage_percent: 0.8 } }}
      />,
    );

    expect(screen.getByText("50.00%")).toBeInTheDocument();
    expect(screen.getByText("Organization Total Usage")).toBeInTheDocument();
    expect(screen.getByText("80.00%")).toBeInTheDocument();
  });
});
