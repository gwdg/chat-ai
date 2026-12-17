import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { Debug } from "@carbon/icons-react";

import VersionDisplay from "./VersionDisplay";
import LanguageSelector from "./LanguageSelector";
import InstallAppButton from "./InstallAppButton";
import ThemeToggle from "../Header/ThemeToggle";
import { useBrand } from "../../config/BrandProvider";
import { localizeBrandValue, withBase } from "../../config/brands";
import { isFeedbackReportEnabled } from "../../apis/feedback";
import { useModal } from "../../modals/ModalContext";
import { usePanelLayout } from "../../hooks/usePanelLayout";

/**
 * A footer URL that is a route of this app rather than an external address. A
 * brand `help` file resolves to a same-origin asset (`/assets/…pdf`), which
 * starts with `/` as well; that is a download, not a route, so a path with a
 * file extension stays a normal link.
 */
const isInternalUrl = (url: string) =>
  url.startsWith("/") &&
  !url.startsWith("//") &&
  !/\.[a-z0-9]{2,5}(?:[?#]|$)/i.test(url);

// Links every brand gets unless its profile replaces the `footer.links` map.
const DEFAULT_FOOTER_LINKS: Record<string, Record<string, unknown>> = {
  imprint: {},
  privacy: {},
  terms: {},
  docs: {},
};

type FooterLink = {
  id: string;
  label: string;
  url: string;
};

/**
 * A footer entry may carry a literal label or an object keyed by language, so a
 * brand can name its own legal pages without adding keys to the global i18n
 * files. Anything it does not name falls back to `footer.<id>`.
 */
function footerLabel(
  entry: any,
  id: string,
  t: (key: string) => string,
  language: string,
) {
  if (!entry?.label) return t(`footer.${id}`);
  if (typeof entry.label === "string") return entry.label;
  const languageCode = (language || "en").split("-")[0];
  return (
    entry.label[languageCode] ??
    entry.label.en ??
    Object.values(entry.label)[0] ??
    t(`footer.${id}`)
  );
}

/**
 * One footer entry. An app route (`/about`, `/sitemap`, `/accessibility`) is a
 * router `Link` and opens in place; anything else is an external address and
 * opens in a new tab, as the legal pages always did.
 */
function FooterLinkItem({ url, label }: { url: string; label: string }) {
  if (isInternalUrl(url)) {
    return (
      <Link to={url}>
        <p className="whitespace-nowrap text-center text-info hover:underline">{label}</p>
      </Link>
    );
  }
  return (
    <a href={url} target="_blank" rel="noopener noreferrer">
      <p className="whitespace-nowrap text-center text-info hover:underline">{label}</p>
    </a>
  );
}

export default function CollapsibleFooter({ className }: { className?: string }) {
  const { t, i18n } = useTranslation();
  const { brand } = useBrand();
  const { openModal } = useModal();
  const { isCompact } = usePanelLayout();

  const configured = brand?.footer?.links ?? DEFAULT_FOOTER_LINKS;
  const helpUrl = brand?.footer?.help
    ? withBase(localizeBrandValue(brand.footer.help, i18n.language))
    : null;
  const links: FooterLink[] = Object.entries(configured)
    .map(([id, entry]: [string, any]) => ({
      id,
      label: footerLabel(entry, id, t, i18n.language),
      url: localizeBrandValue(entry?.url ?? brand?.links?.[id], i18n.language),
      visible: entry?.visible !== false,
    }))
    .filter((link) => link.visible && Boolean(link.url));
  // The ISO 27001 certificate is GWDG's; a sub-brand switches it off.
  const showIso = brand?.footer?.isoCertified !== false;

  return (
    <footer
      className={`rounded-lg bg-base-100 px-1 pb-1 text-[10px] ${
        isCompact ? "" : "md:rounded-xl md:px-0 md:pb-0 md:text-sm"
      } ${className}`}
    >
      <div
        className={
          isCompact
            ? "flex items-center gap-1.5"
            : "flex flex-col gap-0.5 md:flex-row md:flex-wrap md:items-center md:justify-between md:gap-0"
        }
      >
        {/* A label never breaks across lines; the row grows or wraps between links,
            because the old fixed 3vh height clipped a wrapped label. */}
        {/* Desktop keeps the 12 px inset the old footer got from its leading
            spacer; a phone row keeps its small 4 px margin. */}
        <div
          className={
            isCompact
              ? "flex min-w-0 flex-1 flex-wrap items-center justify-center gap-x-2 gap-y-0 px-1"
              : "flex min-w-0 flex-wrap items-center justify-center gap-x-2 gap-y-0 px-1 py-0.5 md:min-h-[3vh] md:gap-3 md:px-3 md:py-0"
          }
        >
          {/* Version Display - Desktop and Tablet */}
          <div
            className={
              isCompact
                ? "hidden"
                : "hidden w-full flex-col items-center justify-center gap-4 text-base-content md:flex md:w-auto md:flex-row md:p-0"
            }
          >
            <VersionDisplay />
          </div>
          {helpUrl && (
            <FooterLinkItem url={helpUrl} label={t("footer.help")} />
          )}
          {links.map((link) => (
            <FooterLinkItem key={link.id} url={link.url} label={link.label} />
          ))}
        </div>

        {/* Right section: its own row on a phone, a compact strip on desktop.
            The controls stay on one line and are small enough that four of them
            do not cost a second row on a narrow screen. */}
        <div
          className={
            isCompact
              ? "interface-toggles flex shrink-0 flex-nowrap items-center justify-center gap-0.5 border-l border-base-300/60 px-1"
              : "interface-toggles flex flex-nowrap items-center justify-center gap-0.5 border-t border-base-300/60 px-1 py-0.5 md:h-[3vh] md:justify-end md:gap-2 md:border-0 md:py-0 md:pr-3"
          }
        >
          {showIso ? (
            <p className="hidden whitespace-nowrap text-center text-base-content md:block">
              {t("footer.iso_certified")}
            </p>
          ) : null}
          <InstallAppButton />
          <ThemeToggle />
          {isFeedbackReportEnabled() && (
            <button
              type="button"
              className={`btn btn-ghost btn-square touch-manipulation ${isCompact ? "btn-xs" : "btn-sm"}`}
              data-guide="bug-report"
              title={t("bug_report.title")}
              aria-label={t("bug_report.title")}
              onClick={() => openModal("bugReport")}
              style={{ WebkitTapHighlightColor: "transparent" }}
            >
              <Debug
                className={`flex-shrink-0 text-accent ${isCompact ? "h-4 w-4" : "h-5 w-5"}`}
              />
            </button>
          )}
          <LanguageSelector />
        </div>
      </div>
    </footer>
  );
}
