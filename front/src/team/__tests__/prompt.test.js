import { describe, expect, it } from "vitest";

import { catalogueFor } from "../catalogue";
import {
  buildChairPayload,
  buildFollowUpPayload,
  buildParticipantPayload,
  buildReplySuggestionPayload,
  clampTeamMaxTurns,
  isPassAnswer,
  parseChairDecision,
  parseFollowUpSuggestions,
  parseTeamMention,
  parseTeamSuggestions,
  teamMessageForModel,
  participantSummary,
  stripSpeakerPrefix,
  teamRosterLine,
} from "../prompt";

const member = (slug, name, prompt = `# ${name}\n\nDoes ${name} things.`) => ({
  id: slug,
  workspaceId: "w1",
  slug,
  name,
  prompt,
  enabled: true,
  createdAt: 0,
  lastModified: 0,
});

const team = [
  member("note-taker", "Note-taker"),
  member("analyst", "Analyst"),
];

const messages = [
  { role: "user", content: [{ type: "text", text: "What does run 3 show?" }] },
  {
    role: "assistant",
    content: [{ type: "text", text: "It shows an effect." }],
    meta: { teamParticipant: { name: "Analyst", slug: "analyst" } },
  },
  { role: "assistant", content: [{ type: "text", text: "Protocol." }] },
  { role: "user", content: [{ type: "text", text: "" }] },
];

