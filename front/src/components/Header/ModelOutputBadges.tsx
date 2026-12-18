import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faFileLines,
  faImage,
  faVideo,
  faVolumeHigh,
} from "@fortawesome/free-solid-svg-icons";

import Tooltip from "../Others/Tooltip";

const OUTPUT_BADGES = [
  { type: "text", icon: faFileLines, label: "Text output" },
  { type: "image", icon: faImage, label: "Image output" },
  { type: "video", icon: faVideo, label: "Video output" },
  { type: "audio", icon: faVolumeHigh, label: "Audio output" },
];

/** Response-type indicators shown next to the input icons in model selectors. */
export default function ModelOutputBadges({
  model,
  placement = "top",
}: {
  model?: { output?: unknown } | null;
  placement?: string;
}) {
  const output = Array.isArray(model?.output)
    ? model.output.map((item) => String(item).toLowerCase())
    : [];
  if (!output.length) return null;
  return (
    <>
      {OUTPUT_BADGES.filter((badge) => output.includes(badge.type)).map(
        (badge) => (
          <Tooltip key={badge.type} text={badge.label} placement={placement}>
            <FontAwesomeIcon
              icon={badge.icon}
              aria-label={badge.label}
              title={badge.label}
            />
          </Tooltip>
        ),
      )}
    </>
  );
}
