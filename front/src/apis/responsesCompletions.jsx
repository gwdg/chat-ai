// Chat-completions front end for the OpenAI Responses API (`POST /responses`).
//
// The plain chat path speaks the chat-completions shape: `messages`, `tools`
// (gateway types or function tools), `reasoning_effort`, and a stream of
// `choices[0].delta` chunks. External models reject function tools combined
// with a reasoning effort on `/chat/completions` ("To use function tools, use
// /v1/responses or set reasoning_effort to 'none'"), so their requests are
// translated to the Responses shape here and the event stream is translated
// back. Callers see exactly the chunks they saw before.
import getModelDefaults from "../config/getModelDefaults";
import { createBackendClient } from "./openaiClient";

/**
 * Whether a model is served by the Responses API.
 *
 * `external: true` comes from the extended /models response. Callers that only
 * carry an id (the Meta chat builds `{ id, name }` itself) fall back to the same
 * id rule the backend uses to decide a model leaves the institution: `openai-*`
 * except the local `openai-gpt-oss-*` engine, and `claude*`.
 */
export function usesResponsesApi(model) {
  if (!model) return false;
  const id = typeof model === "string" ? model : model.id;
  if (typeof model === "object" && model.external === true) return true;
  if (typeof id !== "string" || !id) return false;
  const lower = id.toLowerCase();
  if (lower.startsWith("openai-gpt-oss")) return false;
  return lower.startsWith("openai-") || lower.startsWith("claude");
}

// The effort string the settings panel selected, from the model's config.
function reasoningEffort(model, settings) {
  const defaults = getModelDefaults(model);
  if (!defaults || defaults.reasoning_effort === undefined || defaults.reasoning_effort === null) {
    return undefined;
  }
  const options = Array.isArray(defaults.reasoning_options) ? defaults.reasoning_options : [];
  if (!options.length) return undefined;
  let index = defaults.reasoning_effort;
  if (settings?.reasoning_effort !== undefined && settings?.reasoning_effort !== null) {
    index = Math.min(settings.reasoning_effort, options.length - 1);
  }
  const effort = options[index];
  return typeof effort === "string" && effort ? effort : undefined;
}

const textOf = (content) => {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content
    .filter((part) => part?.type === "text")
    .map((part) => (typeof part.text === "string" ? part.text : ""))
    .join("");
};

// Chat content items -> Responses input content items. Responses has no audio or
// video item, so those are dropped (external models do not take them).
function toResponseContent(content) {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  const parts = [];
  for (const part of content) {
    if (!part) continue;
    if (part.type === "text") {
      if (typeof part.text === "string" && part.text) {
        parts.push({ type: "input_text", text: part.text });
      }
    } else if (part.type === "image_url") {
      const url = part.image_url?.url ?? part.image_url;
      if (url) parts.push({ type: "input_image", image_url: url });
    } else if (part.type === "file" || part.type === "input_file") {
      parts.push({ type: "input_file", ...(part.file ?? {}) });
    }
  }
  // A one-part text message is what the chat path sends as a plain string.
  if (parts.length === 1 && parts[0].type === "input_text") return parts[0].text;
  return parts;
}

/**
 * Chat messages -> `instructions` (system) plus Responses `input` items.
 * Assistant tool calls become `function_call` items and tool results become
 * `function_call_output`, which is how the Responses API replays a loop.
 */
export function toResponsesInput(messages) {
  const instructions = [];
  const input = [];
  for (const message of Array.isArray(messages) ? messages : []) {
    if (!message) continue;
    const role = message.role;

    if (role === "system" || role === "developer") {
      const text = textOf(message.content);
      if (text) instructions.push(text);
      continue;
    }

    if (role === "tool") {
      input.push({
        type: "function_call_output",
        call_id: message.tool_call_id ?? message.name ?? "",
        output: textOf(message.content),
      });
      continue;
    }

    if (role === "assistant" && Array.isArray(message.tool_calls) && message.tool_calls.length) {
      const text = textOf(message.content);
      if (text.trim()) input.push({ role: "assistant", content: text });
      for (const call of message.tool_calls) {
        input.push({
          type: "function_call",
          call_id: call?.id ?? call?.call_id ?? "",
          name: call?.function?.name ?? call?.name ?? "",
          arguments: call?.function?.arguments ?? call?.arguments ?? "{}",
        });
      }
      continue;
    }

    if (role === "assistant") {
      const text = textOf(message.content);
      if (text) input.push({ role: "assistant", content: text });
      continue;
    }

    const content = toResponseContent(message.content);
    if (Array.isArray(content)) {
      if (!content.length) continue;
      input.push({ role: "user", content });
    } else if (content) {
      input.push({ role: "user", content });
    }
  }
  return { input, instructions: instructions.join("\n\n") };
}

// Function tools arrive in the chat shape; Responses wants them flat.
export function toResponsesTools(tools) {
  if (!Array.isArray(tools)) return [];
  return tools
    .map((tool) => {
      if (tool?.type === "function" && tool.function) {
        const fn = tool.function;
        return {
          type: "function",
          name: fn.name,
          ...(fn.description ? { description: fn.description } : {}),
          ...(fn.parameters ? { parameters: fn.parameters } : {}),
          ...(fn.strict !== undefined ? { strict: fn.strict } : {}),
        };
      }
      return tool;
    })
    .filter(Boolean);
}

const ID = () => `resp-${Date.now()}`;

// A chat-completions-shaped chunk, so every existing consumer keeps working.
const asChatChunk = (id, model, created, delta, finishReason = null) => ({
  id,
  object: "chat.completion.chunk",
  created,
  model,
  choices: [{ index: 0, delta, finish_reason: finishReason }],
});

