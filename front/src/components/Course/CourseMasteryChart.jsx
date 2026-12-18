import { useTranslation } from "react-i18next";

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

/**
 * A dependency-free 0-10 mastery line chart for the knowledge-trace views.
 *
 * The same chart is used for the course aggregate and for one learner, and in
 * a compact form inside a skill card. It intentionally has no tooltip library:
 * each point carries its own `<title>` so the chart stays readable in a plain
 * browser and in a test.
 */
export default function CourseMasteryChart({
  points = [],
  title = "",
  compact = false,
  className = "",
}) {
  const { t } = useTranslation();
  const width = compact ? 300 : 760;
  const height = compact ? 120 : 240;
  const margins = compact
    ? { left: 8, right: 8, top: 8, bottom: 8 }
    : { left: 42, right: 18, top: 18, bottom: 32 };
  const plotWidth = Math.max(1, width - margins.left - margins.right);
  const plotHeight = Math.max(1, height - margins.top - margins.bottom);

  const data = (Array.isArray(points) ? points : [])
    .map((point) => ({
      attempt: Number(point?.attempt || 0),
      level: clamp(Number(point?.level || 0), 0, 10),
      learners: Number(point?.learners || 0),
    }))
    .filter((point) => point.attempt > 0)
    .sort((a, b) => a.attempt - b.attempt);

  if (!data.length) {
    return (
      <p className={`text-[11px] text-base-content/60 ${className}`}>
        {t("course.knowledge.no_curve")}
      </p>
    );
  }

  const maxAttempt = Math.max(...data.map((point) => point.attempt), 1);
  const x = (attempt) =>
    maxAttempt <= 1
      ? margins.left + plotWidth / 2
      : margins.left + ((attempt - 1) / (maxAttempt - 1)) * plotWidth;
  const y = (level) =>
    margins.top + (1 - level / 10) * plotHeight;

  const polyline = data
    .map((point) => `${x(point.attempt).toFixed(1)},${y(point.level).toFixed(1)}`)
    .join(" ");
  const ticks = compact
    ? []
    : [0, 2.5, 5, 7.5, 10];
  const attemptTicks = compact
    ? []
    : [...new Set([1, Math.max(1, Math.round(maxAttempt / 2)), maxAttempt])];

  return (
    <figure className={`flex min-w-0 flex-col gap-1 ${className}`}>
      {title && (
        <figcaption className="text-[11px] text-base-content/60">
          {title}
        </figcaption>
      )}
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label={t("course.knowledge.chart_label")}
      >
        {ticks.map((level) => (
          <line
            key={`grid-${level}`}
            x1={margins.left}
            x2={width - margins.right}
            y1={y(level)}
            y2={y(level)}
            className="stroke-base-300"
            strokeWidth="1"
            strokeDasharray={level === 0 || level === 10 ? "" : "3 4"}
          />
        ))}
        {ticks.map((level) => (
          <text
            key={`tick-${level}`}
            x={margins.left - 6}
            y={y(level) + 3}
            textAnchor="end"
            className="fill-base-content/60 text-[10px]"
          >
            {level.toFixed(1)}
          </text>
        ))}
        {attemptTicks.map((attempt) => (
          <text
            key={`attempt-${attempt}`}
            x={x(attempt)}
            y={height - 8}
            textAnchor="middle"
            className="fill-base-content/60 text-[10px]"
          >
            {attempt}
          </text>
        ))}
        <polyline
          points={polyline}
          fill="none"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
          className="stroke-primary"
        />
        {data.map((point) => (
          <circle
            key={`point-${point.attempt}`}
            cx={x(point.attempt)}
            cy={y(point.level)}
            r={compact ? 2 : 2.5}
            className="fill-primary"
          >
            <title>
              {t("course.knowledge.chart_point", {
                attempt: point.attempt,
                level: point.level.toFixed(1),
                learners: point.learners,
              })}
            </title>
          </circle>
        ))}
      </svg>
    </figure>
  );
}
