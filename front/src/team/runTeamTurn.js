import { chatCompletions } from "../apis/chatCompletions";
import {
  buildParticipantPayload,
  isPassAnswer,
  stripSpeakerPrefix,
} from "./prompt";
import { readWorkspaceText } from "./workspaceAccess";

const MAX_TOOL_ROUNDS = 4;
const MAX_TOOL_LIST = 200;

const normalizeToolPath = (value) => {
  const path = String(value || "/").trim() || "/";
  const withSlash = path.startsWith("/") ? path : `/${path}`;
  if (withSlash.split("/").includes("..")) {
    throw new Error("Paths may not leave the workspace.");
  }
  return withSlash.replace(/\/{2,}/g, "/");
};

async function runTool(vfs, name, args) {
  const path = normalizeToolPath(args?.path);
  if (name === "list_files") {
    const entries = await vfs.readdir(path);
    return (
      entries
        .slice(0, MAX_TOOL_LIST)
        .map((entry) => (entry.dir ? `${entry.name}/` : entry.name))
        .join("\n") || "(empty folder)"
    );
  }
  if (name === "read_file") {
    const text = await readWorkspaceText(vfs, path);
    return text;
  }
  throw new Error(`Unknown tool: ${name}`);
}

/**
 * One member's turn: stream the answer, let it read the workspace, and report
 * whether it actually said something.
 *
 * `onText` receives the accumulated answer after every chunk, so the caller can
 * stream it into the chat message that already exists for this turn.
 */
export async function runParticipantTurn({
  participant,
  team,
  messages,
  answered = [],
  fileIndex = [],
  model,
  settings = {},
  timeout = 300_000,
  vfs,
  language = "en",
  stimulus = false,
  isCancelled = () => false,
  onText,
}) {
  const payload = buildParticipantPayload({
    participant,
    team,
    messages,
    answered,
    fileIndex,
    model,
    settings,
    language,
    stimulus,
  });

  let accumulated = "";
  let cancelled = false;

  for (let round = 0; round < MAX_TOOL_ROUNDS; round += 1) {
    const toolCalls = [];
    let roundText = "";

    for await (const chunk of chatCompletions(payload, timeout, true)) {
      if (isCancelled()) {
        cancelled = true;
        break;
      }
      const delta = chunk?.choices?.[0]?.delta;
      if (typeof delta?.content === "string" && delta.content) {
        roundText += delta.content;
        accumulated += delta.content;
        onText?.(stripSpeakerPrefix(accumulated, participant.name));
      }
      for (const call of delta?.tool_calls ?? []) {
        const index = call.index ?? 0;
        const entry =
          toolCalls[index] ||
          (toolCalls[index] = {
            id: "",
            type: "function",
            function: { name: "", arguments: "" },
          });
        if (call.id) entry.id = call.id;
        if (call.function?.name) entry.function.name += call.function.name;
        if (call.function?.arguments) {
          entry.function.arguments += call.function.arguments;
        }
      }
    }

    if (cancelled || isCancelled()) {
      return {
        text: stripSpeakerPrefix(accumulated, participant.name),
        passed: false,
        cancelled: true,
      };
    }

    const calls = toolCalls.filter(Boolean);
    if (!calls.length) break;

    payload.messages.push({
      role: "assistant",
      content: roundText || null,
      tool_calls: calls.map((call, index) => {
        if (!call.id) call.id = `call_${round}_${index}`;
        return call;
      }),
    });

    for (const call of calls) {
      let result;
      try {
        const args = call.function.arguments
          ? JSON.parse(call.function.arguments)
          : {};
        result = await runTool(vfs, call.function.name, args);
      } catch (error) {
        result = `Tool error: ${error?.message || String(error)}`;
      }
      payload.messages.push({
        role: "tool",
        tool_call_id: call.id,
        content: typeof result === "string" ? result : JSON.stringify(result),
      });
    }
  }

  return {
    text: stripSpeakerPrefix(accumulated, participant.name),
    passed: isPassAnswer(accumulated),
    cancelled: isCancelled(),
  };
}
