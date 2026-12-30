import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router";
import { Popover, PopoverButton, PopoverPanel } from "@headlessui/react";
import {
  Add,
  Catalog,
  Document,
  OverflowMenuVertical,
  Search,
  TrashCan,
} from "@carbon/icons-react";
import { ChevronDown, TriangleAlert } from "lucide-react";

import Tooltip from "../Others/Tooltip";
import { SECTION_RHYTHM } from "./sectionSpacing";

import { useModal } from "../../modals/ModalContext";
import { useToast } from "../../hooks/useToast";
import { useExperience } from "../../hooks/useExperience";
import {
  useSaiaRagAccessWithReload,
  SAIA_RAG_AVAILABLE,
  SAIA_RAG_CHECKING,
  SAIA_RAG_UNAVAILABLE,
} from "../../hooks/useSaiaRagAccess";
import {
  selectCollapsedTopics,
  toggleTopic,
} from "../../Redux/reducers/interfaceSettingsSlice";
import {
  arcanasProvider,
  arcanaDisplayName,
  arcanaPagePath,
  findArcanaCollection,
  retryArcanas,
  useArcanas,
} from "../../workspace/arcanas";
import type { RagCollection } from "../../workspace/providers/saiaRag";

/**
 * The Arcanas section of the left sidebar: the caller's saia-rag collections.
 *
 * A collection opens on its own page (`/arcana/<storage>`) rather than being
 * expanded in the sidebar, because a 240 px rail cannot hold a file table, a
 * tag filter, a search box and a chat. Which sections exist is decided by
 * `showAdvancedSidebarSections`: the Arcanas module plus advanced mode. The
 * service's health probe is not part of that decision — a deployment whose
 * saia-rag is down (or not reachable from this browser yet) still shows the
 * section, with a muted "not connected" line and a Reload control, so the
 * feature stays discoverable without a browser reload once the service is up.
 * Reading the list only starts once the probe says `available`, so an absent
 * service costs no failed request.
 */
