import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { usePanelLayout } from "../usePanelLayout";

const setViewport = (width: number, height: number) => {
  Object.defineProperty(window, "innerWidth", {
    configurable: true,
    writable: true,
    value: width,
  });
  Object.defineProperty(window, "innerHeight", {
    configurable: true,
    writable: true,
    value: height,
  });
};

describe("usePanelLayout", () => {
  afterEach(() => setViewport(1024, 768));

  it("is compact on a phone", () => {
    setViewport(390, 844);
    const { result } = renderHook(() => usePanelLayout());
    expect(result.current.isCompact).toBe(true);
    expect(result.current.sheetFullWidth).toBe(true);
  });

  it("is compact on a landscape phone because of its height", () => {
    setViewport(844, 390);
    const { result } = renderHook(() => usePanelLayout());
    expect(result.current.isCompact).toBe(true);
    expect(result.current.isShort).toBe(true);
  });

  it("keeps the rail at small-laptop width", () => {
    setViewport(1024, 768);
    const { result } = renderHook(() => usePanelLayout());
    expect(result.current.isCompact).toBe(false);
    expect(result.current.isDockedSidebar).toBe(false);
    expect(result.current.sheetFullWidth).toBe(false);
  });

  it("docks the sidebar from 1280 px", () => {
    setViewport(1440, 900);
    const { result } = renderHook(() => usePanelLayout());
    expect(result.current.isCompact).toBe(false);
    expect(result.current.isDockedSidebar).toBe(true);
    expect(result.current.isRightPanelDocked).toBe(true);
  });
});
