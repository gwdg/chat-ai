// The right rail is rendered beside the conversation, so its open state is
// shared through events: the mobile header has the toggle button, and the chat
// page decides whether the chat or the rail fills a narrow screen.
export const RIGHT_PANEL_TOGGLE_EVENT = "chatai:toggle-right-side-panel";
export const RIGHT_PANEL_STATE_EVENT = "chatai:right-side-panel-state";

export const toggleRightSidePanel = () => {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(RIGHT_PANEL_TOGGLE_EVENT));
};

export const announceRightSidePanel = (open) => {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(RIGHT_PANEL_STATE_EVENT, { detail: { open } }),
  );
};
