import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  chatCompletions: vi.fn(),
  abortRequest: vi.fn(),
  onAbortRequest: vi.fn(() => () => {}),
  getWorkspace: vi.fn(),
  listEnabled: vi.fn(),
  openTeamWorkspace: vi.fn(),
  listWorkspaceIndex: vi.fn(),
  chatLinks: [],
}));

vi.mock("react-redux", () => ({
  useSelector: (selector) => selector({}),
}));

vi.mock("../../Redux/reducers/userSettingsReducer", () => ({
  selectTimeout: () => 300000,
}));

vi.mock("react-i18next", () => {
  const t = (key) => key;
  return {
    useTranslation: () => ({
      t,
      i18n: { language: "en", t },
    }),
  };
});

vi.mock("../../apis/chatCompletions", () => ({
  chatCompletions: (...args) => mocks.chatCompletions(...args),
  abortRequest: (...args) => mocks.abortRequest(...args),
  onAbortRequest: (...args) => mocks.onAbortRequest(...args),
}));

vi.mock("../../db/workspaceDb", () => ({
  getWorkspace: (...args) => mocks.getWorkspace(...args),
  listEnabledTeamParticipants: (...args) => mocks.listEnabled(...args),
  useChatWorkspaces: () => mocks.chatLinks,
}));

const toastMocks = vi.hoisted(() => ({
  notifySuccess: vi.fn(),
  notifyError: vi.fn(),
}));

vi.mock("../../hooks/useToast", () => ({
  useToast: () => toastMocks,
}));

vi.mock("../../team/workspaceAccess", () => ({
  openTeamWorkspace: (...args) => mocks.openTeamWorkspace(...args),
  listWorkspaceIndex: (...args) => mocks.listWorkspaceIndex(...args),
}));

import {
  TEAM_CONSULTATION_EVENT,
  TEAM_DIRECT_EVENT,
  TEAM_MEMBER_RUN_EVENT,
  TEAM_MEMBER_SUGGEST_EVENT,
  TEAM_STOP_EVENT,
  useTeamRound,
} from "../useTeamRound";

const member = (slug, name) => ({
  id: slug,
  workspaceId: "w1",
  slug,
  name,
  prompt: `# ${name}\n\n${name} looks at the workspace.`,
  enabled: true,
});

const makeState = (settings = {}, messages = null) => ({
  id: "c1",
  settings: {
    model: { id: "m1" },
    temperature: 0.2,
    ...settings,
  },
  messages: messages ?? [
    { role: "user", content: [{ type: "text", text: "What does run 3 show?" }] },
    { role: "assistant", content: [{ type: "text", text: "It shows an effect." }] },
    { role: "user", content: [{ type: "text", text: "" }] },
  ],
});

const makeSetter = (initial) => {
  let state = initial;
  const setLocalState = vi.fn((updater) => {
    state =
      typeof updater === "function" ? updater(state) : { ...state, ...updater };
  });
  return { getState: () => state, setLocalState };
};

let testMaxTurns = 6;
let testWorkspaceEnabled = true;
let testWorkspaceSuggestReplies = true;
let testParadigm = "memory";

const scriptChat = ({
  chair = [],
  answers = {},
  followUps = [],
  replySuggestions = [],
}) => {
  const calls = [];
  mocks.chatCompletions.mockImplementation((payload) => {
    calls.push(payload);
    if (Array.isArray(payload.settings?.function_tools)) {
      const system = String(payload.messages?.[0]?.content || "");
      const name = /^#\s+(.+)/.exec(system)?.[1];
      const match = Object.entries(answers).find(
        ([key]) => key === name || system.includes(`You are ${key},`),
      );
      const text = match
        ? match[1]
        : name
          ? `${name} has a finding.`
          : "A finding.";
      return (async function* () {
        yield { choices: [{ delta: { content: text } }] };
      })();
    }
    const system = String(payload.messages?.[0]?.content || "");
    if (system.includes("Do not write the next assistant answer")) {
      return (async function* () {
        yield {
          choices: [
            {
              delta: {
                content: JSON.stringify({ suggestions: replySuggestions }),
              },
            },
          ],
        };
      })();
    }
    if (system.includes("You just answered")) {
      return (async function* () {
        yield {
          choices: [
            {
              delta: {
                content: JSON.stringify({ suggestions: followUps }),
              },
            },
          ],
        };
      })();
    }
    const next = chair.shift() ?? "stop";
    const decision =
      typeof next === "string" ? { next, reason: "because" } : next;
    return (async function* () {
      yield { choices: [{ delta: { content: JSON.stringify(decision) } }] };
    })();
  });
  return calls;
};

