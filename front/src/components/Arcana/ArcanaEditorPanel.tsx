import { useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";

import ArcanaManager from "./ArcanaManager";
import MetaChangesPanel from "../Meta/MetaChangesPanel";
import type { RagCollection, RagFile } from "../../workspace/providers/saiaRag";

export const ARCANA_EDITOR_WIDTH_KEY = "chatai.arcana.editor-width";
export const ARCANA_EDITOR_COLLAPSED_KEY = "chatai.arcana.editor-collapsed";
const LEGACY_OPEN_KEY = "chatai.arcana.editor-open";

const DEFAULT_WIDTH = 520;
const MIN_WIDTH = 320;
const MAX_WIDTH = 1024;

/**
 * The panel used to store "open" in its own key. Carry that choice over once
 * so a user who had chosen a side keeps it after the panel became a regular
 * right side panel (which stores whether it is collapsed).
 */
const migrateLegacyOpenPreference = () => {
  try {
    const legacy = localStorage.getItem(LEGACY_OPEN_KEY);
    if (legacy === null) return;
    if (localStorage.getItem(ARCANA_EDITOR_COLLAPSED_KEY) === null) {
      localStorage.setItem(
        ARCANA_EDITOR_COLLAPSED_KEY,
        legacy === "true" ? "false" : "true",
      );
    }
    localStorage.removeItem(LEGACY_OPEN_KEY);
  } catch {
    // A disabled store only costs the preference.
  }
};

type ArcanaEditorPanelProps = {
  collection: RagCollection;
  initialTab?: "files" | "search" | "share";
  focus?: "upload";
  onFiles?: (files: RagFile[]) => void;
  /** A deep link asks the shared right side panel to unfold. */
  expandSignal?: number;
};

/**
 * The collection editor, docked on the right of its page.
 *
 * It uses the same right side panel shell as a chat's Files rail: collapsed on
 * a narrow window with its label on the rail, resizable and remembered on the
 * desktop, opened from the compact header's right-panel button on a phone, and
 * unfolded by a sidebar deep link. The panel width is remembered per browser;
 * `ArcanaManager` renders without its own border because this panel is the
 * card.
 */
export default function ArcanaEditorPanel({
  collection,
  initialTab = "files",
  focus,
  onFiles,
  expandSignal = 0,
}: ArcanaEditorPanelProps) {
  const { t } = useTranslation();
  const migrated = useRef(false);
  if (!migrated.current) {
    migrated.current = true;
    migrateLegacyOpenPreference();
  }

  const tabs = useMemo(
    () => [
      {
        id: "editor",
        label: t("arcanas.page_editor"),
        content: (
          <ArcanaManager
            collection={collection}
            initialTab={initialTab}
            focus={focus}
            onFiles={onFiles}
            framed={false}
          />
        ),
        contentClassName: "flex flex-col",
      },
    ],
    [collection, initialTab, focus, onFiles, t],
  );

  return (
    <MetaChangesPanel
      tabs={tabs}
      activeTab="editor"
      showChanges={false}
      expandSignal={expandSignal}
      widthStorageKey={ARCANA_EDITOR_WIDTH_KEY}
      defaultWidth={DEFAULT_WIDTH}
      minWidth={MIN_WIDTH}
      maxWidth={MAX_WIDTH}
      collapsedStorageKey={ARCANA_EDITOR_COLLAPSED_KEY}
      resizeLabel={t("arcanas.page_editor_resize")}
      collapseLabel={t("arcanas.page_editor_hide")}
      expandLabel={t("arcanas.page_editor_show")}
      ariaLabel={t("arcanas.page_editor")}
      dataGuide="arcana-editor"
    />
  );
}
