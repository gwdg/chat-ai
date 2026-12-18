import { useRef, useEffect } from "react";

import { X, Send } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useSendMessage } from "../../../hooks/useSendMessage";

// Constants
const MAX_HEIGHT = 800;
const MIN_HEIGHT = 56;
const MIN_WIDTH = 56;

export default function EditBox({
  localState,
  setLocalState,
  message_index,
  setEditMode,
}) {
  const { t } = useTranslation();
  const message = localState.messages[message_index];
  const sendMessage = useSendMessage();

  const editBox = useRef(null);

  // Function to handle saving edited message
  const handleSave = (doSplice = false) => {
    setLocalState((prevState) => {
      let newMessages;
      if (doSplice) {
        // Take a copy of messages only up to message_index + 1
        newMessages = prevState.messages.slice(0, message_index + 1);
      } else {
        // Create a shallow copy without cutting off elements
        newMessages = [...prevState.messages];
      }
      newMessages[message_index].content[0].text = editBox.current.value;
      return { ...prevState, messages: newMessages };
    });
    setEditMode(false);
  };

  // Function to handle sending a message
  const handleSend = async () => {
    handleSave(true);
    await sendMessage({
      localState,
      setLocalState,
    });
  };

  useEffect(() => {
    if (editBox.current) {
      editBox.current.style.height = `${MIN_HEIGHT}px`; // reset first
      editBox.current.style.height = `${Math.min(editBox.current.scrollHeight, MAX_HEIGHT)}px`;
    }
  }, []);

  return (
    <div className="
 flex flex-col w-full p-2.5 gap-1.5 text-base-content overflow-y-auto justify-between 
 items-end border border-base-300 rounded-xl bg-base-100 p-2.5 flex flex-col gap-1.5">
      <textarea
        ref={editBox}
        className="p-1.5 outline-none text-sm rounded-xl w-full text-base-content bg-base-100 resize-none overflow-y-auto"
        aria-label={t("common.edit_message")}
        defaultValue={message.content[0]?.text}
        style={{
          resize: `vertical`,
          minHeight: `${MIN_HEIGHT}px`,
          maxHeight: `${MAX_HEIGHT}px`,
          minWidth: `${MIN_WIDTH}px`,
        }}
        onKeyDown={(event) => {
          if (
            event.key === "Enter" &&
            !event.shiftKey &&
            editBox.current.value?.trim() !== ""
          ) {
            event.preventDefault();
            handleSave();
          } else if (
            event.key === "Escape"
          ) {
            event.preventDefault();
            setEditMode(false);
          }
        }}
      />
      <div className="flex gap-1.5 justify-between w-full">
        {/* Clear edit box button */}
        <button
          type="button"
          className="cursor-pointer"
          aria-label={t("common.clear")}
          title={t("common.clear")}
          onClick={() => {
            editBox.current.value = "";
          }}
        >
          {" "}
          <X
            aria-hidden="true"
            className="h-[22px] w-[22px] cursor-pointer text-accent"
          />
        </button>
        <div className="w-full flex flex-row justify-end gap-4 px-1">
          {/* Cancel edit button */}
          <button
            onClick={() => setEditMode(false)}
            className="text-sm text-base-content/70 px-1 py-1 rounded-full cursor-pointer"
          >
            Cancel
          </button>
          {/* Save edited message button */}
          <button
            onClick={() => handleSave()}
            className="text-md text-primary border dark:text-accent rounded-full px-3 py-1 cursor-pointer"
          >
            Save
          </button>
          {/* Submit edited message button */}
          <button
            type="button"
            className="cursor-pointer"
            aria-label={t("common.send")}
            title={t("common.send")}
            onClick={() => {
              setEditMode(false);
              handleSend();
            }}
            // disabled={loading || loadingResend}
          >
            <Send
              aria-hidden="true"
              className="cursor-pointer h-[22px] w-[22px] text-accent"
            />
          </button>
        </div>
      </div>
    </div>
  );
}
