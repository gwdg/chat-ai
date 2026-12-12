import { useTranslation } from "react-i18next";

const clampPercent = (value) => Math.max(0, Math.min(100, Number(value) * 10));

/**
 * A topic's competency range: min-max of its skills on a 0-10 track, with the
 * average as a marker. A wide band means the topic contains both strong and
 * weak skills, which an average alone would hide.
 */
export default function TopicProgressBar({ progress, className = "" }) {
  const { t } = useTranslation();
  const total = Number(progress?.total || 0);
  const practiced = Number(progress?.practiced || 0);
  const min = Number(progress?.min || 0);
  const max = Number(progress?.max || 0);
  const average = Number(progress?.average || 0);
  const started = practiced > 0;
  const minPercent = clampPercent(min);
  const maxPercent = clampPercent(max);
  const label = started
    ? t("course.progress.range", {
        min: min.toFixed(1),
        max: max.toFixed(1),
      })
    : t("course.progress.not_started");

  return (
    <span
      role="img"
      aria-label={t("course.progress.range_label", {
        range: label,
        practiced,
        total,
      })}
      title={t("course.progress.range_hint", {
        range: label,
        practiced,
        total,
      })}
      className={`inline-flex items-center gap-2 ${className}`}
      data-guide="course-topic-range"
    >
      <span className="relative h-1.5 w-20 shrink-0 overflow-hidden rounded-full bg-base-300">
        {started && (
          <>
            <span
              className="absolute inset-y-0 bg-primary/35"
              style={{
                left: `${minPercent}%`,
                width: `${Math.max(0, maxPercent - minPercent)}%`,
              }}
            />
            <span
              className="absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-base-100 bg-primary"
              style={{ left: `${clampPercent(average)}%` }}
            />
          </>
        )}
      </span>
      <span
        className={`text-[10px] tabular-nums ${
          started ? "text-base-content/60" : "text-base-content/40"
        }`}
      >
        {started ? `${min.toFixed(1)}–${max.toFixed(1)}` : "—"}
      </span>
    </span>
  );
}
