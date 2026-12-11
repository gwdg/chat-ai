import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { FileText, Loader2, RefreshCw } from "lucide-react";

import {
  arcanaDisplayName,
  arcanasProvider,
} from "../../workspace/arcanas";
import { useFilePreview } from "../../context/FilePreviewContext";
import { useToast } from "../../hooks/useToast";
import {
  arcanaPageHref,
  arcanaShareRefsFromPersona,
} from "../../utils/arcanaShareLink";
import { formatBytes } from "../../utils/formatBytes";

const messageOf = (error) =>
  error instanceof Error ? error.message : String(error);

/** Every Arcana a course persona links, deduplicated by collection. */
function courseArcanaRefs(course) {
  const persona = course?.persona;
  const refs = [
    ...arcanaShareRefsFromPersona(persona?.arcana),
    ...arcanaShareRefsFromPersona(persona?.arcana_shares),
    ...arcanaShareRefsFromPersona(persona?.arcana_share),
  ];
  const seen = new Set();
  return refs.filter((ref) => {
    if (seen.has(ref.collection)) return false;
    seen.add(ref.collection);
    return true;
  });
}

/**
 * The course's material collections: one section per linked Arcana, each file
 * with its tags. The collections are read only when the tab is opened, so a
 * course page does not contact saia-rag before somebody asks for material.
 */
export default function CourseMaterial({ course }) {
  const { t } = useTranslation();
  const { openFilePreview } = useFilePreview();
  const { notifyError } = useToast();
  const refs = useMemo(() => courseArcanaRefs(course), [course]);
  const [state, setState] = useState({ status: "loading", groups: [], error: null });
  const [reloadKey, setReloadKey] = useState(0);
  const [opening, setOpening] = useState("");

  const previewFile = async (group, file) => {
    const key = `${group.ref.collection}\u0000${file.name}`;
    if (opening) return;
    setOpening(key);
    try {
      const { openArcanaDocumentPreview } = await import(
        "../../utils/arcanaDocumentPreview"
      );
      await openArcanaDocumentPreview({
        document: {
          collection: group.ref.collection,
          filename: file.name,
        },
        openFilePreview,
      });
    } catch (error) {
      notifyError(
        t("course.material.preview_error", { reason: messageOf(error) }),
      );
    } finally {
      setOpening("");
    }
  };

  useEffect(() => {
    let cancelled = false;
    if (refs.length === 0) {
      setState({ status: "empty", groups: [], error: null });
      return undefined;
    }
    setState({ status: "loading", groups: [], error: null });
    (async () => {
      try {
        const provider = arcanasProvider();
        const collections = await provider.listCollections();
        const groups = await Promise.all(
          refs.map(async (ref) => {
            const collection = collections.find(
              (row) => row.collection === ref.collection,
            );
            if (!collection) {
              return {
                ref,
                collection: null,
                files: [],
                error: t("course.material.not_available"),
              };
            }
            try {
              const files = await provider.listFiles(
                arcanaDisplayName(collection),
                { includeTags: true },
              );
              return { ref, collection, files, error: null };
            } catch (error) {
              return {
                ref,
                collection,
                files: [],
                error: messageOf(error),
              };
            }
          }),
        );
        if (!cancelled) setState({ status: "ready", groups, error: null });
      } catch (error) {
        if (!cancelled) {
          setState({ status: "error", groups: [], error: messageOf(error) });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refs, reloadKey, t]);

  if (refs.length === 0) {
    return (
      <div
        data-guide="course-material"
        className="rounded-xl border border-dashed border-base-300 px-4 py-6 text-center text-sm text-base-content/70"
      >
        {t("course.material.empty")}
      </div>
    );
  }

  return (
    <div data-guide="course-material" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-base-content">
            {t("course.material.title")}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-base-content/70">
            {t("course.material.description")}
          </p>
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-xs gap-1"
          onClick={() => setReloadKey((value) => value + 1)}
          disabled={state.status === "loading"}
        >
          <RefreshCw size={12} aria-hidden="true" />
          {t("course.material.retry")}
        </button>
      </div>

      {state.status === "loading" && (
        <div className="flex items-center justify-center rounded-xl border border-base-300 py-10">
          <span className="loading loading-spinner loading-md" />
          <span className="sr-only">{t("course.material.loading")}</span>
        </div>
      )}

      {state.status === "error" && (
        <div className="flex flex-col items-start gap-1 rounded-xl border border-error/40 bg-error/5 px-4 py-3">
          <p className="text-sm text-error">{t("course.material.load_error")}</p>
          <p className="break-all text-xs text-base-content/60">{state.error}</p>
        </div>
      )}

      {state.status === "ready" &&
        state.groups.map((group) => {
          const collection = group.collection;
          const name = collection?.name || group.ref.name;
          const description =
            collection?.description || group.ref.description || "";
          const href = arcanaPageHref(group.ref.collection);
          return (
            <section
              key={group.ref.collection}
              data-guide="course-material-collection"
              className="flex flex-col gap-2 rounded-xl border border-base-300 p-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h4 className="text-sm font-medium text-base-content">{name}</h4>
                  {description && (
                    <p className="mt-0.5 text-xs leading-relaxed text-base-content/70">
                      {description}
                    </p>
                  )}
                </div>
                {href && (
                  <Link
                    to={href}
                    className="btn btn-ghost btn-xs gap-1"
                    data-guide="course-material-open"
                  >
                    <FileText size={12} aria-hidden="true" />
                    {t("course.material.open_collection")}
                  </Link>
                )}
              </div>

              {group.error ? (
                <p className="text-xs text-error">{group.error}</p>
              ) : group.files.length === 0 ? (
                <p className="text-xs text-base-content/70">
                  {t("course.material.no_files")}
                </p>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {group.files.map((file) => (
                    <li
                      key={file.name}
                      className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-base-300 bg-base-100 px-2.5 py-1.5"
                    >
                      <FileText
                        size={14}
                        className="shrink-0 text-base-content/60"
                        aria-hidden="true"
                      />
                      <button
                        type="button"
                        data-guide="course-material-preview"
                        className="inline-flex min-w-0 items-center gap-1.5 text-left text-xs font-medium text-base-content hover:text-info hover:underline"
                        onClick={() => void previewFile(group, file)}
                        disabled={Boolean(opening)}
                        title={t("course.material.preview")}
                      >
                        {opening ===
                        `${group.ref.collection}\u0000${file.name}` ? (
                          <Loader2
                            size={12}
                            className="shrink-0 animate-spin"
                            aria-hidden="true"
                          />
                        ) : null}
                        <span className="min-w-0 break-all">{file.name}</span>
                      </button>
                      {typeof file.size === "number" && (
                        <span className="text-[11px] text-base-content/60">
                          {formatBytes(file.size)}
                        </span>
                      )}
                      {file.tags.length > 0 ? (
                        <span className="flex flex-wrap items-center gap-1">
                          {file.tags.map((tag) => (
                            <span
                              key={tag}
                              className="badge badge-ghost badge-xs"
                            >
                              {tag}
                            </span>
                          ))}
                        </span>
                      ) : (
                        <span className="text-[11px] text-base-content/50">
                          {t("course.material.no_tags")}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
    </div>
  );
}