export default function ArcanaList() {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { openModal } = useModal();
  const { canManage } = useExperience();
  const canManageArcanas = canManage("arcanas");
  const { notifySuccess, notifyError } = useToast();
  const { access, reload } = useSaiaRagAccessWithReload();
  const available = access === SAIA_RAG_AVAILABLE;
  const collapsedTopicIds = useSelector(selectCollapsedTopics) ?? [];
  const collapsed = collapsedTopicIds.includes("__arcanas__");
  const { collections, statuses, loading, loaded, error } =
    useArcanas(available);

  const openManager = (
    collection: RagCollection,
    options: { initialTab?: "files" | "search" | "share"; focus?: "upload" } = {},
  ) =>
    navigate(
      arcanaPagePath(collection, {
        tab: options.initialTab,
        upload: options.focus === "upload",
      }),
    );

  // The page segment is `owner__name`; a tab opened from an older link still
  // carries `owner%2Fname`, so both spellings resolve here.
  const activeCollection = location.pathname.startsWith("/arcana/")
    ? findArcanaCollection(
        collections,
        location.pathname.slice("/arcana/".length),
      )
    : undefined;

  const remove = (collection: RagCollection) => {
    openModal("confirmAction", {
      messageKey: "arcanas.delete_confirm",
      messageValues: { name: collection.name },
      confirmKey: "arcanas.delete_confirm_yes",
      showDontShowAgain: false,
      danger: true,
      onConfirm: async () => {
        try {
          await arcanasProvider().deleteCollection(arcanaDisplayName(collection));
          notifySuccess(
            t("arcanas.deleted", { name: collection.name }),
          );
          retryArcanas();
        } catch (reason) {
          notifyError(reason instanceof Error ? reason.message : String(reason));
        }
      },
    });
  };

  return (
    <div className={`px-3 ${SECTION_RHYTHM}`} data-guide="arcanas">
      <div className="-mx-2 mb-1 flex min-h-8 items-center gap-1 rounded-lg bg-base-200/70 px-3 py-1">
        <button
          type="button"
          onClick={() => dispatch(toggleTopic("__arcanas__"))}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-1 rounded-md text-left text-[11px] font-semibold uppercase tracking-wide text-base-content/70 transition hover:text-base-content"
          aria-expanded={!collapsed}
        >
          <ChevronDown
            size={12}
            className={`shrink-0 transition-transform ${collapsed ? "-rotate-90" : ""}`}
          />
          <Catalog size={12} className="shrink-0" />
          <Tooltip text={t("arcanas.tooltip")} className="min-w-0 flex-1">
            <span className="block truncate">{t("arcanas.section_title")}</span>
          </Tooltip>
        </button>
        {available && (
          <span className="text-[11px] font-normal tabular-nums text-base-content/70">
            {collections.length}
          </span>
        )}
        {available && !canManageArcanas && (
          <span
            className="rounded-full bg-base-200 px-1.5 py-0.5 text-[10px] font-semibold text-base-content/55"
            title={t("user_settings.experience.read_only_until_advanced")}
          >
            {t("arcanas.role_reader")}
          </span>
        )}
        {canManageArcanas && (
          <button
            type="button"
            onClick={() => openModal("arcanaCreate")}
            disabled={!available}
            data-guide="arcanas-add"
            className="flex h-6 w-6 items-center justify-center rounded-md text-base-content/70 transition hover:bg-base-200 hover:text-accent disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-base-content/70"
            title={available ? t("arcanas.add") : t("arcanas.unavailable")}
            aria-label={t("arcanas.add")}
          >
            <Add size={15} />
          </button>
        )}
      </div>

      {collapsed ? null : !available ? (
        <div
          data-guide="arcanas-unavailable"
          className="flex items-start gap-1.5 px-2 py-1 text-xs text-base-content/70"
        >
          <span className="min-w-0 flex-1">
            {t(
              access === SAIA_RAG_CHECKING
                ? "arcanas.loading"
                : "arcanas.unavailable",
            )}
          </span>
          {access === SAIA_RAG_UNAVAILABLE && (
            <button
              type="button"
              onClick={reload}
              data-guide="arcanas-reload"
              className="shrink-0 rounded px-1 font-semibold underline transition hover:text-base-content"
            >
              {t("arcanas.reload")}
            </button>
          )}
        </div>
      ) : error ? (
        <div className="flex items-start gap-1.5 rounded-lg bg-error/10 px-2 py-1.5 text-[11px] text-error">
          <TriangleAlert size={13} className="mt-0.5 shrink-0" />
          <span className="min-w-0 flex-1 break-words">{error}</span>
          <button
            type="button"
            onClick={() => retryArcanas()}
            className="shrink-0 rounded px-1 font-semibold underline"
          >
            {t("arcanas.retry")}
          </button>
        </div>
      ) : !loaded && loading ? (
        <p className="px-2 py-1 text-xs text-base-content/70">
          {t("arcanas.loading")}
        </p>
      ) : collections.length === 0 ? (
        canManageArcanas ? (
          <button
            type="button"
            onClick={() => openModal("arcanaCreate")}
            className="flex w-full items-center gap-1.5 rounded-xl border border-dashed border-base-300 px-3 py-2 text-left text-xs text-base-content/60 transition hover:border-accent/40 hover:bg-base-200/60"
          >
            {t("arcanas.add_empty")}
          </button>
        ) : (
          <p className="px-2 py-1 text-xs text-base-content/50">
            {t("arcanas.no_collections")}
          </p>
        )
      ) : (
        <div className="space-y-0.5">
          {collections.map((collection) => {
            const role = t(`arcanas.role_${collection.role}`, {
              defaultValue: collection.role,
            });
            const indexStatus = statuses[collection.collection];
            const indexLabel = t(`arcanas.index_${indexStatus ?? "unknown"}`);
            const indexDot =
              indexStatus === "current"
                ? "bg-success"
                : indexStatus === "pending"
                  ? "bg-error"
                  : indexStatus === "partial"
                    ? "bg-warning"
                    : "bg-base-content/20";
            const active = activeCollection?.collection === collection.collection;
            return (
              <div
                key={collection.collection}
                className={`group flex items-center gap-1 rounded-xl px-2 py-1 text-base-content transition hover:bg-base-200 ${
                  active ? "bg-base-200 shadow-sm" : ""
                }`}
              >
                <button
                  type="button"
                  onClick={() => openManager(collection)}
                  data-guide="arcana-row"
                  className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  title={collection.collection}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center">
                    <span
                      role="img"
                      data-index-status={indexStatus ?? "unknown"}
                      className={`h-2.5 w-2.5 rounded-full ${indexDot}`}
                      title={indexLabel}
                      aria-label={indexLabel}
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-medium">
                      {collection.name}
                    </span>
                    <span className="block truncate text-[10px] text-base-content/70">
                      {collection.shared
                        ? t("arcanas.shared_by", {
                            owner: collection.owner,
                            role,
                          })
                        : role}
                    </span>
                  </span>
                </button>
                <Popover className="relative shrink-0">
                  <PopoverButton
                    className={`flex h-6 w-6 items-center justify-center rounded-md text-base-content/70 transition hover:bg-base-300 hover:text-base-content focus-visible:opacity-100 group-hover:opacity-100 touch:opacity-100 ${
                      window.innerWidth < 1024 ? "opacity-100" : "opacity-0"
                    }`}
                    title={t("arcanas.options")}
                    aria-label={t("arcanas.options")}
                  >
                    <OverflowMenuVertical size={16} />
                  </PopoverButton>
                  <PopoverPanel
                    anchor={{ to: "bottom end", gap: 4, padding: 8 }}
                    className="z-50 w-48 rounded-xl border border-base-300 bg-base-100 p-1 shadow-lg"
                  >
                    {({ close }) => (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            close();
                            openManager(collection);
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-base-content/80 transition hover:bg-base-200"
                        >
                          <Document size={14} />
                          {t("arcanas.open_files")}
                        </button>
                        {canManageArcanas && (
                          <button
                            type="button"
                            onClick={() => {
                              close();
                              openManager(collection, {
                                initialTab: "files",
                                focus: "upload",
                              });
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-base-content/80 transition hover:bg-base-200"
                          >
                            <Add size={14} />
                            {t("arcanas.add_files")}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            close();
                            openManager(collection, { initialTab: "search" });
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-base-content/80 transition hover:bg-base-200"
                        >
                          <Search size={14} />
                          {t("arcanas.search")}
                        </button>
                        {canManageArcanas && collection.can_manage && (
                          <button
                            type="button"
                            onClick={() => {
                              close();
                              remove(collection);
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-error transition hover:bg-error/10"
                          >
                            <TrashCan size={14} />
                            {t("arcanas.delete")}
                          </button>
                        )}
                      </>
                    )}
                  </PopoverPanel>
                </Popover>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
