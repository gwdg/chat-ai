import type { KeyboardEvent as ReactKeyboardEvent } from "react";

export function menuItems(menu: HTMLElement | null): HTMLElement[] {
  if (!menu) return [];
  return Array.from(
    menu.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])'),
  );
}

export function focusFirstMenuItem(menu: HTMLElement | null): void {
  menuItems(menu)[0]?.focus();
}

/**
 * Shared keyboard handling for the portalled sidebar menus: arrow keys move
 * between items, Home/End jump to the ends, Escape closes and returns focus to
 * the trigger, and Tab closes so focus continues from the menu's position.
 */
export function handleMenuKeyDown(
  event: ReactKeyboardEvent<HTMLElement>,
  {
    onClose,
    trigger,
  }: {
    onClose: () => void;
    trigger?: HTMLElement | null;
  },
): void {
  if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    onClose();
    trigger?.focus?.();
    return;
  }
  if (event.key === "Tab") {
    onClose();
    return;
  }
  const items = menuItems(event.currentTarget);
  if (items.length === 0) return;
  const current = items.indexOf(document.activeElement as HTMLElement);
  let nextIndex: number | null = null;
  if (event.key === "ArrowDown") {
    nextIndex = current < 0 ? 0 : (current + 1) % items.length;
  } else if (event.key === "ArrowUp") {
    nextIndex = current < 0 ? items.length - 1 : (current - 1 + items.length) % items.length;
  } else if (event.key === "Home") {
    nextIndex = 0;
  } else if (event.key === "End") {
    nextIndex = items.length - 1;
  }
  if (nextIndex === null) return;
  event.preventDefault();
  items[nextIndex]?.focus();
}
