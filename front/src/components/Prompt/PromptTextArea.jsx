
import { useMemo, useRef, useState, useEffect } from "react";
import { useTranslation } from "react-i18next";

import { useToast } from "../../hooks/useToast";
import { useSendWithEnter } from "../../hooks/useSendWithEnter";
import { usePanelLayout } from "../../hooks/usePanelLayout";

import { useAttachments } from "../../hooks/useAttachments";
import ClearButton from "./ClearButton";

/** The first prose line of a member's prompt, for the mention row. */
const participantRoleHint = (prompt) => {
  const line = String(prompt || "")
    .split("\n")
    .map((value) => value.trim())
    .find((value) => value && !value.startsWith("#"));
  return line ? `${line.slice(0, 40)}${line.length > 40 ? "…" : ""}` : "";
};

const MIN_HEIGHT = 56;
const MAX_HEIGHT = 200;
const MIN_HEIGHT_MD = 80;
const MAX_HEIGHT_MD = 300;
// A landscape phone has ~390 px of viewport for the whole page. Keep the
// composer a single line so the conversation keeps the room it needs.
const MIN_HEIGHT_SHORT = 40;
const MAX_HEIGHT_SHORT = 96;

export default function PromptTextArea({
    localState,
    setLocalState,
    handleSend,
    handleChange,
    prompt,
    placeholder,
    teamMembers = [],
}) {
  const { t } = useTranslation();
  const textareaRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const { notifySuccess, notifyError } = useToast();
  const { addAttachments, pasteAttachments } = useAttachments();
  const sendWithEnter = useSendWithEnter();
  const { isShort } = usePanelLayout();
  // The @mention autocomplete: `{ start, query, index }` for the token under the
  // caret, or null. It only offers members of an active team.
  const [mention, setMention] = useState(null);

  // Prompt is actually the last message's first content
  const lastMessage = localState?.messages?.[localState.messages.length - 1];
  const attachments = Array.isArray(lastMessage?.content)
    ? lastMessage.content.slice(1)
    : [];
  const choices = Array.isArray(localState?.choices) ? localState.choices : [];

  const mentionOptions = useMemo(() => {
    if (!mention || !teamMembers.length) return [];
    const query = mention.query.trim().toLowerCase();
    return teamMembers
      .filter(
        (member) =>
          !query ||
          member.name.toLowerCase().includes(query) ||
          member.slug.toLowerCase().includes(query),
      )
      .slice(0, 6);
  }, [mention, teamMembers]);

  const insertMention = (member) => {
    if (!mention) return;
    const textarea = textareaRef.current;
    const caret = textarea?.selectionStart ?? prompt.length;
    const value = prompt ?? "";
    const next = `${value.slice(0, mention.start)}@${member.name} ${value.slice(caret)}`;
    const position = mention.start + member.name.length + 2;
    setMention(null);
    handleChange({ target: { value: next } });
    requestAnimationFrame(() => {
      textareaRef.current?.focus();
      textareaRef.current?.setSelectionRange(position, position);
    });
  };

  const updateMention = (event) => {
    const value = event.target.value;
    const caret = event.target.selectionStart ?? value.length;
    const before = value.slice(0, caret);
    const match = before.match(/(?:^|\s)@([\p{L}\p{N}_-]+(?:\s[\p{L}\p{N}_-]+)*)$/u);
    if (match && teamMembers.length) {
      setMention({
        start: caret - match[1].length - 1,
        query: match[1],
        index: 0,
      });
    } else {
      setMention(null);
    }
  };

  const adjustHeight = () => {
    if (textareaRef.current) {
      const isMd = !isShort && window.matchMedia("(min-width: 768px)").matches;
      const min = isShort ? MIN_HEIGHT_SHORT : isMd ? MIN_HEIGHT_MD : MIN_HEIGHT;
      const max = isShort ? MAX_HEIGHT_SHORT : isMd ? MAX_HEIGHT_MD : MAX_HEIGHT;
      textareaRef.current.style.height = `${min}px`;
      const scrollHeight = textareaRef.current.scrollHeight;
      textareaRef.current.style.height = `${Math.min(Math.max(scrollHeight, min), max)}px`;
    }
  };

  // Handle file drop events for images and videos
  const handleDrop = async (e) => {
    e.preventDefault();
    addAttachments({
      localState,
      setLocalState,
      selectedFiles: Array.from(e.dataTransfer.files),
    });
    setIsDragging(false);
  };
  
  // Handle pasting images from clipboard
  const handlePaste = async (e) => {
    pasteAttachments({
      localState,
      setLocalState,
      notifyError,
      notifySuccess,
      clipboardData: e.clipboardData
    });
  };

  useEffect(() => {
    adjustHeight();
    const handleResize = () => adjustHeight();
    window.addEventListener("resize", handleResize);

    // cleanup: remove listener when component unmounts
    return () => window.removeEventListener("resize", handleResize);
  }, [prompt, isShort]);

  return (
    <div
    className="drag-drop-container relative"
    >
      {/* Drop Here text */}
      <span
        className={`
          absolute inset-0 flex items-center justify-center
          text-4xl font-bold 
          transition-opacity duration-300 ease-in-out
          pointer-events-none
          ${isDragging ? "opacity-80 " : "opacity-0"}
        `}
      >
        Drop Here
      </span>
    {choices.length > 0 && (
      <div className="px-5 pt-4 pb-2 choice-bar-enter">
        <div
          className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-x-visible"
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          {choices.map((choice, index) => (
            <button
              key={`${index}-${choice}`}
              type="button"
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                handleSend(event, choice);
              }}
              title={choice}
              className="shrink-0 max-w-[75vw] sm:max-w-[22rem]
 inline-flex items-center cursor-pointer rounded-full border border-base-300 choice-chip-enter
 bg-base-200 px-3 py-2 text-xs font-medium
 text-base-content
 hover:bg-base-200
                         active:scale-95 transition"
              style={{ animationDelay: `${Math.min(index, 6) * 45}ms` }}
            >
              <span className="truncate">{choice}</span>
            </button>
          ))}
        </div>
      </div>
    )}
      {/* Actual text area */}
      <div className = "relative">
        {mention && mentionOptions.length > 0 && (
          <div
            className="absolute bottom-full left-2 z-20 mb-1 w-64 overflow-hidden rounded-xl border border-base-300 bg-base-100 shadow-lg"
            role="listbox"
            aria-label={t("team.mention_hint")}
          >
            {mentionOptions.map((member, index) => (
              <button
                key={member.id}
                type="button"
                role="option"
                aria-selected={index === mention.index}
                data-guide={`team-mention-${member.slug}`}
                onMouseDown={(event) => {
                  event.preventDefault();
                  insertMention(member);
                }}
                className={`flex w-full items-center justify-between gap-2 px-2 py-1.5 text-left text-xs ${
                  index === mention.index
                    ? "bg-base-200 text-accent"
                    : "text-base-content/80 hover:bg-base-200/70"
                }`}
              >
                <span className="truncate">{member.name}</span>
                <span className="shrink-0 text-[10px] text-base-content/40">
                  {participantRoleHint(member.prompt)}
                </span>
              </button>
            ))}
          </div>
        )}
        {/* Floating buttons - top right over the text */}
        <div className="absolute top-2 right-3 z-10 flex gap-2 items-center">
          {/* Clear Button */}
          <ClearButton
            localState={localState}
            setLocalState={setLocalState}
          />
        </div>
        <textarea
            autoFocus
            ref={textareaRef}
            className={`transition-opacity duration-300 ease-in-out outline-none w-full text-base-content bg-base-100 overflow-y-auto ${
              isShort
                ? "py-2 pl-2 pr-10 text-sm"
                : "py-4 pl-4 pr-12 text-base md:py-5 md:pl-5 md:pr-14"
            } ${choices.length > 0 ? "" : "rounded-t-2xl"}`}
            value={prompt}
            name="prompt"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            data-1p-ignore="true"
            aria-label={placeholder ?? t("conversation.prompt.placeholder")}
            placeholder={placeholder ?? t("conversation.prompt.placeholder")}
            style={{
              minHeight: `${isShort ? MIN_HEIGHT_SHORT : MIN_HEIGHT}px`,
              maxHeight: `${isShort ? MAX_HEIGHT_SHORT : MAX_HEIGHT}px`,
              opacity: isDragging ? 0.5 : 1
            }}
            onChange={(e) => {
              handleChange(e);
              updateMention(e);
            }}
            onDragOver={(e) => {e.preventDefault(); }}
            onDragEnter={(e) => {e.preventDefault(); setIsDragging(true);}}
            onDragLeave={(e) => {e.preventDefault(); setIsDragging(false);}}
            onDrop={handleDrop}
            onKeyDown={(event) => {
            // Enter confirms an IME composition (Japanese, Chinese, Korean), don't send.
            // Safari reports isComposing false on that Enter, but keyCode is still 229.
            if (event.nativeEvent.isComposing || event.keyCode === 229) return;
            // A mention menu owns the arrows, Enter, Tab and Escape while open.
            if (mention && mentionOptions.length) {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setMention((prev) => prev && {
                  ...prev,
                  index: (prev.index + 1) % mentionOptions.length,
                });
                return;
              }
              if (event.key === "ArrowUp") {
                event.preventDefault();
                setMention((prev) => prev && {
                  ...prev,
                  index:
                    (prev.index - 1 + mentionOptions.length) %
                    mentionOptions.length,
                });
                return;
              }
              if (event.key === "Enter" || event.key === "Tab") {
                event.preventDefault();
                insertMention(mentionOptions[mention.index] ?? mentionOptions[0]);
                return;
              }
            }
            if (event.key === "Escape" && mention) {
              setMention(null);
              return;
            }
            if (event.key !== "Enter") return;
            if (prompt?.trim() === "" && attachments.length === 0) return;

            const isPlainEnter =
              !event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey;
            const isShiftEnter =
              event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey;

            // Enter mode: plain Enter sends, Shift+Enter is a newline.
            // Shift+Enter mode: Shift+Enter sends, plain Enter is a newline.
            if ((sendWithEnter && isPlainEnter) || (!sendWithEnter && isShiftEnter)) {
                event.preventDefault();
                handleSend(event);
            }
            }}
            onPaste={handlePaste}
        />
      </div>
    </div>
  );
}
