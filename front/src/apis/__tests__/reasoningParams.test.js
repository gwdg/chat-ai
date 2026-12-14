import { describe, expect, it } from "vitest";
import { reasoningParams } from "../chatCompletions";

describe("reasoningParams", () => {
  it("maps configured reasoning levels for Claude models", () => {
    expect(reasoningParams("claude-fable-5-1", {})).toEqual({
      reasoning_effort: "high",
      chat_template_kwargs: { enable_thinking: true, reasoning_effort: "high" },
    });
  });

  it("uses chat-template flags for internal models", () => {
    expect(reasoningParams("deepseek-v4.1-flash-1017", { reasoning_effort: 0 })).toEqual({
      chat_template_kwargs: { enable_thinking: false },
    });
    expect(reasoningParams("deepseek-v4.1-flash-1017", { reasoning_effort: 2 })).toEqual({
      chat_template_kwargs: { enable_thinking: true, reasoning_effort: "high" },
    });
  });

  it("defaults GLM-5.3 and DeepSeek V4.1 to low", () => {
    // glm-5.3 options: ["low", "high", "max"] -> low is index 0.
    expect(reasoningParams("glm-5.3", {})).toEqual({
      chat_template_kwargs: { reasoning_effort: "low" },
    });
    // deepseek-v4.1-flash-1017 options: ["none", "low", "high", "xhigh", "max"] -> low is index 1.
    expect(reasoningParams("deepseek-v4.1-flash-1017", {})).toEqual({
      chat_template_kwargs: { enable_thinking: true, reasoning_effort: "low" },
    });
  });

  it("returns no parameters for unknown models", () => {
    expect(reasoningParams("not-a-configured-model", {})).toEqual({});
  });

  it("defaults DeepSeek V4.1 1214 and Qwen4 to reasoning off", () => {
    // deepseek-v4.1-flash-1214 options: ["none", "low", "high", "max"]
    expect(reasoningParams("deepseek-v4.1-flash-1214", {})).toEqual({
      chat_template_kwargs: { enable_thinking: false },
    });
    expect(reasoningParams("deepseek-v4.1-flash-1214", { reasoning_effort: 1 })).toEqual({
      chat_template_kwargs: { enable_thinking: true, reasoning_effort: "low" },
    });
    expect(reasoningParams("deepseek-v4.1-flash-1214", { reasoning_effort: 3 })).toEqual({
      chat_template_kwargs: { enable_thinking: true, reasoning_effort: "max" },
    });

    // qwen4-35b-a3b options: ["off", "low", "high", "xhigh"]
    expect(reasoningParams("qwen4-35b-a3b", {})).toEqual({
      chat_template_kwargs: { reasoning_effort: "off" },
    });
    expect(reasoningParams("qwen4-35b-a3b", { reasoning_effort: 1 })).toEqual({
      chat_template_kwargs: { enable_thinking: true, reasoning_effort: "low" },
    });
    expect(reasoningParams("qwen4-35b-a3b", { reasoning_effort: 3 })).toEqual({
      chat_template_kwargs: { enable_thinking: true, reasoning_effort: "xhigh" },
    });
  });
});
