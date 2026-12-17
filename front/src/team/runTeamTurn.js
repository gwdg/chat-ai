import { chatCompletions } from "../apis/chatCompletions";
import {
  buildParticipantPayload,
  isPassAnswer,
  stripSpeakerPrefix,
} from "./prompt";
import { readWorkspaceText } from "./workspaceAccess";

const MAX_TOOL_ROUNDS = 6;
const MAX_TOOL_LIST = 200;
const MAX_SEARCH_FILES = 200;
const MAX_SEARCH_DEPTH = 6;
const MAX_SEARCH_RESULTS = 50;
const SEARCH_SKIP = new Set([
  ".git",
  "node_modules",
  ".DS_Store",
  "__pycache__",
  ".venv",
  "dist",
]);

const normalizeToolPath = (value) => {
  const path = String(value || "/").trim() || "/";
  const withSlash = path.startsWith("/") ? path : `/${path}`;
  if (withSlash.split("/").includes("..")) {
    throw new Error("Paths may not leave the workspace.");
  }
  return withSlash.replace(/\/{2,}/g, "/");
};

async function searchWorkspace(vfs, { query, path, maxResults }) {
  const needle = String(query ?? "").trim();
  if (!needle) throw new Error("A search query is required.");
  const wanted = needle.toLowerCase();
  const limit = Math.min(
    MAX_SEARCH_RESULTS,
    Math.max(1, Math.round(Number(maxResults) || 20)),
  );
  const root = normalizeToolPath(path);
  const files = [];
  const queue = [{ path: root, depth: 0 }];
  while (queue.length && files.length < MAX_SEARCH_FILES) {
    const current = queue.shift();
    if (current.depth > MAX_SEARCH_DEPTH) continue;
    let entries = [];
    try {
      entries = await vfs.readdir(current.path);
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (files.length >= MAX_SEARCH_FILES) break;
      if (SEARCH_SKIP.has(entry.name)) continue;
      const child =
        current.path === "/"
          ? `/${entry.name}`
          : `${current.path}/${entry.name}`;
      if (entry.dir) {
        queue.push({ path: child, depth: current.depth + 1 });
      } else {
        files.push(child);
      }
    }
  }
  const matches = [];
  let truncated = false;
  for (const file of files) {
    if (matches.length >= limit) {
      truncated = true;
      break;
    }
    let text = "";
    try {
      text = await readWorkspaceText(vfs, file);
    } catch {
      // Binary or unreadable files are skipped rather than failing the search.
      continue;
    }
    const lines = text.split(/\r?\n/);
    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index];
      if (!line.toLowerCase().includes(wanted)) continue;
      if (matches.length >= limit) {
        truncated = true;
        break;
      }
      const snippet =
        line.trim().length > 220 ? `${line.trim().slice(0, 217)}…` : line.trim();
      matches.push(`${file}:${index + 1}: ${snippet}`);
    }
  }
  if (!matches.length) return "(no matches)";
  return [
    ...matches,
    truncated ? `(stopped after ${limit} matches or ${MAX_SEARCH_FILES} files)` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

async function runTool(vfs, name, args) {
  if (!vfs) throw new Error("The workspace is not available.");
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
  if (name === "search_files") {
    return searchWorkspace(vfs, {
      query: args?.query,
      path,
      maxResults: args?.max_results,
    });
  }
  throw new Error(`Unknown tool: ${name}`);
}

/**
 * One member's turn: stream the answer, let it read the workspace, and report
 * whether it actually said something.
 *
 * `onText` receives the accumulated answer after every chunk and `onUpdate`
 * receives the normal agent-message snapshot (thinking, text and tool steps),
 * so the chat renders team answers with the same components as a browser-agent
 * turn.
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
  paradigm = "memory",
  toolset = null,
  signal,
  isCancelled = () => false,
  onText,
  onUpdate,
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
    paradigm,
    tools: toolset?.definitions ?? null,
  });

  let accumulated = "";
  let cancelled = false;
  const doneMessages = [];
  const stopped = () => cancelled || isCancelled() || !!signal?.aborted;

  const parseArguments = (value) => {
    if (!value) return {};
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  };

  const assistantBlocks = ({ thinking, text, calls = [] }) => {
    const blocks = [];
    if (thinking) blocks.push({ type: "thinking", thinking });
    const displayText = stripSpeakerPrefix(text, participant.name);
    if (displayText) blocks.push({ type: "text", text: displayText });
    for (const call of calls) {
      blocks.push({
        type: "toolCall",
        id: call.id,
        name: call.function.name,
        arguments: parseArguments(call.function.arguments),
      });
    }
    return blocks;
  };

  const emit = (liveMessage = null) => {
    const agentMessages =
      liveMessage && liveMessage.content.length
        ? [...doneMessages, liveMessage]
        : [...doneMessages];
    const text = stripSpeakerPrefix(accumulated, participant.name);
    onText?.(text);
    onUpdate?.({ text, agentMessages });
  };

  const cancelledResult = () => ({
    text: stripSpeakerPrefix(accumulated, participant.name),
    passed: false,
    cancelled: true,
    agentMessages: [...doneMessages],
  });

  for (let round = 0; round < MAX_TOOL_ROUNDS; round += 1) {
    // Stop must not start another model request after a tool round ended.
    if (stopped()) return cancelledResult();

    const toolCalls = new Map();
    let roundText = "";
    let roundThinking = "";

    const sortedCalls = () =>
      [...toolCalls.entries()]
        .sort((first, second) => first[0] - second[0])
        .map((entry) => entry[1]);

    const liveMessage = () => ({
      role: "assistant",
      content: assistantBlocks({
        thinking: roundThinking,
        text: roundText,
        calls: sortedCalls(),
      }),
    });

    for await (const chunk of chatCompletions(payload, timeout, true)) {
      if (stopped()) {
        cancelled = true;
        break;
      }
      const delta = chunk?.choices?.[0]?.delta;
      let changed = false;
      if (delta?.reasoning || delta?.reasoning_content) {
        roundThinking += delta.reasoning || delta.reasoning_content || "";
        changed = true;
      }
      if (typeof delta?.content === "string" && delta.content) {
        roundText += delta.content;
        accumulated += delta.content;
        changed = true;
      }
      for (const call of delta?.tool_calls ?? []) {
        const index = call.index ?? 0;
        const entry =
          toolCalls.get(index) ||
          {
            id: "",
            type: "function",
            function: { name: "", arguments: "" },
          };
        if (call.id) entry.id = call.id;
        if (call.function?.name) entry.function.name += call.function.name;
        if (call.function?.arguments) {
          entry.function.arguments += call.function.arguments;
        }
        toolCalls.set(index, entry);
        changed = true;
      }
      if (changed) emit(liveMessage());
    }

    if (stopped()) {
      const live = liveMessage();
      if (live.content.length) doneMessages.push(live);
      emit();
      return cancelledResult();
    }

    const calls = sortedCalls();
    if (!calls.length) {
      const finalMessage = liveMessage();
      if (finalMessage.content.length) doneMessages.push(finalMessage);
      emit();
      break;
    }

    calls.forEach((call, index) => {
      if (!call.id) call.id = `call_${round}_${index}`;
    });

    doneMessages.push({
      role: "assistant",
      content: assistantBlocks({
        thinking: roundThinking,
        text: roundText,
        calls,
      }),
    });
    emit();

    payload.messages.push({
      role: "assistant",
      content: roundText || null,
      tool_calls: calls,
    });

    for (const call of calls) {
      if (stopped()) break;
      let result;
      try {
        const args = call.function.arguments
          ? JSON.parse(call.function.arguments)
          : {};
        if (toolset?.handles?.(call.function.name)) {
          result = signal
            ? await toolset.execute(call.function.name, args, signal)
            : await toolset.execute(call.function.name, args);
        } else {
          result = await runTool(vfs, call.function.name, args);
        }
      } catch (error) {
        result = `Tool error: ${error?.message || String(error)}`;
      }
      if (stopped()) break;
      const resultString =
        typeof result === "string" ? result : JSON.stringify(result);
      payload.messages.push({
        role: "tool",
        tool_call_id: call.id,
        content: resultString,
      });
      doneMessages.push({
        role: "toolResult",
        toolCallId: call.id,
        content: [{ type: "text", text: resultString }],
        ...(resultString.startsWith("Tool error:") ? { isError: true } : {}),
      });
      emit();
    }
    if (stopped()) return cancelledResult();
  }

  const finalText = stripSpeakerPrefix(accumulated, participant.name);
  return {
    text: finalText,
    passed: isPassAnswer(finalText),
    cancelled: stopped(),
    agentMessages: [...doneMessages],
  };
}
