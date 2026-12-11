import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Award, RefreshCw } from "lucide-react";

import { getCourseProfile } from "../../apis/saiaGaia";
import { useCourseProgressConsent } from "../../hooks/useCourseProgressConsent";

/**
 * The course page's competence sidebar: one 0-10 level per skill.
 *
 * It is a thin read of saia-gaia. With the purpose not granted nothing is
 * fetched and the panel says why; when the service is absent the course page
 * still works and the panel reports the failure.
 */
export default function CourseProgressSidebar({ course }) {
  const { t } = useTranslation();
  const consent = useCourseProgressConsent();
  const [state, setState] = useState({ status: "loading", profile: null, error: null });
  const [reloadKey, setReloadKey] = useState(0);

  const skills = useMemo(
    () =>
      (course.skillsDoc?.skills || []).map((skill) => ({
        key: skill.key,
        name: skill.name,
        topicKey: skill.topicKey,
      })),
    [course.skillsDoc],
  );
  const skillByKey = useMemo(
    () => new Map(skills.map((skill) => [skill.key, skill])),
    [skills],
  );
  const topicNames = useMemo(() => {
    const map = new Map();
    for (const group of course.groups || []) {
      map.set(group.topic.key, group.topic.name);
    }
    return map;
  }, [course.groups]);

  useEffect(() => {
    let cancelled = false;
    if (!consent) {
      setState({ status: "consent", profile: null, error: null });
      return undefined;
    }
    setState({ status: "loading", profile: null, error: null });
    getCourseProfile(course.id, skills.map((skill) => skill.key))
      .then((profile) => {
        if (!cancelled) setState({ status: "ready", profile, error: null });
      })
      .catch((error) => {
        if (!cancelled) {
          setState({
            status: "error",
            profile: null,
            error: error instanceof Error ? error.message : String(error),
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [course.id, consent, skills, reloadKey]);

  const groups = useMemo(() => {
    const rows = state.profile?.skills || [];
    const byTopic = new Map();
    for (const row of rows) {
      const skill = skillByKey.get(row.skill);
      const topicKey = skill?.topicKey || "";
      if (!byTopic.has(topicKey)) byTopic.set(topicKey, []);
      byTopic.get(topicKey).push({ ...row, name: skill?.name || row.skill });
    }
    return [...byTopic.entries()].map(([topicKey, items]) => ({
      topicKey,
      name: topicNames.get(topicKey) || topicKey,
      items: items.sort((a, b) => a.name.localeCompare(b.name)),
    }));
  }, [state.profile, skillByKey, topicNames]);

  return (
    <aside
      data-guide="course-progress"
      className="hidden h-full min-h-0 w-72 shrink-0 flex-col border-l border-base-300 bg-base-100 xl:flex"
    >
      <header className="flex items-center justify-between gap-2 border-b border-base-300 px-3 py-2.5">
        <div className="flex items-center gap-2">
          <Award size={16} className="text-accent" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-base-content">
            {t("course.progress.title")}
          </h2>
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-xs btn-square"
          onClick={() => setReloadKey((value) => value + 1)}
          aria-label={t("course.progress.retry")}
          title={t("course.progress.retry")}
          disabled={!consent || state.status === "loading"}
        >
          <RefreshCw size={13} aria-hidden="true" />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {state.status === "consent" && (
          <p className="text-xs leading-relaxed text-base-content/70">
            {t("course.progress.consent_required")}
          </p>
        )}
        {state.status === "loading" && (
          <div className="flex items-center gap-2 py-4 text-xs text-base-content/70">
            <span className="loading loading-spinner loading-xs" />
            {t("course.progress.loading")}
          </div>
        )}
        {state.status === "error" && (
          <p className="text-xs leading-relaxed text-error">
            {t("course.progress.load_error")}
          </p>
        )}
        {state.status === "ready" && (
          <div className="flex flex-col gap-3">
            <div className="rounded-xl border border-base-300 bg-base-200/60 px-3 py-2">
              <p className="text-[11px] text-base-content/60">
                {t("course.progress.overall")}
              </p>
              <p className="text-lg font-semibold text-base-content">
                {Number(state.profile?.overall || 0).toFixed(1)}
                <span className="text-xs font-normal text-base-content/60">/10</span>
              </p>
            </div>
            {groups.map((group) => (
              <section key={group.topicKey} className="flex flex-col gap-1">
                <h3 className="text-[11px] font-semibold uppercase tracking-wide text-base-content/50">
                  {group.name}
                </h3>
                <ul className="flex flex-col">
                  {group.items.map((row) => (
                    <li
                      key={row.skill}
                      className="flex items-center justify-between gap-2 border-b border-base-300/60 py-1 last:border-b-0"
                      title={row.skill}
                    >
                      <span className="min-w-0 flex-1 truncate text-[11px] text-base-content/80">
                        {row.name}
                      </span>
                      <span
                        className={`badge badge-xs ${
                          row.level >= 8
                            ? "badge-success badge-outline"
                            : row.level >= 3
                              ? "badge-ghost"
                              : "badge-warning badge-outline"
                        }`}
                      >
                        {Number(row.level).toFixed(1)}/10
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
