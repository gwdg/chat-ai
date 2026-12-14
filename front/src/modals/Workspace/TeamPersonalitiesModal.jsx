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
 * they serve. A bundle adds a preset in one click; each row here adds its one person
 * in one click, so both work the same way. A name already in the team is shown but
 * not offered again.
 */
export default function TeamPersonalitiesModal({
  isOpen,
  onClose,
  workspaceId,
  taken = [],
}) {
  const { t, i18n } = useTranslation();
  const { notifySuccess, notifyError } = useToast();
  const [added, setAdded] = useState([]);
  const [busy, setBusy] = useState(null);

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
    if (isOpen) {
      setAdded([]);
      setBusy(null);
    }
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
    added.includes(person.slug) ||
    takenKeys.has(person.slug) ||
    takenKeys.has(person.name.toLowerCase());

  const addOne = async (person) => {
    if (!workspaceId || busy || isTaken(person)) return;
    setBusy(person.slug);
    try {
      const result = await addPersonalityTeam(workspaceId, [person]);
      if (!result?.added) {
        notifySuccess(t("team.members_none"));
        return;
      }
      setAdded((previous) => [...previous, person.slug]);
      notifySuccess(t("team.personality_added", { name: person.name }));
    } catch (reason) {
      notifyError(reason?.message || t("team.save_failed"));
    } finally {
      setBusy(null);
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
                  <button
                    key={person.slug}
                    type="button"
                    disabled={used || busy === person.slug}
                    onClick={() => void addOne(person)}
                    data-guide={`team-personality-${person.slug}`}
                    className={`flex w-full gap-2 rounded-lg border border-base-300 p-2 text-left transition ${
                      used
                        ? "opacity-55"
                        : "hover:border-accent hover:bg-base-200/60"
                    }`}
                  >
                    <span
                      className={`mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                        used
                          ? "border-success bg-success text-success-content"
                          : "border-base-content/30 text-transparent"
                      }`}
                      aria-hidden="true"
                    >
                      ✓
                    </span>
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
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <div className="mt-4 flex justify-end">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
          {t("common.close")}
        </button>
      </div>
    </BaseModal>
  );
}
