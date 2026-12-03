import { useTranslation } from "react-i18next";

import UsageProgressBar from "./UsageProgressBar";

// One budget entry (`limits.user`, `limits.org`, or a scope inside a split
// deployment) can report a monthly window, a total one, or both. The sidebar
// already treats a percentage as the only figure a non-admin sees and the
// currency pair as the organization-admin form; the Usage tab has to read them the same way,
// or the total appears in the sidebar and nowhere else.
const hasValue = (value) => value !== null && value !== undefined;

const toFiniteNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

export function totalBudget(entry) {
  if (!entry) return null;

  if (hasValue(entry.total_usage_percent)) {
    const percent = Number(entry.total_usage_percent) * 100;
    if (!Number.isFinite(percent) || percent < 0) return null;
    return { percent };
  }

  if (hasValue(entry.total_usage) || hasValue(entry.total_limit)) {
    const usage = toFiniteNumber(entry.total_usage) ?? 0;
    const limit = toFiniteNumber(entry.total_limit);
    const hasLimit = hasValue(entry.total_limit) && limit !== null && limit > 0;
    return {
      usage,
      limit: hasLimit ? limit : null,
      percent: hasLimit ? (usage / limit) * 100 : null,
    };
  }

  return null;
}

export function budgetValue(budget, decimals = 2) {
  if (!budget) return "";
  if (budget.usage === undefined) return `${budget.percent.toFixed(2)}%`;
  if (budget.limit === null) return `€${budget.usage.toFixed(2)}`;
  return `€${budget.usage.toFixed(decimals)} / €${budget.limit.toFixed(decimals)}`;
}

export default function TotalUsageBar({ entry, label, variant = "profile" }) {
  const { t } = useTranslation();
  const budget = totalBudget(entry);
  if (!budget) return null;

  const text = budgetValue(budget, variant === "sidebar" ? 0 : 2);
  const name = label ?? t("user_settings.total_usage");

  return (
    <UsageProgressBar
      label={name}
      value={text}
      percent={budget.percent}
      variant={variant}
      ariaLabel={name}
    />
  );
}
