import { afterEach, describe, expect, it, vi } from "vitest";

import {
  directAgentAccessAllowed,
  directAgentAccessAllowedFor,
  isLocalAgentServer,
  isLoopbackHost,
  isServiceManagedAgent,
} from "../agentAccess";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("agent access", () => {
  it.each(["localhost", "LOCALHOST", "127.0.0.1", "::1", "[::1]", " localhost "])(
    "treats %s as a local host",
    (hostname) => {
      expect(isLoopbackHost(hostname)).toBe(true);
      expect(directAgentAccessAllowed(hostname)).toBe(true);
    },
  );

  it.each(["example.com", "192.168.178.82", "0.0.0.0", "", null])(
    "treats %s as a deployment host",
    (hostname) => {
      expect(isLoopbackHost(hostname)).toBe(false);
      expect(directAgentAccessAllowed(hostname)).toBe(false);
    },
  );

  it("reads the browser host when no hostname is passed", () => {
    // jsdom serves the app from localhost, so the default is local access.
    expect(directAgentAccessAllowed()).toBe(true);
  });

  it("allows direct access on any host when the deployment opts in", () => {
    vi.stubEnv("VITE_ALLOW_DIRECT_AGENTS", "true");
    expect(directAgentAccessAllowed("example.com")).toBe(true);
    expect(directAgentAccessAllowed("0.0.0.0")).toBe(true);
  });

  it.each(["false", "", "true-ish"])(
    "does not opt in for %s",
    (value) => {
      vi.stubEnv("VITE_ALLOW_DIRECT_AGENTS", value);
      expect(directAgentAccessAllowed("example.com")).toBe(false);
    },
  );

  it("recognises an agent served by the agent service", () => {
    expect(isServiceManagedAgent({ serviceAgentId: "service-1" })).toBe(true);
    expect(isServiceManagedAgent({ serviceAgentId: "" })).toBe(false);
    expect(isServiceManagedAgent({})).toBe(false);
    expect(isServiceManagedAgent(undefined)).toBe(false);
  });

  it.each([
    "http://127.0.0.1:9000",
    "http://localhost:9000",
    "https://[::1]:9000",
  ])("treats %s as a local OpenCode server", (serverUrl) => {
    expect(isLocalAgentServer({ serverUrl })).toBe(true);
  });

  it.each([
    "https://agent.example.com:9000",
    "http://192.168.178.82:9000",
    "/agents/service-1/opencode",
    "not a url",
    "",
  ])("does not treat %s as a local OpenCode server", (serverUrl) => {
    expect(isLocalAgentServer({ serverUrl })).toBe(false);
  });

  it("always allows a local OpenCode server, even from a deployed page", () => {
    // `127.0.0.1` is the browser user's own machine, not the web server, so a
    // local OpenCode stays reachable wherever Chat AI was served from.
    expect(
      directAgentAccessAllowedFor(
        { serverUrl: "http://127.0.0.1:9000" },
        "example.com",
      ),
    ).toBe(true);
    expect(
      directAgentAccessAllowedFor(
        { serverUrl: "https://agent.example.com:9000" },
        "example.com",
      ),
    ).toBe(false);
    expect(
      directAgentAccessAllowedFor(
        { serverUrl: "http://127.0.0.1:9000" },
        "localhost",
      ),
    ).toBe(true);
  });
});
