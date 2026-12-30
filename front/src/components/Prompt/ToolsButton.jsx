import { Fragment } from "react";
import { Popover, PopoverButton, PopoverPanel, Transition } from "@headlessui/react";
import { useTranslation } from "react-i18next";
import { Tools } from "@carbon/icons-react";
import Tooltip from "../Others/Tooltip";
import ToolsContainer from "../SettingsPanel/ToolsContainer";
import { isAgentEnabled } from "../../apis/agentEndpoints";
import { isToolsEnabled } from "../../utils/modules";
import { isBrandLocked } from "../../config/brandPolicy";
import { useExperience } from "../../hooks/useExperience";

export default function ToolsButton({ localState, setLocalState }) {
    const { t } = useTranslation();
    const { level, ui } = useExperience();
    const toolsModule = isToolsEnabled();
    // A brand may fix the tools: the panel would only show switches that do
    // nothing, so the institution decides and the entry point is not rendered.
    if (isBrandLocked("tools")) return null;
    // A Beginner has no tool configuration in the center; the model still
    // answers with the deployment's defaults.
    if (level === "beginner" || !ui.tools) return null;
    // The agent always has tools to choose from
    if (!toolsModule && !isAgentEnabled()) return null;

    return (
        <Popover className="relative flex">
            <Tooltip text={t("settings.tools_title")}>
                <PopoverButton aria-label={t("settings.tools_title")} className="flex cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/50" data-guide="tools">
                    <Tools size={24} className="cursor-pointer text-accent" />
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
                    aria-label={t("settings.tools_title")}
                    anchor={{ to: "top", gap: 4, padding: 8 }}
                    className="z-50 mb-2 w-[26rem] max-w-[90vw] max-h-[70vh] overflow-y-auto rounded-2xl border border-base-300 bg-base-100 shadow-xl dark:shadow-dark p-4"
                >
                    <ToolsContainer localState={localState} setLocalState={setLocalState} />
                </PopoverPanel>
            </Transition>
        </Popover>
    );
}
