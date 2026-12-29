import { Compass, Sparkles, Sprout } from "lucide-react";

/** The icon that names the effective experience level in the sidebar. */
export const experienceLevelIcon = (level) => {
  if (level === "advanced") return Sparkles;
  if (level === "intermediate") return Compass;
  return Sprout;
};
