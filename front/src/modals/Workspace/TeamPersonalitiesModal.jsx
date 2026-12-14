import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import BaseModal from "../BaseModal";
import { useToast } from "../../hooks/useToast";
import { addPersonalityTeam } from "../../team/actions";
import {
  PERSONALITY_NEEDS,
  personalitiesFor,
} from "../../team/personalities";

/**
 * The named teammates: a first name, a personality and a craft, grouped by the need
 * they serve. A bundle answers "which roles"; this answers "who do I want to talk
 * to". A name the team already has is shown but not offered again.
 */
export default function TeamPersonalitiesModal({
  isOpen,
  onClose,
  workspaceId,
  taken = [],
}) {
  const { t, i18n } = useTranslation();
  const { notifySuccess, notifyError } = useToast();
  const [selected, setSelected] = useState([]);
  const [busy, setBusy] = useState(false);

  const language = String(i18n.language ?? "").toLowerCase().startsWith("de")
    ? "de"
    : "en";
  const persons = useMemo(() => personalitiesFor(language), [language]);
  const takenKeys = useMemo(
    () =>
      new Set(
        taken.map((value) => String(value || "").trim().toLowerCase()),
      ),
    [taken],
  );

  useEffect(() => {
    if (isOpen) setSelected([]);
  }, [isOpen]);

  const grouped = useMemo(
    () =>
      PERSONALITY_NEEDS.map((need) => ({
        need,
        people: persons.filter((person) => person.need === need),
      })).filter((group) => group.people.length > 0),
    [persons],
  );

  const isTaken = (person) =>
    takenKeys.has(person.slug) || takenKeys.has(person.name.toLowerCase());

  const toggle = (slug) =>
    setSelected((previous) =>
      previous.includes(slug)
        ? previous.filter((value) => value !== slug)
        : [...previous, slug],
    );

  const add = async () => {
    const chosen = persons.filter(
      (person) => !isTaken(person) && selected.includes(person.slug),
    );
    if (!chosen.length || !workspaceId) return;
    setBusy(true);
    try {
      const result = await addPersonalityTeam(workspaceId, chosen);
      const added = result?.added ?? 0;
      if (!added) {
        notifySuccess(t("team.members_none"));
      } else if (result?.skipped) {
        notifySuccess(
          t("team.members_partial", { added, skipped: result.skipped }),
        );
      } else {
        notifySuccess(t("team.personalities_added", { count: added }));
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
      titleKey="team.personalities_title"
      maxWidth="max-w-2xl"
    >
      <p className="text-xs leading-relaxed text-base-content/70">
        {t("team.personalities_intro")}
      </p>

      <div className="mt-3 flex max-h-[55vh] flex-col gap-3 overflow-y-auto">
        {grouped.map(({ need, people }) => (
          <section key={need} data-guide={`team-personality-${need}`}>
            <h3 className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-base-content/45">
              {t(`team.need_${need}`)}
            </h3>
            <div className="flex flex-col gap-1">
              {people.map((person) => {
                const used = isTaken(person);
                return (
                  <label
                    key={person.slug}
                    className={`flex gap-2 rounded-lg border border-base-300 p-2 ${
                      used ? "opacity-55" : ""
                    }`}
                    data-guide={`team-personality-${person.slug}`}
                  >
                    <input
                      type="checkbox"
                      className="checkbox checkbox-xs mt-1"
                      checked={used || selected.includes(person.slug)}
                      disabled={used}
                      onChange={() => toggle(person.slug)}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-base-content">
                        {person.name}
                        {used && (
                          <span className="ml-2 rounded bg-base-200 px-1 py-0.5 text-[9px] font-normal uppercase tracking-wide text-base-content/60">
                            {t("team.personalities_in_team")}
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 block text-[11px] leading-relaxed text-base-content/65">
                        {person.role}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <div className="mt-4 flex justify-end gap-2">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
          {t("common.cancel")}
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={busy || selected.length === 0}
          onClick={() => void add()}
          data-guide="team-personalities-add"
        >
          {t("team.personalities_add", { count: selected.length })}
        </button>
      </div>
    </BaseModal>
  );
}
