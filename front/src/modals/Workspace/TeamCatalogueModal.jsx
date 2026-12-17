import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Search } from "lucide-react";

import BaseModal from "../BaseModal";
import TeamMemberForm from "./TeamMemberForm";
import TeamSuggestPanel from "./TeamSuggestPanel";
import TeamCharacterPanel from "./TeamCharacterPanel";
import { useToast } from "../../hooks/useToast";
import { addCatalogueEntries } from "../../team/actions";
import {
  CATALOG_PRESETS,
  CATALOG_TYPES,
  catalogueFor,
  filterCatalogue,
} from "../../team/catalogue";

/**
 * The teammate catalogue: one searchable list for the role presets, the named
 * colleagues and the characters. A type filter (science, teaching, data, writing,
 * advisory, characters) narrows it, and a search matches names, roles, tags and
 * types, so the list can grow to hundreds of entries without becoming a wall.
 *
 * The presets are selections of catalogue entries, not a second catalogue: a
 * preset chip ticks the roles it contains that the team does not have yet.
 */
export default function TeamCatalogueModal({
  isOpen,
  onClose,
  workspaceId,
  conversationId,
  modelsData = [],
  localState = null,
  userData = null,
  taken = [],
  initialTab = "catalogue",
}) {
  const { t, i18n } = useTranslation();
  const { notifySuccess, notifyError } = useToast();
  const [tab, setTab] = useState(initialTab);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("all");
  const [type, setType] = useState("all");
  const [selected, setSelected] = useState([]);
  const [busy, setBusy] = useState(false);

  const language = String(i18n.language ?? "").toLowerCase().startsWith("de")
    ? "de"
    : "en";
  const entries = useMemo(() => catalogueFor(language), [language]);
  const takenKeys = useMemo(
    () =>
      new Set(
        taken.map((value) => String(value || "").trim().toLowerCase()),
      ),
    [taken],
  );

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
      setQuery("");
      setKind("all");
      setType("all");
      setSelected([]);
      setBusy(false);
    }
  }, [isOpen, initialTab]);

  const visible = useMemo(
    () => filterCatalogue(entries, { query, kind, type }),
    [entries, query, kind, type],
  );

  const isTaken = (entry) =>
    takenKeys.has(entry.id) || takenKeys.has(entry.name.toLowerCase());

  const toggle = (id) =>
    setSelected((previous) =>
      previous.includes(id)
        ? previous.filter((value) => value !== id)
        : [...previous, id],
    );

  const presetMissing = (preset) =>
    preset.entryIds.filter((id) => !takenKeys.has(id));

  const togglePreset = (preset) => {
    const missing = presetMissing(preset);
    if (!missing.length) return;
    const allSelected = missing.every((id) => selected.includes(id));
    setSelected((previous) =>
      allSelected
        ? previous.filter((id) => !missing.includes(id))
        : [...new Set([...previous, ...missing])],
    );
  };

  const add = async () => {
    const chosen = entries.filter(
      (entry) => !isTaken(entry) && selected.includes(entry.id),
    );
    if (!chosen.length || !workspaceId) return;
    setBusy(true);
    try {
      const result = await addCatalogueEntries(workspaceId, chosen, language);
      const added = result?.added ?? 0;
      if (!added) {
        notifySuccess(t("team.members_none"));
      } else if (result?.skipped) {
        notifySuccess(
          t("team.members_partial", { added, skipped: result.skipped }),
        );
      } else {
        notifySuccess(t("team.catalogue_added", { count: added }));
      }
      onClose?.();
    } catch (reason) {
      notifyError(reason?.message || t("team.save_failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      titleKey={
        initialTab === "free"
          ? "team.add_title"
          : initialTab === "suggest"
            ? "team.suggest_title"
            : initialTab === "character"
              ? "team.famous_title"
              : "team.catalogue_title"
      }
      maxWidth="max-w-2xl"
      fullScreenOnCompact
    >
      <div className="mb-3 flex flex-wrap gap-1 border-b border-base-300 pb-2">
        {["catalogue", "character", "free", "suggest"].map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            data-guide={`team-catalogue-tab-${value}`}
            onClick={() => setTab(value)}
            className={`rounded px-2 py-1 text-xs font-medium transition ${
              tab === value
                ? "bg-base-200 text-accent"
                : "text-base-content/60 hover:text-accent"
            }`}
          >
            {t(`team.catalogue_tab_${value}`)}
          </button>
        ))}
      </div>

      {tab === "free" && (
        <TeamMemberForm
          workspaceId={workspaceId}
          modelsData={modelsData}
          localState={localState}
          userData={userData}
          onSaved={onClose}
          onCancel={onClose}
        />
      )}
      {tab === "character" && (
        <TeamCharacterPanel
          workspaceId={workspaceId}
          conversationId={conversationId}
          language={language}
          onDone={onClose}
          onCancel={onClose}
        />
      )}
      {tab === "suggest" && (
        <TeamSuggestPanel
          workspaceId={workspaceId}
          conversationId={conversationId}
          onDone={onClose}
          onCancel={onClose}
        />
      )}
      {tab === "catalogue" && (
        <>
      <p className="text-xs leading-relaxed text-base-content/70">
        {t("team.catalogue_intro")}
      </p>

      <div className="relative mt-3">
        <Search
          className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-base-content/50"
          aria-hidden="true"
        />
        <input
          type="search"
          className="input input-sm w-full pl-8"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("team.catalogue_search")}
          aria-label={t("team.catalogue_search")}
          data-guide="team-catalogue-search"
        />
      </div>

      {/* Named characters carry a personality; roles are the plain drafts. */}
      <div className="mt-2 flex flex-wrap gap-1">
        {["all", "named", "role"].map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setKind(value)}
            aria-pressed={kind === value}
            data-guide={`team-catalogue-kind-${value}`}
            className={`rounded-full border px-2 py-0.5 text-[10px] font-medium transition ${
              kind === value
                ? "border-accent bg-accent/10 text-accent"
                : "border-base-300 text-base-content/60 hover:border-accent hover:text-accent"
            }`}
          >
            {t(`team.catalogue_kind_${value}`)}
          </button>
        ))}
      </div>

      <div className="mt-1 flex flex-wrap gap-1">
        {["all", ...CATALOG_TYPES].map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setType(value)}
            aria-pressed={type === value}
            data-guide={`team-catalogue-type-${value}`}
            className={`rounded-full border px-2 py-0.5 text-[10px] font-medium transition ${
              type === value
                ? "border-accent bg-accent/10 text-accent"
                : "border-base-300 text-base-content/60 hover:border-accent hover:text-accent"
            }`}
          >
            {value === "all"
              ? t("team.catalogue_all")
              : t(`team.type_${value}`)}
          </button>
        ))}
      </div>

      <div className="mt-2 flex flex-wrap gap-1 border-b border-base-300 pb-2">
        {CATALOG_PRESETS.map((preset) => {
          const missing = presetMissing(preset);
          const disabled = missing.length === 0;
          const allSelected =
            missing.length > 0 &&
            missing.every((id) => selected.includes(id));
          return (
            <button
              key={preset.id}
              type="button"
              disabled={disabled}
              onClick={() => togglePreset(preset)}
              data-guide={`team-catalogue-preset-${preset.id}`}
              className={`rounded-full border px-2 py-0.5 text-[10px] font-medium transition disabled:opacity-40 ${
                allSelected
                  ? "border-accent bg-accent/10 text-accent"
                  : "border-base-300 text-base-content/60 hover:border-accent hover:text-accent"
              }`}
            >
              {t("team.catalogue_preset", {
                name: t(`team.bundle_${preset.id}`),
                count: missing.length,
              })}
            </button>
          );
        })}
      </div>

      <div className="mt-2 flex max-h-[45vh] flex-col gap-1 overflow-y-auto">
        {visible.length === 0 && (
          <p className="px-1 py-4 text-center text-sm text-base-content/60">
            {t("team.catalogue_empty")}
          </p>
        )}
        {visible.map((entry) => {
          const used = isTaken(entry);
          return (
            <label
              key={entry.id}
              data-guide={`team-catalogue-row-${entry.id}`}
              className={`flex gap-2 rounded-lg border border-base-300 p-2 ${
                used ? "opacity-55" : "cursor-pointer hover:bg-base-200/60"
              }`}
            >
              <input
                type="checkbox"
                className="checkbox checkbox-xs mt-1"
                checked={used || selected.includes(entry.id)}
                disabled={used}
                onChange={() => toggle(entry.id)}
              />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-base-content">
                  {entry.name}
                  {used && (
                    <span className="ml-2 rounded bg-base-200 px-1 py-0.5 text-[9px] font-normal uppercase tracking-wide text-base-content/60">
                      {t("team.catalogue_in_team")}
                    </span>
                  )}
                </span>
                <span className="mt-0.5 block text-[11px] leading-relaxed text-base-content/65">
                  {entry.role}
                </span>
                <span className="mt-0.5 block text-[9px] text-base-content/40">
                  {entry.types.map((value) => t(`team.type_${value}`)).join(" · ")}
                </span>
              </span>
            </label>
          );
        })}
      </div>

      <div className="mt-3 flex justify-end gap-2">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
          {t("common.cancel")}
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={busy || selected.length === 0}
          onClick={() => void add()}
          data-guide="team-catalogue-add"
        >
          {t("team.catalogue_add", { count: selected.length })}
        </button>
      </div>
        </>
      )}
    </BaseModal>
  );
}
