import { useEffect, useState } from "react";

import { RIGHT_PANEL_STATE_EVENT } from "../utils/rightSidePanel";

/**
 * The open state announced by the right side panel (`MetaChangesPanel`). Pages
 * use it to give the panel the whole content column on compact screens instead
 * of squeezing the chat beside it.
 */
export function useRightPanelOpen() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onChange = (event: Event) =>
      setOpen(Boolean((event as CustomEvent).detail?.open));
    window.addEventListener(RIGHT_PANEL_STATE_EVENT, onChange);
    return () => window.removeEventListener(RIGHT_PANEL_STATE_EVENT, onChange);
  }, []);

  return open;
}
