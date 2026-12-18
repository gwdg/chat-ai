import { useCallback } from "react";

const ITEM_SELECTOR = "[data-roving-item]";

function getItems(root) {
  if (!root) return [];
  return Array.from(root.querySelectorAll(ITEM_SELECTOR)).filter(
    (item) =>
      !item.disabled &&
      item.getAttribute("aria-hidden") !== "true" &&
      !item.closest("[hidden]"),
  );
}

/**
 * Arrow-key navigation for a disclosure or dialog that contains native
 * buttons. Focus moves to the button itself, so the screen reader reads the
 * button through its normal role, name and state instead of relying on a
 * listbox that contains interactive children.
 */
export default function useRovingFocusNavigation({
  containerRef,
  searchRef,
  onEscape,
  onSearchEnter,
}) {
  return useCallback(
    (event) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }
      if (event.isComposing || event.nativeEvent?.isComposing) return;

      if (event.key === "Escape") {
        event.preventDefault();
        onEscape?.();
        return;
      }

      if (event.target === searchRef?.current) {
        const items = getItems(containerRef.current);
        if (!items.length) return;

        if (event.key === "ArrowDown") {
          event.preventDefault();
          items[0].focus();
          items[0].scrollIntoView({ block: "nearest" });
        } else if (event.key === "ArrowUp") {
          event.preventDefault();
          const last = items[items.length - 1];
          last.focus();
          last.scrollIntoView({ block: "nearest" });
        } else if (event.key === "Enter" && onSearchEnter) {
          event.preventDefault();
          onSearchEnter();
        }
        return;
      }

      const item = event.target.closest?.(ITEM_SELECTOR);
      if (!item) return;

      const items = getItems(containerRef.current);
      const current = items.indexOf(item);
      if (current === -1 || items.length === 0) return;

      let next = current;
      switch (event.key) {
        case "ArrowDown":
          next = (current + 1) % items.length;
          break;
        case "ArrowUp":
          next = (current - 1 + items.length) % items.length;
          break;
        case "Home":
          next = 0;
          break;
        case "End":
          next = items.length - 1;
          break;
        default:
          return;
      }

      event.preventDefault();
      items[next].focus();
      items[next].scrollIntoView({ block: "nearest" });
    },
    [containerRef, searchRef, onEscape, onSearchEnter],
  );
}
