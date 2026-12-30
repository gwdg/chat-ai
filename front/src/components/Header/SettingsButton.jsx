import { Fragment } from "react";
import { Popover, PopoverButton, PopoverPanel, Transition } from "@headlessui/react";
import { useTranslation } from "react-i18next";
import { SettingsAdjust } from "@carbon/icons-react";
import Tooltip from "../Others/Tooltip";
import SettingsContent from "../SettingsPanel/SettingsContent";
import { isBrandLocked } from "../../config/brandPolicy";

export default function SettingsButton({ localState, setLocalState, userData, modelsData, workspaceId = null }) {
    const { t } = useTranslation();
    // A brand may fix the chat settings (temperature, top_p, reasoning effort,
    // memory mode, the system prompt). The panel would only show controls that
    // the institution overrides, so the entry point is not rendered at all.
    if (isBrandLocked("chat_settings")) return null;
    return (
        <Popover className="settings-toggle relative flex">
            <Tooltip text={t("settings.chat_settings")}>
                <PopoverButton aria-label={t("settings.chat_settings")} className="flex cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/50">
                    <SettingsAdjust size={24} className="cursor-pointer text-accent" />
                </PopoverButton>
            </Tooltip>

            <Transition
                as={Fragment}
                enter="transition ease-out duration-150"
                enterFrom="opacity-0 translate-y-1"
                enterTo="opacity-100 translate-y-0"
                leave="transition ease-in duration-100"
                leaveFrom="opacity-100 translate-y-0"
                leaveTo="opacity-0 translate-y-1"
            >
                <PopoverPanel
                    role="region"
                    aria-label={t("settings.chat_settings")}
                    anchor={{ to: "top", gap: 4, padding: 8 }}
                    className="z-50 mb-2 w-[26rem] max-w-[90vw] max-h-[70vh] overflow-y-auto rounded-2xl border border-base-300 bg-base-100 shadow-xl dark:shadow-dark"
                >
                    <SettingsContent
                        localState={localState}
                        setLocalState={setLocalState}
                        userData={userData}
                        modelsData={modelsData}
                        workspaceId={workspaceId}
                    />
                </PopoverPanel>
            </Transition>
        </Popover>
    );
}
