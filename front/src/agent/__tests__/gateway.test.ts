import { describe, expect, it } from "vitest";

import { addGatewayFields, gatewayRequestFields } from "../gateway";

describe("gatewayRequestFields", () => {
  it("keeps a legacy Arcana that is not a read collection", () => {
    expect(
      gatewayRequestFields({
        tools: { arcana: true },
        arcana: { id: "owner/collection" },
      }),
    ).toEqual({ arcana: { id: "owner/collection" } });
  });

  it("does not ask the gateway for a collection the chat reads itself", () => {
    expect(
      gatewayRequestFields({
        tools: { arcana: true },
        arcana: { id: "owner/collection" },
        arcana_shares: [{ collection: "owner/collection" }],
      }),
    ).toEqual({});
  });
});

describe("addGatewayFields", () => {
  it("turns a legacy Arcana into a tool request", () => {
    const payload: Record<string, unknown> = {
      model: "bridge/m",
      tools: [{ type: "function" }],
    };

    addGatewayFields(payload, { arcana: { id: "owner/collection" } });

    expect(payload.arcana).toEqual({ id: "owner/collection" });
    expect(payload.enable_tools).toBe(true);
    // The agent's own function tools stay in the request.
    expect(payload.tools).toEqual([{ type: "function" }]);
  });

  it("does not touch enable_tools without an Arcana", () => {
    const payload: Record<string, unknown> = { model: "bridge/m" };

    addGatewayFields(payload, {});

    expect(payload.enable_tools).toBeUndefined();
  });
});
