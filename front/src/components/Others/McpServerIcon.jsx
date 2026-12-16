import { useTranslation } from "react-i18next";
import {
  BookOpen,
  Calendar,
  Cloud,
  Code,
  Database,
  FileText,
  GitBranch,
  Globe,
  KeyRound,
  Mail,
  MessageSquare,
  Search,
  Server,
  ShieldCheck,
  Terminal,
  Wrench,
} from "lucide-react";

const ICONS = [
  Server,
  Database,
  Globe,
  Mail,
  Calendar,
  MessageSquare,
  FileText,
  Search,
  GitBranch,
  Cloud,
  ShieldCheck,
  Wrench,
  BookOpen,
  Code,
  Terminal,
];

const TILE_COLORS = [
  "bg-primary/10 text-primary",
  "bg-secondary/10 text-secondary",
  "bg-accent/10 text-accent",
  "bg-info/10 text-info",
  "bg-success/10 text-success",
  "bg-warning/10 text-warning",
  "bg-base-200 text-base-content/60",
];

export function serverUsesCredentials(server) {
  if (!server) return false;
  if (server.authMode === "oauth") return true;
  return (
    !!server.headers &&
    typeof server.headers === "object" &&
    Object.keys(server.headers).length > 0
  );
}

function hashServer(server) {
  const value = String(server?.id || server?.url || server?.name || "mcp");
  let hash = 0;
  for (let index = 0; index < value.length; index++) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
}

export default function McpServerIcon({
  server,
  size = 14,
  tileClassName = "h-7 w-7",
  className = "",
}) {
  const { t } = useTranslation();
  const hash = hashServer(server);
  const iconIndex = hash % ICONS.length;
  const colorIndex =
    Math.floor(hash / ICONS.length) % TILE_COLORS.length;
  const Icon = ICONS[iconIndex];
  const color = TILE_COLORS[colorIndex];
  const credentials = serverUsesCredentials(server);
  const lockLabel = t("mcp.uses_credentials");

  return (
    <span
      data-mcp-icon={iconIndex}
      data-mcp-credentials={credentials ? "true" : undefined}
      className={`relative inline-flex shrink-0 items-center justify-center rounded-lg ${color} ${tileClassName} ${className}`}
    >
      <Icon size={size} aria-hidden="true" />
      {credentials && (
        <span
          title={lockLabel}
          aria-label={lockLabel}
          className="absolute -bottom-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-base-100 text-base-content/75 shadow-sm ring-1 ring-base-300"
        >
          <KeyRound size={9} aria-hidden="true" />
        </span>
      )}
    </span>
  );
}
