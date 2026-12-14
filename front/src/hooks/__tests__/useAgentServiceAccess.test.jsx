import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useAgentServiceAccess } from "../useAgentServiceAccess";

const service = vi.hoisted(() => ({ access: vi.fn() }));

vi.mock("../../apis/agentService", () => ({
  getServiceAgentAccess: (...args) => service.access(...args),
}));

function AccessProbe() {
  return <span>{useAgentServiceAccess()}</span>;
}

beforeEach(() => {
  service.access.mockReset();
});

describe("useAgentServiceAccess", () => {
  it("starts undecided, not denied", () => {
    service.access.mockReturnValue(new Promise(() => {}));

    render(<AccessProbe />);

    expect(screen.getByText("checking")).toBeInTheDocument();
  });

  it("grants access when the agent control route answers", async () => {
    service.access.mockResolvedValue([]);

    render(<AccessProbe />);

    expect(await screen.findByText("granted")).toBeInTheDocument();
  });

  it("denies access when the engine refuses with 403", async () => {
    service.access.mockRejectedValue(Object.assign(new Error("forbidden"), { status: 403 }));

    render(<AccessProbe />);

    expect(await screen.findByText("denied")).toBeInTheDocument();
  });

  it("stays unknown when the control route fails for another reason", async () => {
    service.access.mockRejectedValue(Object.assign(new Error("unavailable"), { status: 503 }));

    render(<AccessProbe />);

    expect(await screen.findByText("unknown")).toBeInTheDocument();
  });

  it("settles on unknown when the request rejects without a status", async () => {
    service.access.mockRejectedValue(new Error("network down"));

    render(<AccessProbe />);

    expect(await screen.findByText("unknown")).toBeInTheDocument();
  });
});