const streamError = (event) => {
  const error = new Error(
    event?.message || event?.error?.message || "The Responses API returned an error",
  );
  error.type = event?.type ?? event?.error?.type;
  error.code = event?.code ?? event?.error?.code;
  error.status = event?.status ?? event?.error?.status;
  return error;
};

/**
 * Yields chat-completion chunks from a Responses event stream.
 * `answer` and `usage` mirror the return value of `chatCompletions`.
 */
async function* normaliseStream(events, model) {
  const id = ID();
  const created = Math.floor(Date.now() / 1000);
  let answer = "";
  let usage = null;
  const sawText = new Set();
  const sawArguments = new Set();

  for await (const event of events) {
    if (!event || typeof event !== "object") continue;
    const type = event.type;

    if (type === "error" || event.error) throw streamError(event);

    switch (type) {
      case "response.output_text.delta": {
        if (typeof event.delta !== "string" || !event.delta) break;
        sawText.add(event.output_index ?? event.item_id ?? 0);
        answer += event.delta;
        yield asChatChunk(id, model, created, { content: event.delta });
        break;
      }
      case "response.reasoning_summary_text.delta":
      case "response.reasoning_text.delta": {
        if (typeof event.delta === "string" && event.delta) {
          yield asChatChunk(id, model, created, { reasoning: event.delta });
        }
        break;
      }
      case "response.output_item.added": {
        const item = event.item;
        if (item?.type === "function_call") {
          yield asChatChunk(id, model, created, {
            tool_calls: [{
              index: event.output_index ?? 0,
              id: item.call_id ?? item.id ?? "",
              type: "function",
              function: { name: item.name ?? "", arguments: "" },
            }],
          });
        }
        break;
      }
      case "response.function_call_arguments.delta": {
        const index = event.output_index ?? 0;
        if (typeof event.delta === "string" && event.delta) {
          sawArguments.add(index);
          yield asChatChunk(id, model, created, {
            tool_calls: [{ index, function: { arguments: event.delta } }],
          });
        }
        break;
      }
      case "response.function_call_arguments.done": {
        // Providers that send only the finished arguments still need one delta.
        const index = event.output_index ?? 0;
        if (!sawArguments.has(index) && typeof event.arguments === "string") {
          sawArguments.add(index);
          yield asChatChunk(id, model, created, {
            tool_calls: [{ index, function: { arguments: event.arguments } }],
          });
        }
        break;
      }
      case "response.output_item.done": {
        const item = event.item;
        if (item?.type === "function_call") {
          const index = event.output_index ?? 0;
          if (!sawArguments.has(index) && typeof item.arguments === "string") {
            sawArguments.add(index);
            yield asChatChunk(id, model, created, {
              tool_calls: [{ index, function: { arguments: item.arguments } }],
            });
          }
        } else if (item?.type === "message") {
          const key = event.output_index ?? item.id ?? 0;
          if (!sawText.has(key)) {
            const text = (item.content ?? [])
              .filter((part) => part?.type === "output_text" && typeof part.text === "string")
              .map((part) => part.text)
              .join("");
            if (text) {
              sawText.add(key);
              answer += text;
              yield asChatChunk(id, model, created, { content: text });
            }
          }
        }
        break;
      }
      case "response.completed":
      case "response.incomplete": {
        const response = event.response ?? {};
        const raw = response.usage ?? {};
        const prompt = raw.input_tokens ?? raw.prompt_tokens ?? 0;
        const completion = raw.output_tokens ?? raw.completion_tokens ?? 0;
        usage = {
          prompt_tokens: prompt,
          completion_tokens: completion,
          total_tokens: raw.total_tokens ?? prompt + completion,
        };
        yield asChatChunk(id, model, created, {}, "stop");
        yield {
          id: id,
          object: "chat.completion.chunk",
          created,
          model,
          choices: [],
          usage,
        };
        return { answer, usage };
      }
      case "response.failed": {
        const error = event.response?.error;
        throw streamError({ ...error, type: error?.type ?? "response.failed" });
      }
      default:
        break;
    }
  }
  return { answer, usage };
}

/**
 * Same contract as `chatCompletions`, but talks to `POST /responses`.
 * Only the request shape and the transport differ.
 */
async function* responsesCompletions(conversation, timeout = 30000, stream = true, signal) {
  try {
    const settings = conversation.settings || {};
    const model = typeof settings.model === "string" ? settings.model : settings.model?.id;

    const { input, instructions } = toResponsesInput(conversation.messages);
    const params = {
      model,
      input,
      stream,
      store: false,
    };
    if (instructions) params.instructions = instructions;
    if (settings.temperature !== undefined) params.temperature = settings.temperature;
    if (settings.top_p !== undefined) params.top_p = settings.top_p;

    const effort = reasoningEffort(model, settings);
    // "none" means thinking off; Responses has no reasoning block to disable.
    if (effort && effort !== "none") params.reasoning = { effort };

    if (settings.enable_tools) {
      const tools = toResponsesTools(settings.tools || []);
      if (tools.length) params.tools = tools;
    }

    if (Array.isArray(settings.function_tools) && settings.function_tools.length > 0) {
      params.tools = toResponsesTools(settings.function_tools);
      if (settings.tool_choice) params.tool_choice = settings.tool_choice;
    }

    const openai = createBackendClient(timeout);
    const result = await openai.responses.create(params, { signal });

    if (!stream) return result;

    return yield* normaliseStream(result, model);
  } catch (error) {
    if (error?.name === "AbortError" || error?.name === "APIUserAbortError") return null;
    throw error;
  }
}

export { responsesCompletions };