describe("team prompts", () => {
  it("treats an empty or PASS answer as silence", () => {
    expect(isPassAnswer("PASS")).toBe(true);
    expect(isPassAnswer("pass.")).toBe(true);
    expect(isPassAnswer("  ")).toBe(true);
    expect(isPassAnswer("Yes, but the control is missing.")).toBe(false);
  });

  it("summarises a member by its first prose line", () => {
    expect(participantSummary(member("analyst", "Analyst"))).toBe(
      "Analyst (Does Analyst things.)",
    );
  });

  it("uses the member profile as the system prompt without shared room rules", () => {
    const payload = buildParticipantPayload({
      participant: team[0],
      team,
      messages,
      answered: ["Analyst"],
      fileIndex: ["/data/run3.csv"],
      model: "m1",
      settings: { temperature: 0.2 },
    });

    const system = payload.messages[0];
    expect(system.role).toBe("system");
    expect(system.content).toContain("# Note-taker");
    // The shared room-rules block is gone, including other-member summaries,
    // round notes, speaker-label instructions and the workspace index.
    expect(system.content).not.toContain("Other members in this room:");
    expect(system.content).not.toContain("Analyst already answered in this round");
    expect(system.content).not.toContain("The transcript labels speakers");
    expect(system.content).not.toContain("/data/run3.csv");
    // Minimal protocol survives: a single PASS line and the language.
    expect(system.content).toContain("answer exactly PASS");
    expect(system.content).toContain("Answer in English");

    // Teammates' answers carry their name, the empty user placeholder is dropped.
    const history = payload.messages.slice(1);
    expect(history).toHaveLength(3);
    expect(history.map((message) => message.content)).toEqual([
      "What does run 3 show?",
      "[Analyst] It shows an effect.",
      "Protocol.",
    ]);
    expect(payload.settings.function_tools.map((tool) => tool.function.name)).toEqual([
      "list_files",
      "read_file",
      "search_files",
    ]);
  });

  it("sends the catalogue character profile verbatim as the system prompt", () => {
    for (const language of ["en", "de"]) {
      const yoda = catalogueFor(language).find((entry) => entry.id === "yoda");
      const payload = buildParticipantPayload({
        participant: { ...yoda, slug: "yoda", workspaceId: "w1", saying: yoda.saying },
        team: [],
        messages,
        language,
      });
      const system = payload.messages[0].content;
      expect(system.startsWith(yoda.prompt)).toBe(true);
      expect(system).toContain(
        language === "de"
          ? "## Stimme — unverwechselbar"
          : "## Voice — unmistakable",
      );
      expect(system).toContain("Voice and traits — final check");
      expect(system).toContain(
        language === "de" ? "JEDER Satz folgt YodAs Syntax" : "EVERY sentence must use Yoda's syntax",
      );
      expect(system).not.toContain("Other members in this room");
      expect(system).not.toContain("How this room works");
    }
  });

  it("tells the member which language to answer in", () => {
    const english = buildParticipantPayload({
      participant: team[0],
      team,
      messages,
      language: "en",
    });
    expect(english.messages[0].content).toContain("Answer in English");

    const german = buildParticipantPayload({
      participant: team[0],
      team,
      messages,
      language: "de",
    });
    expect(german.messages[0].content).toContain("Antworte auf Deutsch");
  });

  it("adds the stimulus as a user line without touching the transcript", () => {
    const stimulus = buildParticipantPayload({
      participant: team[0],
      team,
      messages,
      language: "en",
      stimulus: true,
    });
    expect(stimulus.messages.at(-1)).toEqual({
      role: "user",
      content: expect.stringContaining("They ask the team to respond"),
    });
    // Four transcript messages in, seven out with the stimulus; nothing else changed.
    const plain = buildParticipantPayload({
      participant: team[0],
      team,
      messages,
      language: "en",
    });
    expect(stimulus.messages.length).toBe(plain.messages.length + 1);
    expect(messages.some((message) => message.role === "user" && message.content[0].text === "")).toBe(true);

    const chair = buildChairPayload({
      team,
      messages,
      model: "m1",
      stimulus: true,
    });
    expect(chair.messages[1].content).toContain("react to the state of the conversation");
    expect(
      buildChairPayload({ team, messages, model: "m1" }).messages[1].content,
    ).not.toContain("react to the state");
  });

  it("formats a team answer as labeled context for the chat model", () => {
    expect(
      teamMessageForModel({
        role: "assistant",
        content: [{ type: "text", text: "[Analyst] The effect is medium." }],
        meta: { teamParticipant: { name: "Analyst" } },
      }),
    ).toBe("[Team member: Analyst]\nThe effect is medium.");
    expect(
      teamMessageForModel({
        content: [{ type: "text", text: "" }],
        meta: {
          teamParticipant: { name: "Writer" },
          teamSuggestions: ["Check run 4", "Plot residuals"],
        },
      }),
    ).toBe(
      "[Team member: Writer]\nSuggested replies:\n- Check run 4\n- Plot residuals",
    );
    expect(
      teamMessageForModel({ content: [{ type: "text", text: "" }] }),
    ).toBe("");
  });

  it("strips a speaker label the model mirrored from the history", () => {
    expect(stripSpeakerPrefix("[Ada Lovelace] Guten Tag.", "Ada Lovelace")).toBe(
      "Guten Tag.",
    );
    expect(stripSpeakerPrefix("Ada Lovelace: Guten Tag.", "Ada Lovelace")).toBe(
      "Guten Tag.",
    );
    expect(
      stripSpeakerPrefix("**Ada Lovelace:** Guten Tag.", "Ada Lovelace"),
    ).toBe("Guten Tag.");
    // Someone else's name or a normal opening is left alone.
    expect(stripSpeakerPrefix("[Timo] Hallo.", "Ada Lovelace")).toBe(
      "[Timo] Hallo.",
    );
    expect(stripSpeakerPrefix("Guten Tag.", "Ada Lovelace")).toBe("Guten Tag.");
  });

  it("tells the assistant who else is in the room", () => {
    const line = teamRosterLine(team);
    expect(line).toContain("The workspace's AI team — agents as participants, not you:");
    expect(line).toContain("Note-taker");
    expect(line).toContain("You are the chat assistant");
    expect(line).toContain("never adopt their name or voice");
    expect(teamRosterLine([])).toBe("");
  });

  it("clamps the round cap to 1-6", () => {
    expect(clampTeamMaxTurns(undefined)).toBe(6);
    expect(clampTeamMaxTurns(3)).toBe(3);
    expect(clampTeamMaxTurns(0)).toBe(1);
    expect(clampTeamMaxTurns(99)).toBe(6);
    expect(clampTeamMaxTurns("4")).toBe(4);
    expect(clampTeamMaxTurns(2.6)).toBe(3);

    const chair = buildChairPayload({
      team,
      messages,
      model: "m1",
      maxTurns: 2,
    });
    expect(chair.messages[1].content).toContain("Maximum turns in a round: 2");
  });

  it("reads @name and @slug mentions from the user's message", () => {
    expect(parseTeamMention("Please @Analyst look", team)?.slug).toBe("analyst");
    expect(parseTeamMention("@note-taker record this", team)?.slug).toBe(
      "note-taker",
    );
    expect(parseTeamMention("ask @Designer", team)).toBeNull();
    // A longer name wins over a prefix of it.
    const long = [
      member("writer", "Writer"),
      member("data", "Data reviewer"),
      member("data-reviewer", "Data reviewer"),
    ];
    expect(parseTeamMention("ask @Data reviewer", long)?.slug).toBe("data");
    expect(parseTeamMention("ask @Analysts please", team)).toBeNull();
  });

  it("gives the chair the members and the round so far", () => {
    const payload = buildChairPayload({
      team,
      messages,
      answered: [{ name: "Note-taker", excerpt: "Protocol recorded." }],
      model: "m1",
    });
    const text = payload.messages.map((message) => message.content).join("\n");
    expect(text).toContain("note-taker, analyst");
    expect(text).toContain("- note-taker: Note-taker — Does Note-taker things.");
    expect(text).toContain("Already answered in this round: Note-taker");
    expect(text).toContain("Round notes:");
    expect(text).toContain("Note-taker: Protocol recorded.");
    expect(text).toContain('"next":"<slug>"');
    // Follow-up prompts are generated from the last speaker's profile, not the chair.
    expect(text).not.toContain('"suggestions"');
  });

  it("adds the round's paradigm instructions to member and chair prompts", () => {
    for (const paradigm of ["relay", "report", "debate"]) {
      const memberPayload = buildParticipantPayload({
        participant: team[0],
        team,
        messages,
        paradigm,
      });
      expect(memberPayload.messages[0].content).toContain(
        paradigm === "relay"
          ? "Relay round:"
          : paradigm === "report"
            ? "Independent report round:"
            : "Debate round:",
      );
    }
    expect(
      buildParticipantPayload({
        participant: team[0],
        team,
        messages,
        paradigm: "memory",
      }).messages[0].content,
    ).not.toContain("Relay round:");

    expect(
      buildChairPayload({ team, messages, model: "m1", paradigm: "debate" })
        .messages[0].content,
    ).toContain("This is a debate round: alternate speakers.");
    expect(
      buildChairPayload({ team, messages, model: "m1", paradigm: "relay" })
        .messages[0].content,
    ).toContain("This is a relay round:");
    expect(
      buildChairPayload({ team, messages, model: "m1", paradigm: "memory" })
        .messages[0].content,
    ).not.toContain("This is a relay round:");
  });

  it("reads the chair's decision from plain, fenced or noisy JSON", () => {
    expect(parseChairDecision('{"next":"analyst"}', ["note-taker", "analyst"]))
      .toEqual({ next: "analyst", reason: undefined });
    expect(
      parseChairDecision(
        '{"next":"stop","suggestions":["Check run 4","Plot the residuals"]}',
        ["analyst"],
      ),
    ).toEqual({
      next: "stop",
      suggestions: ["Check run 4", "Plot the residuals"],
    });
    expect(
      parseChairDecision(
        'Sure.\n```json\n{"next":"note-taker","reason":"records"}\n```',
        ["note-taker", "analyst"],
      ),
    ).toEqual({ next: "note-taker", reason: "records" });
    expect(parseChairDecision("next: analyst", ["analyst"])).toEqual({
      next: "stop",
    });
    expect(parseChairDecision('{"next":"user"}', ["analyst"])).toEqual({
      next: "user",
    });
    expect(parseChairDecision('{"next":"ghost"}', ["analyst"])).toEqual({
      next: "stop",
    });
  });

  it("builds a character-specific reply suggestion request", () => {
    const payload = buildReplySuggestionPayload({
      participant: team[1],
      team,
      messages,
      fileIndex: ["/data/run3.csv"],
      model: "m1",
      language: "de",
    });
    const system = payload.messages[0].content;
    expect(system).toContain("# Analyst");
    expect(system).toContain("Do not write the next assistant answer");
    expect(system).toContain('"suggestions"');
    expect(system).toContain("Antworte auf Deutsch");
    expect(system).toContain("/data/run3.csv");
    expect(system).toContain("specialty");
    expect(system).toContain("Your profile's specialty:");
    expect(system).toContain("Do not offer generic follow-ups");
    expect(system).toContain("Other teammates have different specialities:");
    expect(system).toContain("- Note-taker: Does Note-taker things.");
    expect(payload.messages[1].content).toContain("What does run 3 show?");

    const voicedParticipant = member(
      "analyst",
      "Analyst",
      "# Analyst\n\nDoes Analyst things.\n\n## Voice\n- Measured and qualification-rich: \"On this evidence...\".\n- Traits: calm and sceptical.\n## Proposing replies from your seat\nAsk for the comparison.",
    );
    const voicedPayload = buildReplySuggestionPayload({
      participant: voicedParticipant,
      team: [voicedParticipant, team[0]],
      messages,
      model: "m1",
      language: "en",
    });
    const voicedSystem = voicedPayload.messages[0].content;
    expect(voicedSystem).toContain("Your voice, manner and unique traits");
    expect(voicedSystem).toContain("Measured and qualification-rich");
    expect(voicedSystem).toContain("Traits: calm and sceptical.");
    expect(voicedSystem).toContain("sounds as if Analyst were asking it out loud");
    expect(voicedSystem).toContain("avoid neutral assistant phrasing");

    const otherPayload = buildReplySuggestionPayload({
      participant: team[0],
      team,
      messages,
      model: "m1",
      language: "de",
    });
    const otherSystem = otherPayload.messages[0].content;
    expect(otherSystem).toContain("# Note-taker");
    expect(otherSystem).toContain("Your profile's specialty: Does Note-taker things.");
    expect(otherSystem).not.toEqual(system);
  });

  it("builds and parses follow-up prompts the user can click", () => {
    const payload = buildFollowUpPayload({
      messages,
      model: "m1",
      language: "de",
    });
    expect(payload.messages[0].content).toContain('"suggestions"');
    expect(payload.messages[0].content).toContain("Antworte auf Deutsch");
    expect(payload.messages[1].content).toContain("What does run 3 show?");

    const characterPayload = buildFollowUpPayload({
      messages,
      model: "m1",
      language: "de",
      participant: team[1],
      team,
    });
    expect(characterPayload.messages[0].content).toContain("# Analyst");
    expect(characterPayload.messages[0].content).toContain(
      "Your profile's specialty:",
    );
    expect(characterPayload.messages[0].content).toContain(
      "Do not offer generic follow-ups",
    );

    expect(
      parseFollowUpSuggestions(
        '```json\n{"suggestions":["Check run 4","Check run 4"," Plot the residuals "]}\n```',
      ),
    ).toEqual(["Check run 4", "Plot the residuals"]);
    expect(parseFollowUpSuggestions('["One", "Two", "Three", "Four"]')).toEqual([
      "One",
      "Two",
      "Three",
    ]);
    expect(parseFollowUpSuggestions("not json")).toEqual([]);
  });

  it("reads suggestions from an object, an array or a fence", () => {
    const candidate = {
      name: "Data reviewer",
      why: "run3.csv is unreviewed",
      prompt: "# Data reviewer\n\nChecks data.",
    };
    expect(
      parseTeamSuggestions(JSON.stringify({ candidates: [candidate] })),
    ).toEqual([candidate]);
    expect(parseTeamSuggestions(JSON.stringify([candidate]))).toEqual([candidate]);
    expect(
      parseTeamSuggestions(`\`\`\`json\n{"candidates":[${JSON.stringify(candidate)}]}\n\`\`\``),
    ).toEqual([candidate]);
    // Incomplete candidates are dropped rather than written as empty files.
    expect(
      parseTeamSuggestions(
        JSON.stringify({ candidates: [{ name: "No prompt" }, candidate] }),
      ),
    ).toEqual([candidate]);
    expect(parseTeamSuggestions("not json")).toEqual([]);
  });
});