const setup = (members, state = makeState()) => {
  mocks.chatLinks.splice(0, mocks.chatLinks.length, {
    workspaceId: "w1",
    conversationId: "c1",
  });
  mocks.listEnabled.mockResolvedValue(members);
  mocks.getWorkspace.mockImplementation(async (id) => ({
    id,
    teamEnabled: testWorkspaceEnabled,
    teamSuggestReplies: testWorkspaceSuggestReplies,
    teamLanguage: "en",
    teamMaxTurns: testMaxTurns,
    teamDiscussionParadigm: testParadigm,
  }));
  mocks.openTeamWorkspace.mockImplementation(async (workspaceId) => ({
    workspaceId,
    vfs: {
      readdir: async () => [],
      readFile: async () => new Uint8Array(),
    },
    close: vi.fn(),
  }));
  mocks.listWorkspaceIndex.mockResolvedValue([]);
  const setter = makeSetter(state);
  const hook = renderHook(() => {
    const api = useTeamRound({
      conversationId: "c1",
      localState: state,
      setLocalState: setter.setLocalState,
    });
    return api;
  });
  return { ...hook, ...setter };
};

const memberTexts = (state) =>
  state.messages
    .filter((message) => message?.meta?.teamParticipant)
    .map((message) => message.meta.teamParticipant.name);

