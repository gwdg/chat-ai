import { useCallback, useEffect, useLayoutEffect, useState, useRef } from "react";
import type { RefObject } from "react";

import { placeMenuWithinViewport } from "../../utils/menuPosition";
import type { MenuAnchor, MenuPlacement } from "../../utils/menuPosition";

const FALLBACK_MENU_WIDTH = 176;
const FALLBACK_MENU_HEIGHT = 220;

/**
 * Position a portalled menu beside the trigger it was opened from. Measuring
 * happens in a layout effect so the menu is placed before paint, and again on
 * resize or scroll in case the viewport or sidebar changes underneath it.
 */
export function useAnchoredMenuPosition(
  menuRef: RefObject<HTMLElement | null>,
  anchor: MenuAnchor | null,
  open: boolean,
): MenuPlacement {
  const [position, setPosition] = useState<MenuPlacement>({
    left: 0,
    top: 0,
    maxHeight: 0,
  });
  const updateRef = useRef<() => void>(() => {});

  const update = useCallback(() => {
    if (!open || !anchor) return;
    const rect = menuRef.current?.getBoundingClientRect();
    const next = placeMenuWithinViewport({
      anchor,
      menuWidth: rect?.width || FALLBACK_MENU_WIDTH,
      menuHeight: rect?.height || FALLBACK_MENU_HEIGHT,
      viewport: { width: window.innerWidth, height: window.innerHeight },
    });
    setPosition((previous) =>
      previous.left === next.left &&
      previous.top === next.top &&
      previous.maxHeight === next.maxHeight
        ? previous
        : next,
    );
  }, [anchor, menuRef, open]);

  updateRef.current = update;

  useLayoutEffect(() => {
    update();
  }, [update]);

  useEffect(() => {
    if (!open || !anchor) return undefined;
    const handle = () => updateRef.current();
    window.addEventListener("resize", handle);
    window.addEventListener("scroll", handle, true);
    return () => {
      window.removeEventListener("resize", handle);
      window.removeEventListener("scroll", handle, true);
    };
  }, [anchor, open]);

  return position;
}
