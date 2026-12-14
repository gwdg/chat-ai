import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useOnlineStatus } from "../useOnlineStatus";

const setOnline = (value) => {
  Object.defineProperty(navigator, "onLine", {
    configurable: true,
    get: () => value,
  });
};

describe("useOnlineStatus", () => {
  it("follows the browser online and offline events", () => {
    setOnline(true);
    const { result } = renderHook(() => useOnlineStatus());
    expect(result.current).toBe(true);

    setOnline(false);
    act(() => window.dispatchEvent(new Event("offline")));
    expect(result.current).toBe(false);

    setOnline(true);
    act(() => window.dispatchEvent(new Event("online")));
    expect(result.current).toBe(true);
  });
});
