import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Folder } from "lucide-react";
import BaseModal from "../BaseModal";
import { useToast } from "../../hooks/useToast";
import {
  fetchCuratedSkillPackage,
  loadCuratedSkillsCatalog,
} from "../../utils/personaCatalog";
import { writeSkillPackage } from "../../utils/skills";
import { notifyWorkspaceFilesChanged } from "../../workspace/filesChanged";

export default function ImportSkillsModal({ isOpen, onClose, conversationId, workspaceId }) {
  const { t } = useTranslation();
  const { notifySuccess, notifyError } = useToast();
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(new Set());
  const [activeCategory, setActiveCategory] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) {
      setSelected(new Set());
      setQuery("");
      setActiveCategory(null);
      setError("");
      return;
    }
    let cancelled = false;
    setLoading(true);
    loadCuratedSkillsCatalog()
      .then((entries) => {
        if (!cancelled) setSkills(entries);
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message || String(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  const visible = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return needle
      ? skills.filter(
          (skill) =>
            skill.name.toLocaleLowerCase().includes(needle) ||
            skill.id.toLocaleLowerCase().includes(needle) ||
            (skill.category || "").toLocaleLowerCase().includes(needle) ||
            (skill.description || "").toLocaleLowerCase().includes(needle),
        )
      : skills;
  }, [skills, query]);

  const grouped = useMemo(() => {
    const map = new Map();
    for (const skill of visible) {
      const category = skill.category || "Other";
      if (!map.has(category)) map.set(category, []);
      map.get(category).push(skill);
    }
    return [...map.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([category, items]) => ({
        category,
        items: items.sort((a, b) => a.name.localeCompare(b.name)),
      }));
  }, [visible]);

  const toggle = (id) => {
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const importSelected = async () => {
    if (!selected.size) return;
    setImporting(true);
    setError("");
    const target = workspaceId
      ? { kind: "workspace", workspaceId }
      : { kind: "chat", conversationId };
    try {
      for (const id of selected) {
        const files = await fetchCuratedSkillPackage(id);
        if (files?.length) await writeSkillPackage(target, id, files);
      }
      if (workspaceId) notifyWorkspaceFilesChanged(workspaceId);
      notifySuccess(t("skills.imported", { count: selected.size }));
      onClose();
    } catch (err) {
      setError(err?.message || String(err));
      notifyError(t("skills.import_failed"));
    } finally {
      setImporting(false);
    }
  };

  return (
    <BaseModal isOpen={isOpen} onClose={onClose} titleKey="skills.import_title" maxWidth="max-w-2xl">
      <div className="flex flex-col gap-3">
        <p className="text-sm opacity-70">{t("skills.import_hint")}</p>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="input input-bordered input-sm w-full"
          placeholder={t("skills.search_placeholder")}
          aria-label={t("skills.search_label")}
        />
        {loading && <p className="text-sm opacity-70">{t("skills.loading")}</p>}
        {error && <p className="text-sm text-error">{error}</p>}
        {!loading && !error && visible.length === 0 && (
          <p className="text-sm opacity-70">{t("skills.empty")}</p>
        )}
        <div className="max-h-[45dvh] overflow-y-auto rounded-box border border-base-300">
          {!loading && !query.trim() && !activeCategory ? (
            <div className="flex flex-col">
              {grouped.map(({ category, items }) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setActiveCategory(category)}
                  className="flex items-center gap-2 border-b border-base-300 p-3 text-left last:border-b-0 hover:bg-base-200"
                >
                  <Folder size={16} className="shrink-0 text-accent" aria-hidden="true" />
                  <span className="min-w-0 flex-1 text-sm font-medium">{category}</span>
                  <span className="text-xs text-base-content/60">{items.length}</span>
                </button>
              ))}
            </div>
          ) : (
            <>
              {activeCategory && !query.trim() && (
                <button
                  type="button"
                  onClick={() => setActiveCategory(null)}
                  className="flex w-full items-center gap-2 border-b border-base-300 p-2 text-left text-sm font-medium hover:bg-base-200"
                >
                  <ArrowLeft size={15} aria-hidden="true" />
                  {activeCategory}
                </button>
              )}
              {(activeCategory && !query.trim()
                ? grouped.filter((group) => group.category === activeCategory)
                : grouped
              ).map(({ category, items }) => (
                <div key={category}>
                  {(!activeCategory || query.trim()) && (
                    <div className="sticky top-0 z-10 border-b border-base-300 bg-base-200 px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-base-content/70">
                      {category}
                    </div>
                  )}
                  {items.map((skill) => (
                    <label key={skill.id} className="flex cursor-pointer items-start gap-2 border-b border-base-300 p-2 last:border-b-0 hover:bg-base-200">
                      <input
                        type="checkbox"
                        className="checkbox checkbox-sm mt-0.5"
                        checked={selected.has(skill.id)}
                        onChange={() => toggle(skill.id)}
                      />
                      <span className="min-w-0">
                        <span className="block text-sm font-medium">{skill.name}</span>
                        <span className="block text-xs opacity-70">{skill.description}</span>
                      </span>
                    </label>
                  ))}
                </div>
              ))}
            </>
          )}
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            {t("common.cancel")}
          </button>
          <button
            type="button"
            className="btn btn-accent btn-sm"
            disabled={!selected.size || importing}
            onClick={importSelected}
          >
            {importing
              ? t("skills.importing")
              : t("skills.import_selected", { count: selected.size })}
          </button>
        </div>
      </div>
    </BaseModal>
  );
}
