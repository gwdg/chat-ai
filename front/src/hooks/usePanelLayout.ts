import { useWindowSize } from "./useWindowSize";

/**
 * The three panel tiers of the app shell.
 *
 * - `compact`: one panel at a time. The top bar is visible, the left sheet and
 *   the right panel overlay the content and replace it, and a file preview is a
 *   full-screen layer above both. Covers phone portrait, phone landscape
 *   (a short viewport) and short browser windows.
 * - `rail`: 768–1279 px at a usable height. The 4 rem rail is visible, the left
 *   sheet slides over it, and the right panel is docked.
 * - `docked`: >= 1280 px. Rail plus the expanded 15 rem sidebar; the right
 *   panel is docked.
 *
 * A landscape phone is wider than 768 px but only ~390 px tall, so width alone
 * would hand it the tablet layout. The height rule is the orientation switch.
 */
export const COMPACT_MAX_WIDTH = 768;
export const SHORT_MAX_HEIGHT = 520;
export const DOCKED_MIN_WIDTH = 1280;

export function usePanelLayout() {
  const { windowWidth, windowHeight } = useWindowSize();
  const isShort = windowHeight <= SHORT_MAX_HEIGHT;
  const isCompact = windowWidth < COMPACT_MAX_WIDTH || isShort;
  const isDockedSidebar = windowWidth >= DOCKED_MIN_WIDTH && !isCompact;

  return {
    windowWidth,
    windowHeight,
    isShort,
    isCompact,
    /** Rail + expanded 15 rem sidebar. */
    isDockedSidebar,
    /** Whether the right panel can sit beside the chat instead of replacing it. */
    isRightPanelDocked: !isCompact,
    /** The left sheet takes the whole content area in compact mode. */
    sheetFullWidth: isCompact,
  };
}
