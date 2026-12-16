import { Wrench } from "lucide-react";
import McpConfirmationCard from "./McpConfirmationCard";

// Tool calls of the plain chat path (MCP servers, brand tools) while the turn
// waits for the model or for a confirmation. Agent turns use AgentSteps instead.
export default function PlainToolCalls({ calls }) {
  if (!Array.isArray(calls) || calls.length === 0) return null;
  return (
    <div className="flex flex-col gap-1">
      {calls.map((call, index) => (
        <div
          key={call.id || `${call.name}-${index}`}
          className="rounded-lg border border-gray-200 bg-gray-50 text-xs dark:border-gray-700 dark:bg-bg_secondary_dark"
        >
          <div className="flex items-center gap-2 px-2 py-1 text-gray-600 dark:text-gray-300">
            <Wrench className="h-3 w-3 shrink-0" />
            <span className="font-mono">{call.name}</span>
            {call.result != null && (
              <span className="truncate opacity-70">
                {String(call.result).slice(0, 120)}
              </span>
            )}
          </div>
          {call.id && <McpConfirmationCard callId={call.id} />}
        </div>
      ))}
    </div>
  );
}