describe("useTeamRound dynamics in virtual groups", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    toastMocks.notifySuccess.mockClear();
    testMaxTurns = 6;
    testWorkspaceEnabled = true;
    testWorkspaceSuggestReplies = true;
    testParadigm = "memory";
    mocks.chatLinks.length = 0;
  });

  it("runs a science group in chair order, feeds each answer forward and stores follow-ups", async () => {
    const members = [
      member("note-taker", "Note-taker"),
      member("analyst", "Analyst"),
      member("reviewer", "Reviewer"),
    ];
    const calls = scriptChat({
      chair: [
        { next: "analyst", reason: "reads the data" },
        { next: "reviewer", reason: "checks the claim" },
        { next: "stop", reason: "answered" },
      ],
      answers: {
        Analyst: "The effect is medium.",
        Reviewer: "The control is missing.",
      },
      followUps: ["Run a control", "Plot the residuals"],
    });
    const { result, getState } = setup(members);

    await act(async () => {
      await result.current.runNow();
    });

    const state = getState();
    expect(memberTexts(state)).toEqual(["Analyst", "Reviewer"]);
    const teamMessages = state.messages.filter(
      (message) => message?.meta?.teamParticipant,
    );
    expect(teamMessages[0].content[0].text).toBe("The effect is medium.");
    expect(
      teamMessages[0].meta.agent?.[0]?.content?.[0]?.text,
    ).toBe("The effect is medium.");
    expect(teamMessages[1].content[0].text).toBe("The control is missing.");
    expect(teamMessages[1].meta.teamSuggestions).toEqual([
      "Run a control",
      "Plot the residuals",
    ]);
    expect(teamMessages[0].meta.teamRoundId).toBe(
      teamMessages[1].meta.teamRoundId,
    );

    const chairCalls = calls.filter((call) =>
      String(call.messages?.[0]?.content || "").startsWith(
        "You chair a small AI team",
      ),
    );
    expect(chairCalls).toHaveLength(3);
    expect(chairCalls[0].messages[0].content).toContain(
      "- analyst: Analyst — Analyst looks at the workspace.",
    );

    const memberCalls = calls.filter((call) =>
      Array.isArray(call.settings?.function_tools),
    );
    expect(memberCalls).toHaveLength(2);
    const toolNames = memberCalls[0].settings.function_tools.map(
      (tool) => tool.function.name,
    );
    expect(toolNames).toEqual(
      expect.arrayContaining(["read", "write", "ls", "find", "list_files"]),
    );
    expect(() => JSON.stringify(memberCalls[0])).not.toThrow();
    const second = memberCalls[1].messages;
    expect(second[0].content).not.toContain(
      "Analyst already answered in this round",
    );
    expect(second[0].content).not.toContain("Other members in this room:");
    expect(second.map((message) => message.content).join("\n")).toContain(
      "[Analyst] The effect is medium.",
    );
    expect(
      calls.some((call) =>
        String(call.messages?.[0]?.content || "").startsWith(
          "You are Note-taker",
        ),
      ),
    ).toBe(false);
  });

  it("runs independent reports without a chair call or cross-answer visibility", async () => {
    testParadigm = "report";
    const members = [
      member("analyst", "Analyst"),
      member("reviewer", "Reviewer"),
    ];
    const calls = scriptChat({
      answers: {
        Analyst: "Analyst report: the effect is medium.",
        Reviewer: "Reviewer report: the control is missing.",
      },
      followUps: ["Compare both reports"],
    });
    const { result, getState } = setup(members);

    await act(async () => {
      await result.current.runNow();
    });

    expect(memberTexts(getState())).toEqual(["Analyst", "Reviewer"]);
    const memberCalls = calls.filter((call) =>
      Array.isArray(call.settings?.function_tools),
    );
    expect(memberCalls).toHaveLength(2);
    expect(
      calls.some((call) =>
        String(call.messages?.[0]?.content || "").startsWith(
          "You chair a small AI team",
        ),
      ),
    ).toBe(false);
    expect(memberCalls[0].messages[0].content).toContain(
      "Independent report round:",
    );
    expect(
      memberCalls[1].messages.map((message) => message.content).join("\n"),
    ).not.toContain("Analyst report: the effect is medium.");
  });

  it("runs a relay chain where each member sees only the previous answer", async () => {
    testParadigm = "relay";
    testMaxTurns = 3;
    const members = [
      member("analyst", "Analyst"),
      member("reviewer", "Reviewer"),
      member("writer", "Writer"),
    ];
    const calls = scriptChat({
      chair: [
        { next: "analyst", reason: "start" },
        { next: "reviewer", reason: "check" },
        { next: "writer", reason: "write" },
        { next: "stop", reason: "done" },
      ],
      answers: {
        Analyst: "First chain answer.",
        Reviewer: "Second chain answer.",
        Writer: "Third chain answer.",
      },
    });
    const { result, getState } = setup(members);

    await act(async () => {
      await result.current.runNow();
    });

    expect(memberTexts(getState())).toEqual([
      "Analyst",
      "Reviewer",
      "Writer",
    ]);
    const memberCalls = calls.filter((call) =>
      Array.isArray(call.settings?.function_tools),
    );
    expect(memberCalls).toHaveLength(3);
    expect(memberCalls[0].messages[0].content).toContain("Relay round:");
    expect(
      memberCalls[1].messages.map((message) => message.content).join("\n"),
    ).toContain("[Analyst] First chain answer.");
    const writerHistory = memberCalls[2].messages
      .map((message) => message.content)
      .join("\n");
    expect(writerHistory).toContain("[Reviewer] Second chain answer.");
    expect(writerHistory).not.toContain("[Analyst] First chain answer.");
  });

  it("forces alternating speakers in a debate round", async () => {
    testParadigm = "debate";
    const members = [
      member("analyst", "Analyst"),
      member("reviewer", "Reviewer"),
    ];
    const calls = scriptChat({
      chair: [
        { next: "analyst", reason: "opens" },
        { next: "analyst", reason: "wrong pick" },
        { next: "stop", reason: "done" },
      ],
      answers: {
        Analyst: "Analyst defends the claim.",
        Reviewer: "Reviewer challenges the claim.",
      },
    });
    const { result, getState } = setup(members);

    await act(async () => {
      await result.current.runNow();
    });

    expect(memberTexts(getState())).toEqual(["Analyst", "Reviewer"]);
    const memberCalls = calls.filter((call) =>
      Array.isArray(call.settings?.function_tools),
    );
    expect(memberCalls[1].messages[0].content).toContain("Debate round:");
    expect(
      calls.find(
        (call) => String(call.messages?.[0]?.content || "").startsWith("You chair"),
      )?.messages[0].content,
    ).toContain("This is a debate round: alternate speakers.");
  });

  it("drops a PASS bubble and removes that member from the chair's choices", async () => {
    const members = [
      member("designer", "Designer"),
      member("writer", "Writer"),
    ];
    const calls = scriptChat({
      chair: [
        { next: "writer", reason: "draft first" },
        { next: "designer", reason: "visualise it" },
        { next: "stop", reason: "done", suggestions: ["Refine the colours"] },
      ],
      answers: {
        Writer: "PASS",
        Designer: "```html\n<div>chart</div>\n```",
      },
    });
    const { result, getState } = setup(members);

    await act(async () => {
      await result.current.runNow();
    });

    const state = getState();
    expect(memberTexts(state)).toEqual(["Designer"]);
    expect(state.messages.some((message) => /PASS/.test(JSON.stringify(message)))).toBe(false);
    expect(toastMocks.notifySuccess).toHaveBeenCalledWith(
      "team.skipped_pass",
      5000,
    );

    const chairCalls = calls.filter((call) =>
      String(call.messages?.[0]?.content || "").startsWith(
        "You chair a small AI team",
      ),
    );
    expect(chairCalls).toHaveLength(3);
    expect(chairCalls[1].messages[0].content).toContain("designer");
    expect(chairCalls[1].messages[0].content).not.toContain("writer");
  });

  it("routes a direct @mention to that member without a chair pick, then adds fallback follow-ups", async () => {
    testMaxTurns = 1;
    const members = [
      member("analyst", "Analyst"),
      member("reviewer", "Reviewer"),
    ];
    const calls = scriptChat({
      answers: { Analyst: "Analyst is on it." },
      followUps: ["Compare with run 2"],
    });
    const state = makeState(
      {},
      [
        {
          role: "user",
          content: [{ type: "text", text: "Please @Analyst check run 3" }],
        },
        { role: "user", content: [{ type: "text", text: "" }] },
      ],
    );
    const { getState } = setup(members, state);

    await act(async () => {
      window.dispatchEvent(new Event(TEAM_DIRECT_EVENT));
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    await waitFor(() => expect(memberTexts(getState())).toEqual(["Analyst"]));

    const stateAfter = getState();
    const answer = stateAfter.messages.find(
      (message) => message?.meta?.teamParticipant,
    );
    expect(answer.content[0].text).toBe("Analyst is on it.");
    expect(answer.meta.teamSuggestions).toEqual(["Compare with run 2"]);
    expect(
      calls.filter((call) => !Array.isArray(call.settings?.function_tools)),
    ).toHaveLength(1); // the follow-up call, no chair pick
    expect(
      calls.some((call) =>
        String(call.messages?.[0]?.content || "").startsWith(
          "You chair a small AI team",
        ),
      ),
    ).toBe(false);
  });

  it("runs exactly one member from the play button and asks for follow-ups", async () => {
    const members = [
      member("analyst", "Analyst"),
      member("designer", "Designer"),
    ];
    const calls = scriptChat({
      answers: { Designer: "```html\n<section>layout</section>\n```" },
      followUps: ["Save this to the workspace"],
    });
    const { getState } = setup(members);

    await act(async () => {
      window.dispatchEvent(
        new CustomEvent(TEAM_MEMBER_RUN_EVENT, {
          detail: { slug: "designer" },
        }),
      );
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    await waitFor(() => expect(memberTexts(getState())).toEqual(["Designer"]));

    const state = getState();
    const answer = state.messages.find(
      (message) => message?.meta?.teamParticipant,
    );
    expect(answer.meta.teamSuggestions).toEqual(["Save this to the workspace"]);
    const memberCalls = calls.filter((call) =>
      Array.isArray(call.settings?.function_tools),
    );
    expect(memberCalls).toHaveLength(1);
    expect(memberCalls[0].messages[0].content).toContain("# Designer");
    expect(
      calls.some((call) =>
        String(call.messages?.[0]?.content || "").startsWith(
          "You chair a small AI team",
        ),
      ),
    ).toBe(false);
  });

  it("respects the turn cap and still suggests follow-ups", async () => {
    testMaxTurns = 2;
    const members = [
      member("note-taker", "Note-taker"),
      member("analyst", "Analyst"),
      member("reviewer", "Reviewer"),
    ];
    const calls = scriptChat({
      chair: [
        { next: "analyst", reason: "reads data" },
        { next: "reviewer", reason: "checks it" },
      ],
      answers: {
        Analyst: "Effect is medium.",
        Reviewer: "Control missing.",
      },
      followUps: ["Add the control"],
    });
    const { result, getState } = setup(members);

    await act(async () => {
      await result.current.runNow();
    });

    expect(memberTexts(getState())).toEqual(["Analyst", "Reviewer"]);
    const state = getState();
    const answers = state.messages.filter(
      (message) => message?.meta?.teamParticipant,
    );
    expect(answers.at(-1).meta.teamSuggestions).toEqual(["Add the control"]);
    expect(
      calls.some((call) => String(call.messages?.[0]?.content || "").startsWith("# Note-taker")),
    ).toBe(false);
  });

  it("starts automatically only while Team active, and the chair can keep the team silent", async () => {
    const members = [member("analyst", "Analyst"), member("reviewer", "Reviewer")];
    const state = makeState(
      {},
      [
        { role: "user", content: [{ type: "text", text: "Thanks!" }] },
        { role: "assistant", content: [{ type: "text", text: "You're welcome." }] },
        { role: "user", content: [{ type: "text", text: "" }] },
      ],
    );

    testWorkspaceEnabled = false;
    scriptChat({ chair: [], answers: {} });
    const paused = setup(members, state);
    await act(async () => {
      window.dispatchEvent(new Event("chatai:message-complete"));
      await new Promise((resolve) => setTimeout(resolve, 30));
    });
    expect(memberTexts(paused.getState())).toEqual([]);
    expect(mocks.chatCompletions).not.toHaveBeenCalled();

    testWorkspaceEnabled = true;
    const calls = scriptChat({
      chair: [{ next: "stop", reason: "small talk does not need the team" }],
      answers: {},
    });
    const active = setup(members, state);
    await act(async () => {
      window.dispatchEvent(new Event("chatai:message-complete"));
    });
    await waitFor(() =>
      expect(
        calls.some((call) =>
          String(call.messages?.[0]?.content || "").startsWith(
            "You chair a small AI team",
          ),
        ),
      ).toBe(true),
    );
    expect(memberTexts(active.getState())).toEqual([]);
  });

  it("lets the assistant hand work to a member with an @mention in its reply", async () => {
    testMaxTurns = 1;
    const members = [member("analyst", "Analyst"), member("writer", "Writer")];
    const calls = scriptChat({
      answers: { Writer: "The report is in /reports/weekly.md." },
      followUps: ["Open the report"],
    });
    const state = makeState(
      {},
      [
        { role: "user", content: [{ type: "text", text: "Please write a report." }] },
        {
          role: "assistant",
          content: [{ type: "text", text: "I will ask @Writer to create the report." }],
        },
        { role: "user", content: [{ type: "text", text: "" }] },
      ],
    );
    const { getState } = setup(members, state);

    await act(async () => {
      window.dispatchEvent(new Event("chatai:message-complete"));
    });
    await waitFor(() => expect(memberTexts(getState())).toEqual(["Writer"]));
    const answer = getState().messages.find((message) => message?.meta?.teamParticipant);
    expect(answer.content[0].text).toBe("The report is in /reports/weekly.md.");
    expect(answer.meta.teamSuggestions).toEqual(["Open the report"]);
    expect(
      calls.some((call) =>
        String(call.messages?.[0]?.content || "").startsWith(
          "You chair a small AI team",
        ),
      ),
    ).toBe(false);
  });

  it("lets one member hand the next turn to a mentioned teammate without the chair", async () => {
    const members = [member("analyst", "Analyst"), member("writer", "Writer")];
    const calls = scriptChat({
      chair: [
        { next: "analyst", reason: "read the data" },
        { next: "stop", reason: "report requested", suggestions: ["Send the report"] },
      ],
      answers: {
        Analyst: "The data are ready. @Writer please make the report.",
        Writer: "The report is ready.",
      },
    });
    const { result, getState } = setup(members);

    await act(async () => {
      await result.current.runNow();
    });

    expect(memberTexts(getState())).toEqual(["Analyst", "Writer"]);
    const chairCalls = calls.filter((call) =>
      String(call.messages?.[0]?.content || "").startsWith(
        "You chair a small AI team",
      ),
    );
    expect(chairCalls).toHaveLength(2);
    const memberCalls = calls.filter((call) =>
      Array.isArray(call.settings?.function_tools),
    );
    expect(memberCalls).toHaveLength(2);
  });

  it("asks one character for reply suggestions and stores them as clickable prompts", async () => {
    const members = [member("analyst", "Analyst"), member("writer", "Writer")];
    const calls = scriptChat({
      replySuggestions: ["Check run 4", "Plot the residuals"],
      answers: {},
    });
    const state = makeState();
    const { getState } = setup(members, state);

    await act(async () => {
      window.dispatchEvent(
        new CustomEvent(TEAM_MEMBER_SUGGEST_EVENT, {
          detail: { slug: "writer" },
        }),
      );
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    await waitFor(() => {
      const suggestion = getState().messages.find(
        (message) => message?.meta?.teamSuggestion,
      );
      expect(suggestion?.meta?.teamSuggestions).toEqual([
        "Check run 4",
        "Plot the residuals",
      ]);
      expect(suggestion?.meta?.teamParticipant?.name).toBe("Writer");
    });
    expect(memberTexts(getState())).toEqual(["Writer"]);
    const suggestionCall = calls.find((call) =>
      String(call.messages?.[0]?.content || "").includes(
        "Do not write the next assistant answer",
      ),
    );
    expect(suggestionCall.messages[0].content).toContain("# Writer");
    expect(suggestionCall.messages[0].content).not.toContain(
      "function_tools",
    );
    expect(suggestionCall.settings.function_tools).toBeUndefined();
  });

  it("honours Stop pressed while the round is still preparing", async () => {
    mocks.chatCompletions.mockReset();
    let release;
    const gate = new Promise((resolve) => {
      release = resolve;
    });
    const members = [member("analyst", "Analyst")];
    const { result, getState } = setup(members);
    mocks.getWorkspace.mockImplementation(async (id) => {
      await gate;
      return { id, teamEnabled: true, teamSuggestReplies: true };
    });

    const run = result.current.runNow();
    result.current.stop();
    release();
    await run;

    expect(mocks.chatCompletions).not.toHaveBeenCalled();
    expect(memberTexts(getState())).toEqual([]);
  });

  it("stops a streaming member when Stop is clicked and clears loading", async () => {
    mocks.chatCompletions.mockReset();
    let releaseAbort;
    const aborted = new Promise((resolve) => {
      releaseAbort = resolve;
    });
    mocks.abortRequest.mockImplementationOnce(() => releaseAbort());
    const calls = [];
    mocks.chatCompletions.mockImplementation((payload) => {
      calls.push(payload);
      if (Array.isArray(payload.settings?.function_tools)) {
        return (async function* () {
          yield { choices: [{ delta: { content: "Partial answer" } }] };
          await aborted;
        })();
      }
      return (async function* () {
        yield {
          choices: [
            {
              delta: {
                content: JSON.stringify({ next: "analyst", reason: "picked" }),
              },
            },
          ],
        };
      })();
    });
    const members = [member("analyst", "Analyst"), member("reviewer", "Reviewer")];
    const { result, getState } = setup(members);

    let run;
    await act(async () => {
      run = result.current.runNow();
    });
    await waitFor(() => expect(memberTexts(getState())).toEqual(["Analyst"]));
    await act(async () => {
      window.dispatchEvent(new Event(TEAM_STOP_EVENT));
      await run;
    });

    const teamMessage = getState().messages.find(
      (message) => message?.meta?.teamParticipant,
    );
    expect(teamMessage.content[0].text).toBe("Partial answer");
    expect(teamMessage.loading).toBe(false);
    const chairCalls = calls.filter((call) =>
      String(call.messages?.[0]?.content || "").startsWith(
        "You chair a small AI team",
      ),
    );
    expect(chairCalls).toHaveLength(1);
    expect(memberTexts(getState())).toEqual(["Analyst"]);
  });

  it("runs a challenge consultation on demand without starting a chair round", async () => {
    const members = [member("analyst", "Analyst"), member("writer", "Writer")];
    const calls = scriptChat({
      answers: {
        "Devil's Advocate":
          "The proposal still assumes a baseline that the transcript never establishes.",
      },
    });
    const { getState } = setup(members, makeState());

    await act(async () => {
      window.dispatchEvent(
        new CustomEvent(TEAM_CONSULTATION_EVENT, {
          detail: { mode: "dissent" },
        }),
      );
      await new Promise((resolve) => setTimeout(resolve, 20));
    });

    await waitFor(() => {
      const message = getState().messages.find(
        (entry) => entry?.meta?.teamConsultation === "dissent",
      );
      expect(message?.content?.[0]?.text).toContain("baseline");
      expect(message?.meta?.teamParticipant?.name).toBe(
        "team.devil_advocate_name",
      );
      expect(message?.meta?.agent?.length).toBeGreaterThan(0);
    });
    expect(
      calls.some((call) =>
        String(call.messages?.[0]?.content || "").startsWith(
          "# Devil's Advocate",
        ) && String(call.messages?.[0]?.content || "").includes("Strongest objection"),
      ),
    ).toBe(true);
    expect(
      calls.some((call) =>
        String(call.messages?.[0]?.content || "").startsWith(
          "You chair a small AI team",
        ),
      ),
    ).toBe(false);
  });

  it("asks another member for a second opinion", async () => {
    const members = [member("analyst", "Analyst"), member("writer", "Writer")];
    const state = makeState(
      {},
      [
        { role: "user", content: [{ type: "text", text: "What should we do?" }] },
        {
          role: "assistant",
          content: [{ type: "text", text: "A first answer." }],
          meta: {
            team: true,
            teamParticipant: { name: "Analyst", slug: "analyst" },
          },
        },
        { role: "user", content: [{ type: "text", text: "" }] },
      ],
    );
    const calls = scriptChat({
      answers: { Writer: "A second view with a different risk." },
    });
    const { getState } = setup(members, state);

    await act(async () => {
      window.dispatchEvent(
        new CustomEvent(TEAM_CONSULTATION_EVENT, {
          detail: { mode: "second-opinion" },
        }),
      );
      await new Promise((resolve) => setTimeout(resolve, 20));
    });

    await waitFor(() => {
      const message = getState().messages.find(
        (entry) => entry?.meta?.teamConsultation === "second-opinion",
      );
      expect(message?.meta?.teamParticipant?.name).toBe("Writer");
      expect(message?.content?.[0]?.text).toContain("second view");
    });
    const call = calls.find((entry) =>
      String(entry.messages?.[0]?.content || "").startsWith("# Writer"),
    );
    expect(call?.messages?.[0]?.content).toContain("Second-opinion instructions");
  });

  it("still lets the manual lightbulb suggest a reply when automatic suggestions are off", async () => {
    testWorkspaceSuggestReplies = false;
    try {
      const members = [member("analyst", "Analyst"), member("writer", "Writer")];
      scriptChat({ replySuggestions: ["Tighten the abstract"], answers: {} });
      const { getState } = setup(members, makeState());

      await act(async () => {
        window.dispatchEvent(
          new CustomEvent(TEAM_MEMBER_SUGGEST_EVENT, {
            detail: { slug: "writer" },
          }),
        );
        await new Promise((resolve) => setTimeout(resolve, 20));
      });
      await waitFor(() => {
        const suggestion = getState().messages.find(
          (message) => message?.meta?.teamSuggestion,
        );
        expect(suggestion?.meta?.teamSuggestions).toEqual([
          "Tighten the abstract",
        ]);
      });
    } finally {
      testWorkspaceSuggestReplies = true;
    }
  });
});
