import { useTranslation } from "react-i18next";

import { PROMPT_INSERT_EVENT } from "../../../utils/promptSend";

/**
 * Follow-up prompts proposed by the team after a round. Clicking one fills the
 * user's prompt instead of sending it, so the user can edit it first.
 */
export default function TeamFollowUps({ suggestions = [], title = null }) {
  const { t } = useTranslation();
  const items = (Array.isArray(suggestions) ? suggestions : [])
    .map((value) => String(value ?? "").trim())
    .filter(Boolean);
  if (!items.length) return null;
  return (
    <div className="clear-both flex flex-col gap-1" data-guide="team-follow-ups">
      <span
        className={
          title
            ? "text-[10px] font-semibold tracking-wide text-base-content/60"
            : "text-[10px] font-semibold uppercase tracking-wider text-base-content/50"
        }
      >
        {title || t("team.follow_up_title")}
      </span>
      <div className="flex flex-wrap gap-1.5">
        {items.map((text, index) => (
          <button
            key={`${index}-${text}`}
            type="button"
            data-guide={`team-follow-up-${index}`}
            title={t("team.follow_up_hint")}
            onClick={() =>
              window.dispatchEvent(
                new CustomEvent(PROMPT_INSERT_EVENT, { detail: { text } }),
              )
            }
            className="btn btn-xs btn-outline h-auto justify-start whitespace-normal py-1 text-left text-[11px] font-normal normal-case"
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}
