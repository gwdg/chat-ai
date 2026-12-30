export type MenuAnchor = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};

export type MenuViewport = {
  width: number;
  height: number;
};

export type MenuPlacement = {
  left: number;
  top: number;
  maxHeight: number;
};

const VIEWPORT_MARGIN = 8;
const MENU_GAP = 4;

/**
 * Place a fixed menu next to its trigger without leaving the viewport.
 *
 * The sidebar used to set `left = rect.right + 5` and `top = rect.top - 5` for
 * every width. On a phone the row's "…" button sits near the right edge, so
 * that placed the whole menu off-screen to its right. Keep the preferred side
 * (right, aligned with the trigger top) when it fits, otherwise flip to the
 * left or clamp to the viewport margin; vertically clamp the same way and cap
 * the height so a tall menu can scroll inside a short landscape viewport.
 */
export function placeMenuWithinViewport({
  anchor,
  menuWidth,
  menuHeight,
  viewport,
  margin = VIEWPORT_MARGIN,
  gap = MENU_GAP,
}: {
  anchor: MenuAnchor;
  menuWidth: number;
  menuHeight: number;
  viewport: MenuViewport;
  margin?: number;
  gap?: number;
}): MenuPlacement {
  const maxHeight = Math.max(0, viewport.height - margin * 2);
  const visibleHeight = Math.min(menuHeight, maxHeight);
  const maxLeft = Math.max(margin, viewport.width - menuWidth - margin);
  const maxTop = Math.max(margin, viewport.height - visibleHeight - margin);

  let left = anchor.right + gap;
  if (left > maxLeft) {
    const onLeft = anchor.left - gap - menuWidth;
    left = onLeft >= margin ? onLeft : maxLeft;
  }
  left = Math.min(Math.max(left, margin), maxLeft);

  let top = anchor.top;
  if (top + visibleHeight > viewport.height - margin) {
    top = viewport.height - visibleHeight - margin;
  }
  top = Math.min(Math.max(top, margin), maxTop);

  return { left, top, maxHeight };
}
