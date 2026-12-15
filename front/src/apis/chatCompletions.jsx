import getModelDefaults from "../config/getModelDefaults";
import { createBackendClient } from "./openaiClient";
import { isExternalModel } from "../utils/externalModel";

// Request fields that set the reasoning effort for `model`, from its defaults and the conversation settings
export function reasoningParams(model, settings) {
  const params = {};
  const modelDefaults = getModelDefaults(model);
  try {
    if (modelDefaults?.reasoning_effort !== undefined && modelDefaults?.reasoning_effort !== null) {
      let reasoning_effort = modelDefaults.reasoning_effort;
      if (settings?.reasoning_effort !== undefined && settings?.reasoning_effort !== null) {
        reasoning_effort = Math.min(settings.reasoning_effort, modelDefaults.reasoning_options.length - 1)
      }
      if (model?.toLowerCase().startsWith("claude")) {
        // External Claude models
        params.reasoning_effort = modelDefaults.reasoning_options[reasoning_effort];
      }
      else if (model?.toLowerCase().startsWith("openai") && !(model?.toLowerCase().startsWith("openai-gpt-oss"))) {
        // External OpenAI models
        params.reasoning_effort = modelDefaults.reasoning_options[reasoning_effort];
      }
      if (model?.toLowerCase().includes("mistral")) {
        // Internal models that don't use enable_thinking separately
        params.reasoning_effort = modelDefaults.reasoning_options[reasoning_effort];
      }
      else {
        if (reasoning_effort == 0) {
          params.chat_template_kwargs = modelDefaults.reasoning_options[0] == "none" ?
            {enable_thinking: false} : {reasoning_effort: modelDefaults.reasoning_options[0]};
        } else if (modelDefaults.reasoning_options[reasoning_effort] == "on") {
          params.chat_template_kwargs = {enable_thinking: true};
        } else {
          params.chat_template_kwargs = {enable_thinking: true, reasoning_effort: modelDefaults.reasoning_options[reasoning_effort]};
        }
      }
    }
  }  catch {
    console.warn("Could not find reasoning setting")
  }
  return params;
}

// TEMPORARY WORKAROUND. External models reject function tools combined with a
// reasoning effort on /chat/completions ("To use function tools, use
// /v1/responses or set reasoning_effort to 'none'"). Until that route is used,
// a request for an external model whose selected level is anything other than
// "none" quietly goes out without tools.
export function dropToolsForReasoning(model, settings) {
  if (!isExternalModel(model)) return false;
  const id = typeof model === "string" ? model : model?.id;
  const effort = reasoningParams(id, settings)?.reasoning_effort;
  return typeof effort === "string" && effort !== "none";
}

// Controller for handling API request cancellation
let controller = new AbortController();

async function* chatCompletions (
  conversation,
  timeout = 30000,
  stream = true,
) {
  let requestSignal;
  try {
    const model = typeof conversation.settings.model === 'string'
      ? conversation.settings.model
      : conversation.settings.model?.id; // TODO fall back to defaultModel

    // Initialize params
    const params = {
      model: model,
      messages: conversation.messages,
      temperature: conversation.settings.temperature,
      top_p: conversation.settings.top_p,
      stream: stream,
      stream_options: {include_usage: true },
    };

    Object.assign(params, reasoningParams(model, conversation.settings));

    // Function tools run by the caller (e.g. the Meta chat's local tools, MCP tools
    // and the browser agent's own tools on the plain chat path).
    const functionTools = Array.isArray(conversation.settings?.function_tools)
      ? conversation.settings.function_tools
      : [];

    // Handle tools
    if (conversation.settings?.enable_tools) {
      params.enable_tools = true;
      // A request can ask the gateway for server-side tools (web search, image
      // generation, ...) and carry the caller's function tools in the same turn.
      // Both go into the gateway's `tools` array.
      params.tools = [...(conversation?.settings?.tools || []), ...functionTools];
    } else if (functionTools.length > 0) {
      params.tools = functionTools;
    }
    if (functionTools.length > 0 && conversation.settings.tool_choice) {
      params.tool_choice = conversation.settings.tool_choice;
    }

    if (conversation.settings?.arcana && conversation.settings.arcana.id !== "") {
      params.arcana = conversation.settings.arcana;
      // The gateway only reads `arcana` on a tool request.
      params.enable_tools = true;
    }

    if (dropToolsForReasoning(model, conversation.settings)) {
      delete params.enable_tools;
      delete params.tools;
      delete params.tool_choice;
    }

    // Define openai object to call backend
    const openai = createBackendClient(timeout);

    // Get chat completion response
    requestSignal = controller.signal;
    const streamResponse = await openai.chat.completions.create(
      params, {
      signal: requestSignal,
    });

    if (!stream) {
      const result = streamResponse;
      console.error("Error:", result);
      return result;
    }

    let answer = ""
    let completed = false
    for await (const chunk of streamResponse) {
      if (chunk?.object == "error") {
        console.error(chunk)
          const err = new Error(chunk?.message || "Unknown error");
          err.type = chunk?.type;
          err.status = chunk?.status || chunk?.code;
          err.code = chunk?.code || chunk?.status;
          throw err;
      }
      try {
        // `stream_options.include_usage` makes the backend close the stream with a
        // usage-only chunk that carries no choices. It must still be yielded, or
        // the turn loses its token counts and every such chunk logs a warning.
        const choice = chunk?.choices?.[0];
        if (!completed) {
          answer += choice?.delta?.content || ""
          // yield (chunk.choices[0].delta)
          yield chunk
        } else {
          yield chunk;
          return {
            answer, 
            usage: chunk?.usage || null
          };
        }
        if (choice?.finish_reason === 'stop') {
          completed = true
        }
      }
      catch (err) {
        console.warn("Warning: ", err)
        console.log(chunk)
        // TODO forward exact error
      }
    }
  } catch (error) {
    // Handle an abort at the top level. `fetchClient` reports an abort before
    // the response headers as `APIUserAbortError`, a named error of its own;
    // both must end the stream quietly or a stopped team turn would throw and
    // leave its message spinning forever.
    if (
      error?.name === "AbortError" ||
      error?.name === "APIUserAbortError" ||
      requestSignal?.aborted
    ) {
      return null;
    }
    throw error; // Propagate other errorsrs
  }
}

// Other running requests (the agent loop) that the abort button should stop too
const abortListeners = new Set();
export function onAbortRequest(listener) {
  abortListeners.add(listener);
  return () => abortListeners.delete(listener);
}

function abortRequest() {
  abortListeners.forEach((listener) => listener());
  if (controller) {
    controller.abort(); // stops the stream/fetch
  }
  controller = new AbortController();
}

export { chatCompletions, abortRequest };
