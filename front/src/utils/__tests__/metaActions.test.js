import { afterEach, describe, expect, it } from "vitest";
import {
  getMetaActionProposals,
  stripMetaActionMarkers,
} from "../metaActions";
import { getBrandProfile, setCurrentBrand } from "../../config/brands";

// Most cases exercise module/brand gating, not the level. Run them at Advanced
// so a guide/setting hidden at Beginner does not mask the rule under test.
const proposalsAt = (
  text,
  settings = { experience: { level: "advanced" } },
) => getMetaActionProposals(text, settings);

const originalFeedback = import.meta.env.VITE_MODULE_FEEDBACK;
const originalFeedbackPath = import.meta.env.VITE_FEEDBACK_ENDPOINT;
const originalSync = import.meta.env.VITE_MODULE_SYNC;
const originalArcanas = import.meta.env.VITE_MODULE_ARCANAS;

afterEach(() => {
  const restore = (key, value) => {
    if (value === undefined) delete import.meta.env[key];
    else import.meta.env[key] = value;
  };
  restore("VITE_MODULE_FEEDBACK", originalFeedback);
  restore("VITE_FEEDBACK_ENDPOINT", originalFeedbackPath);
  restore("VITE_MODULE_SYNC", originalSync);
  restore("VITE_MODULE_ARCANAS", originalArcanas);
});

describe("Meta chat action markers", () => {
  it("parses chat, topic, settings, MCP, and memory proposals", () => {
    const text = [
      '[[RENAME_CHAT:{"id":"c1","title":"New title"}]]',
      '[[MOVE_CHAT:{"id":"c2","folderId":"f1"}]]',
      '[[PIN_CHAT:{"id":"c3","pinned":true}]]',
      '[[PIN_TOPIC:{"id":"f1","pinned":false}]]',
      '[[SET_SETTING:{"key":"render_typst","value":true}]]',
      '[[SET_CONVERSATION_SETTING:{"target":"all","key":"temperature","value":0.7}]]',
      '[[MCP_SERVER:{"op":"add","server":"local","target":"all","url":"localhost:9000","enabled":true}]]',
      '[[ADD_MEMORY:{"text":"remember this"}]]',
      '[[DELETE_MEMORY:{"index":1}]]',
    ].join("\n");

    const proposals = proposalsAt(text);
    expect(proposals).toHaveLength(9);
    expect(proposals[0]).toMatchObject({ type: "rename", conversationId: "c1", title: "New title" });
    expect(proposals[1]).toMatchObject({ type: "move", conversationId: "c2", folderId: "f1" });
    expect(proposals[2]).toMatchObject({ type: "pin", conversationId: "c3", pinned: true });
    expect(proposals[3]).toMatchObject({ type: "pin_topic", topicId: "f1", pinned: false });
    expect(proposals[4]).toMatchObject({ type: "setting", key: "render_typst", value: true });
    expect(proposals[5]).toMatchObject({
      type: "conversation_setting",
      scope: "all",
      key: "temperature",
      value: 0.7,
    });
    expect(proposals[6]).toMatchObject({
      type: "mcp_server",
      op: "add",
      url: "localhost:9000",
    });
    expect(proposals[7]).toMatchObject({ type: "add_memory", text: "remember this" });
    expect(proposals[8]).toMatchObject({ type: "delete_memory", index: 1 });
  });

  it("parses and strips workspace memory group proposals", () => {
    const text =
      'Here is the change.\n[[SET_WORKSPACE_SETTING:{"workspaceId":"ws-1","key":"memory_group","value":"Work"}]]';
    expect(getMetaActionProposals(text)).toEqual([
      {
        type: "workspace_setting",
        workspaceId: "ws-1",
        key: "memory_group",
        value: "Work",
      },
    ]);
    expect(stripMetaActionMarkers(text)).toBe("Here is the change.");
    expect(
      getMetaActionProposals(
        '[[SET_WORKSPACE_SETTING:{"workspaceId":"ws-1","key":"memory_group","value":null}]]',
      ),
    ).toEqual([
      {
        type: "workspace_setting",
        workspaceId: "ws-1",
        key: "memory_group",
        value: "default",
      },
    ]);
    expect(
      getMetaActionProposals(
        '[[SET_TOPIC_SETTING:{"topicId":"topic-1","key":"memory_group","value":"Work"}]]',
      ),
    ).toEqual([
      {
        type: "topic_setting",
        topicId: "topic-1",
        key: "memory_group",
        value: "Work",
      },
    ]);
  });

  it("parses global MCP server proposals", () => {
    const proposals = proposalsAt(
      '[[MCP_SERVER:{"op":"add","server":"local","target":"global","name":"Files","url":"localhost:9000"}]]',
    );
    expect(proposals).toEqual([
      {
        type: "mcp_server",
        op: "add",
        scope: "global",
        conversationId: null,
        entryId: "",
        name: "Files",
        url: "localhost:9000",
        enabled: undefined,
        authorization: undefined,
      },
    ]);
  });

  it("carries an OAuth auth mode on an MCP server proposal", () => {
    const proposals = proposalsAt(
      '[[MCP_SERVER:{"op":"add","server":"local","target":"global","name":"Notion","url":"https://mcp.notion.com/mcp","authMode":"oauth"}]]',
    );
    expect(proposals).toEqual([
      expect.objectContaining({
        type: "mcp_server",
        op: "add",
        scope: "global",
        name: "Notion",
        authMode: "oauth",
      }),
    ]);
  });

  it("carries MCP server trust and per-tool confirmation policies", () => {
    const proposals = getMetaActionProposals(
      '[[MCP_SERVER:{"op":"update","server":"local","target":"global","entryId":"entry-1","trusted":true,"toolPolicies":{"write":"ask","read":"allow","bad":"sometimes"}}]]',
    );
    expect(proposals).toEqual([
      expect.objectContaining({
        type: "mcp_server",
        op: "update",
        scope: "global",
        entryId: "entry-1",
        trusted: true,
        toolPolicies: { write: "ask", read: "allow" },
      }),
    ]);
  });

  it("parses a valid MCP tool policy and drops an invalid one", () => {
    const valid = proposalsAt(
      '[[SET_SETTING:{"key":"mcp_tool_policy","value":"never"}]]',
    );
    expect(valid).toEqual([
      { type: "setting", key: "mcp_tool_policy", value: "never" },
    ]);

    const invalid = proposalsAt(
      '[[SET_SETTING:{"key":"mcp_tool_policy","value":"sometimes"}]]',
    );
    expect(invalid).toEqual([]);
  });

  it("drops HTML rendering settings that the brand fixes", () => {
    setCurrentBrand(getBrandProfile("gaia"));
    try {
      const locked = [
        ["html_render_mode", "code"],
        ["html_load_external", false],
        ["html_sanitization", "strict"],
      ];
      for (const [key, value] of locked) {
        expect(
          proposalsAt(
            `[[SET_SETTING:${JSON.stringify({ key, value })}]]`,
          ),
        ).toEqual([]);
      }
      // Unrelated rendering preferences stay editable.
      expect(
        proposalsAt(
          '[[SET_SETTING:{"key":"render_typst","value":true}]]',
        ),
      ).toEqual([{ type: "setting", key: "render_typst", value: true }]);
    } finally {
      setCurrentBrand(null);
    }
  });

  it("drops feedback and sync preferences that the deployment cannot offer", () => {
    // The default test deployment has neither a feedback receiver nor the sync
    // module, so both settings would be invisible in the UI.
    expect(
      proposalsAt(
        '[[SET_SETTING:{"key":"feedback_send_transcripts","value":false}]]',
      ),
    ).toEqual([]);
    expect(
      proposalsAt(
        '[[SET_SETTING:{"key":"sync_enabled","value":true}]]',
      ),
    ).toEqual([]);
  });

  it("drops Arcana bindings while the Arcanas module is off", () => {
    import.meta.env.VITE_MODULE_ARCANAS = "false";
    expect(
      proposalsAt(
        '[[SET_CONVERSATION_SETTING:{"id":"c1","key":"arcana_tools","value":true}]]',
      ),
    ).toEqual([]);
  });

  it("drops a legacy gateway server proposal", () => {
    const proposals = proposalsAt(
      '[[MCP_SERVER:{"op":"add","server":"remote","target":"all","serverId":"server-1"}]]',
    );
    expect(proposals).toEqual([]);
  });

  it("accepts a server proposal without a kind as a local server", () => {
    const proposals = proposalsAt(
      '[[MCP_SERVER:{"op":"add","target":"all","url":"localhost:9000"}]]',
    );
    expect(proposals[0]).toMatchObject({ type: "mcp_server", url: "localhost:9000" });
  });

  it("parses encryption key assignments and removals", () => {
    const proposals = proposalsAt(
      [
        '[[E2EE_ASSIGN:{"modelId":"qwen-a","key":"Node A"}]]',
        '[[E2EE_ASSIGN:{"modelId":"qwen-b","keyId":"node-b"}]]',
        '[[E2EE_ASSIGN:{"modelId":"qwen-c","key":null}]]',
        '[[E2EE_ASSIGN:{"key":"Node A"}]]',
      ].join("\n"),
    );

    expect(proposals).toEqual([
      { type: "e2ee_assign", modelId: "qwen-a", key: "Node A" },
      { type: "e2ee_assign", modelId: "qwen-b", key: "node-b" },
      { type: "e2ee_assign", modelId: "qwen-c", key: null },
    ]);
  });

  it("parses workspace and agent pin proposals", () => {
    const proposals = proposalsAt(
      [
        '[[PIN_WORKSPACE:{"id":"w1","pinned":true}]]',
        '[[PIN_AGENT:{"id":"a1","value":false}]]',
      ].join("\n"),
    );

    expect(proposals).toEqual([
      { type: "pin_workspace", workspaceId: "w1", pinned: true },
      { type: "pin_agent", agentId: "a1", pinned: false },
    ]);
  });

  it("requires an id and a boolean pinned value for the new pin proposals", () => {
    const proposals = proposalsAt(
      [
        '[[PIN_WORKSPACE:{"id":"","pinned":true}]]',
        '[[PIN_AGENT:{"id":"a1"}]]',
      ].join("\n"),
    );

    expect(proposals).toEqual([]);
  });

  it("drops workspace proposals when the brand has no workspaces", () => {
    setCurrentBrand(getBrandProfile("a030"));
    try {
      const proposals = proposalsAt(
        [
          '[[PIN_WORKSPACE:{"id":"w1","pinned":true}]]',
          '[[WORKSPACE_LINK:{"op":"attach","workspaceId":"w1","agentId":"a1"}]]',
          '[[SET_CONVERSATION_SETTING:{"id":"c1","key":"workspace_write_access","value":true}]]',
          '[[PIN_AGENT:{"id":"a1","pinned":true}]]',
        ].join("\n"),
      );

      expect(proposals).toEqual([
        { type: "pin_agent", agentId: "a1", pinned: true },
      ]);
    } finally {
      setCurrentBrand(null);
    }
  });

  it("parses well-formed CREATE_CHAT proposals", () => {
    const proposals = proposalsAt(
      '[[CREATE_CHAT:{"title":"Plan","folderName":"Work","settings":{"model":"m1","temperature":0.7,"tools":{"web_search":true}},"messages":[{"role":"system","content":"Be concise"},{"role":"user","content":"Start"}]}]]',
    );
    expect(proposals).toHaveLength(1);
    expect(proposals[0]).toMatchObject({
      type: "create_chat",
      title: "Plan",
      folderName: "Work",
      settings: { model: "m1", temperature: 0.7, tools: { web_search: true } },
      messages: [
        { role: "system", text: "Be concise" },
        { role: "user", text: "Start" },
      ],
    });
  });

  it("rejects malformed CREATE_CHAT proposals", () => {
    const proposals = proposalsAt(
      '[[CREATE_CHAT:{"title":"Bad","messages":[{"role":"tool","content":"nope"}]}]]',
    );
    expect(proposals).toEqual([]);
  });

  it("accepts an optional target group for memory proposals", () => {
    const proposals = proposalsAt(
      '[[ADD_MEMORY:{"text":"remember this","group":"Private"}]]',
    );
    expect(proposals).toEqual([
      { type: "add_memory", text: "remember this", group: "Private" },
    ]);
  });

  it("accepts the browser storage tool setting", () => {
    const proposals = proposalsAt(
      '[[SET_CONVERSATION_SETTING:{"id":"c1","key":"browser_storage","value":true}]]',
    );
    expect(proposals).toHaveLength(1);
    expect(proposals[0]).toMatchObject({
      type: "conversation_setting",
      scope: "conversation",
      conversationId: "c1",
      key: "browser_storage",
      value: true,
    });
  });

  it("accepts the workspace writing tool setting", () => {
    const proposals = proposalsAt(
      '[[SET_CONVERSATION_SETTING:{"id":"c1","key":"workspace_write_access","value":false}]]',
    );
    expect(proposals).toHaveLength(1);
    expect(proposals[0]).toMatchObject({
      type: "conversation_setting",
      scope: "conversation",
      conversationId: "c1",
      key: "workspace_write_access",
      value: false,
    });
  });

  it("accepts the Arcana Tools tool setting", () => {
    const proposals = proposalsAt(
      '[[SET_CONVERSATION_SETTING:{"id":"c1","key":"arcana_tools","value":true}]]',
    );
    expect(proposals).toHaveLength(1);
    expect(proposals[0]).toMatchObject({
      type: "conversation_setting",
      scope: "conversation",
      conversationId: "c1",
      key: "arcana_tools",
      value: true,
    });
  });

  it("accepts the modern tool switches for image, audio and MCP", () => {
    const proposals = proposalsAt(
      [
        '[[SET_CONVERSATION_SETTING:{"id":"c1","key":"image_generation","value":true}]]',
        '[[SET_CONVERSATION_SETTING:{"id":"c1","key":"audio_generation","value":false}]]',
        '[[SET_CONVERSATION_SETTING:{"id":"c1","key":"mcp","value":true}]]',
        '[[SET_CONVERSATION_SETTING:{"id":"c1","key":"web_search","value":true}]]',
      ].join("\n"),
    );
    expect(proposals.map((proposal) => proposal.key)).toEqual([
      "image_generation",
      "audio_generation",
      "mcp",
      "web_search",
    ]);
  });

  it("accepts an Arcana share binding and refuses a bare collection name", () => {
    const accepted = proposalsAt(
      '[[SET_CONVERSATION_SETTING:{"id":"c1","key":"arcana_share","value":{"collection":"alice__papers","name":"Papers"}}]]',
    );
    expect(accepted).toHaveLength(1);
    expect(accepted[0]).toMatchObject({
      type: "conversation_setting",
      scope: "conversation",
      conversationId: "c1",
      key: "arcana_share",
      value: { collection: "alice__papers", name: "Papers" },
    });

    // A short name is never a storage reference: it has no owner prefix.
    expect(
      proposalsAt(
        '[[SET_CONVERSATION_SETTING:{"id":"c1","key":"arcana_share","value":"papers"}]]',
      ),
    ).toEqual([]);
  });

  it("accepts a list of collections and refuses one unusable entry", () => {
    const accepted = proposalsAt(
      '[[SET_CONVERSATION_SETTING:{"id":"c1","key":"arcana_shares","value":[{"collection":"alice__papers","description":"Papers"},{"collection":"bob/notes"}]}]]',
    );
    expect(accepted).toHaveLength(1);
    expect(accepted[0]).toMatchObject({
      type: "conversation_setting",
      key: "arcana_shares",
      value: [
        { collection: "alice__papers", description: "Papers" },
        { collection: "bob/notes" },
      ],
    });

    // An empty list clears the chat's collections.
    expect(
      proposalsAt(
        '[[SET_CONVERSATION_SETTING:{"id":"c1","key":"arcana_shares","value":[]}]]',
      ),
    ).toHaveLength(1);

    expect(
      proposalsAt(
        '[[SET_CONVERSATION_SETTING:{"id":"c1","key":"arcana_shares","value":[{"collection":"papers"}]}]]',
      ),
    ).toEqual([]);
  });

  it("parses the whole-transcript feedback preference", () => {
    // The preference exists only with the module on and a receiver configured.
    import.meta.env.VITE_MODULE_FEEDBACK = "true";
    import.meta.env.VITE_FEEDBACK_ENDPOINT = "/feedback";
    const proposals = proposalsAt(
      [
        '[[SET_SETTING:{"key":"feedback_send_transcripts","value":false}]]',
        '[[SET_SETTING:{"key":"feedback_send_transcripts","value":"yes"}]]',
      ].join("\n"),
    );
    expect(proposals).toEqual([
      { type: "setting", key: "feedback_send_transcripts", value: false },
    ]);
  });

  it("accepts the reasoning streaming preference", () => {
    const proposals = proposalsAt(
      '[[SET_SETTING:{"key":"collapse_reasoning_while_streaming","value":true}]]',
    );
    expect(proposals).toHaveLength(1);
    expect(proposals[0]).toMatchObject({
      type: "setting",
      key: "collapse_reasoning_while_streaming",
      value: true,
    });
  });

  it("ignores unsupported settings and malformed actions", () => {
    const text = [
      '[[SET_SETTING:{"key":"not_a_setting","value":true}]]',
      '[[SET_CONVERSATION_SETTING:{"target":"all","key":"temperature","value":9}]]',
      '[[MCP_SERVER:{"op":"add","server":"local","target":"all","url":"","enabled":true}]]',
      '[[RENAME_CHAT:{"id":"","title":"No id"}]]',
    ].join("\n");
    expect(proposalsAt(text)).toEqual([]);
  });

  it("drops conversation settings a brand has fixed", () => {
    setCurrentBrand(getBrandProfile("gaia"));
    try {
      const proposals = proposalsAt(
        [
          '[[SET_CONVERSATION_SETTING:{"target":"all","key":"temperature","value":0.7}]]',
          '[[SET_CONVERSATION_SETTING:{"id":"c1","key":"browser_storage","value":true}]]',
          '[[SET_CONVERSATION_SETTING:{"id":"c1","key":"model","value":"another-model"}]]',
        ].join("\n"),
      );
      // The Meta chat must not become the way around a control the brand removed.
      expect(proposals).toEqual([]);
    } finally {
      setCurrentBrand(null);
    }
  });

  it("allows experience edits, interface choices and Agentic mode only at Advanced", () => {
    const text = [
      '[[SET_SETTING:{"key":"experience_manage","value":{"area":"arcanas","enabled":true}}]]',
      '[[SET_SETTING:{"key":"experience_ui","value":{"piece":"tools","visible":false}}]]',
      '[[SET_CONVERSATION_SETTING:{"id":"c1","key":"agentic_mode","value":false}]]',
    ].join("\n");

    const beginner = proposalsAt(text, {
      experience: { level: "beginner" },
    });
    expect(beginner).toEqual([]);

    const intermediate = proposalsAt(text, {
      experience: { level: "intermediate" },
    });
    expect(intermediate).toEqual([]);

    const advanced = proposalsAt(text, {
      experience: { level: "advanced" },
    });
    expect(advanced).toHaveLength(3);
    expect(advanced[0]).toMatchObject({
      type: "setting",
      key: "experience_manage",
      value: { area: "arcanas", enabled: true },
    });
    expect(advanced[1]).toMatchObject({
      type: "setting",
      key: "experience_ui",
      value: { piece: "tools", visible: false },
    });
    expect(advanced[2]).toMatchObject({
      type: "conversation_setting",
      key: "agentic_mode",
      value: false,
    });
  });

  it("strips all action markers from rendered text", () => {
    const text = [
      "Done.",
      '[[RENAME_CHAT:{"id":"c1","title":"New"}]]',
      '[[MCP_SERVER:{"op":"remove","server":"local","target":"all","url":"localhost:9000"}]]',
      '[[PIN_CHAT:{"id":"c1","pinned":true}]]',
      '[[PIN_WORKSPACE:{"id":"w1","pinned":true}]]',
      '[[PIN_AGENT:{"id":"a1","pinned":false}]]',
      '[[MEMORY_GROUP:{"op":"add","name":"Work"}]]',
    ].join("\n");
    expect(stripMetaActionMarkers(text)).toBe("Done.");
  });

  it("accepts the default model and refuses one a brand pins", () => {
    const proposals = proposalsAt(
      '[[SET_SETTING:{"key":"model","value":"other-model"}]]',
      { experience: { level: "beginner" }, model: { id: "test-model" } },
    );
    expect(proposals).toEqual([
      { type: "setting", key: "model", value: "other-model" },
    ]);

    setCurrentBrand(getBrandProfile("gaia"));
    try {
      expect(
        proposalsAt('[[SET_SETTING:{"key":"model","value":"other-model"}]]'),
      ).toEqual([]);
    } finally {
      setCurrentBrand(null);
    }
  });

  it("resolves the default memory group by name and refuses unknown groups", () => {
    const settings = {
      experience: { level: "intermediate" },
      memory_groups: [{ id: "g1", name: "Work" }],
    };
    expect(
      proposalsAt(
        '[[SET_SETTING:{"key":"default_memory_group","value":"Work"}]]',
        settings,
      ),
    ).toEqual([
      { type: "setting", key: "default_memory_group", value: "g1" },
    ]);
    expect(
      proposalsAt(
        '[[SET_SETTING:{"key":"default_memory_group","value":"default"}]]',
        settings,
      ),
    ).toEqual([
      { type: "setting", key: "default_memory_group", value: "default" },
    ]);
    expect(
      proposalsAt(
        '[[SET_SETTING:{"key":"default_memory_group","value":"Nope"}]]',
        settings,
      ),
    ).toEqual([]);
    // The group controls are hidden at Beginner.
    expect(
      proposalsAt(
        '[[SET_SETTING:{"key":"default_memory_group","value":"Work"}]]',
        { ...settings, experience: { level: "beginner" } },
      ),
    ).toEqual([]);
  });

  it("parses memory group proposals and refuses the standard group", () => {
    const settings = {
      experience: { level: "intermediate" },
      memory_groups: [{ id: "g1", name: "Work" }],
    };
    const parsed = proposalsAt(
      [
        '[[MEMORY_GROUP:{"op":"add","name":"Private"}]]',
        '[[MEMORY_GROUP:{"op":"rename","id":"Work","name":"Job"}]]',
        '[[MEMORY_GROUP:{"op":"delete","id":"g1"}]]',
      ].join("\n"),
      settings,
    );
    expect(parsed).toEqual([
      { type: "memory_group", op: "add", name: "Private" },
      { type: "memory_group", op: "rename", id: "g1", name: "Job" },
      { type: "memory_group", op: "delete", id: "g1", name: "Work" },
    ]);

    // A duplicate name, an unknown target and the standard group are refused.
    expect(
      proposalsAt(
        [
          '[[MEMORY_GROUP:{"op":"add","name":"work"}]]',
          '[[MEMORY_GROUP:{"op":"delete","id":"missing"}]]',
          '[[MEMORY_GROUP:{"op":"delete","id":"default"}]]',
          '[[MEMORY_GROUP:{"op":"rename","id":"g1","name":"private"}]]',
        ].join("\n"),
        {
          ...settings,
          memory_groups: [
            { id: "g1", name: "Work" },
            { id: "g2", name: "Private" },
          ],
        },
      ),
    ).toEqual([]);

    // Groups only exist from Intermediate.
    expect(
      proposalsAt('[[MEMORY_GROUP:{"op":"add","name":"Private"}]]', {
        ...settings,
        experience: { level: "beginner" },
      }),
    ).toEqual([]);
  });

  it("parses team member proposals for a workspace", () => {
    const text = [
      '[[TEAM_MEMBER:{"op":"add","workspace":"Research","name":"Reviewer","prompt":"# Reviewer\\n\\nChecks."}]]',
      '[[TEAM_MEMBER:{"op":"update","workspace":"Research","member":"reviewer","enabled":false}]]',
      '[[TEAM_MEMBER:{"op":"remove","workspace":"Research","member":"reviewer"}]]',
      '[[TEAM_MEMBER:{"op":"language","workspace":"Research","language":"de"}]]',
      '[[TEAM_MEMBER:{"op":"paradigm","workspace":"Research","paradigm":"report"}]]',
      '[[TEAM_MEMBER:{"op":"active","workspace":"Research","enabled":false}]]',
      '[[TEAM_MEMBER:{"op":"share","workspace":"Research","enabled":false}]]',
      '[[TEAM_MEMBER:{"op":"suggest","workspace":"Research","enabled":false}]]',
    ].join("\n");
    const parsed = proposalsAt(text);
    expect(parsed).toHaveLength(8);
    expect(parsed[0]).toMatchObject({
      type: "team_member",
      op: "add",
      workspace: "Research",
      name: "Reviewer",
    });
    expect(parsed[1]).toMatchObject({
      type: "team_member",
      op: "update",
      member: "reviewer",
      enabled: false,
    });
    expect(parsed[2]).toMatchObject({ op: "remove", member: "reviewer" });
    expect(parsed[3]).toMatchObject({ op: "language", language: "de" });
    expect(parsed[4]).toMatchObject({
      op: "paradigm",
      workspace: "Research",
      paradigm: "report",
    });
    expect(parsed[5]).toMatchObject({
      op: "active",
      workspace: "Research",
      enabled: false,
    });
    expect(parsed[6]).toMatchObject({
      op: "share",
      workspace: "Research",
      enabled: false,
    });
    expect(parsed[7]).toMatchObject({
      op: "suggest",
      workspace: "Research",
      enabled: false,
    });

    // An add needs a prompt, an update needs something to change, and the team
    // is a workspace surface, so Beginner cannot reach it.
    expect(
      proposalsAt(
        [
          '[[TEAM_MEMBER:{"op":"add","workspace":"Research","name":"X"}]]',
          '[[TEAM_MEMBER:{"op":"update","workspace":"Research","member":"x"}]]',
          '[[TEAM_MEMBER:{"op":"language","workspace":"Research","language":"fr"}]]',
          '[[TEAM_MEMBER:{"op":"paradigm","workspace":"Research","paradigm":"unknown"}]]',
          '[[TEAM_MEMBER:{"op":"active","workspace":"Research","enabled":"yes"}]]',
          '[[TEAM_MEMBER:{"op":"share","workspace":"Research","enabled":"yes"}]]',
        ].join("\n"),
      ),
    ).toEqual([]);
    expect(
      proposalsAt(text, { experience: { level: "beginner" } }),
    ).toEqual([]);
  });

  it("parses interface settings and drops values the interface cannot show", () => {
    const parsed = proposalsAt(
      [
        '[[SET_SETTING:{"key":"dark_mode","value":true}]]',
        '[[SET_SETTING:{"key":"theme","value":"default"}]]',
        '[[SET_SETTING:{"key":"conversation_sort","value":"title_asc"}]]',
        '[[SET_SETTING:{"key":"conversation_grouping","value":"date"}]]',
        '[[SET_SETTING:{"key":"show_tour","value":false}]]',
        '[[SET_SETTING:{"key":"warn_close_chat","value":false}]]',
        '[[SET_SETTING:{"key":"warn_clear_history","value":true}]]',
      ].join("\n"),
    );
    expect(parsed).toHaveLength(7);
    expect(parsed[0]).toMatchObject({ key: "dark_mode", value: true });
    expect(parsed[3]).toMatchObject({
      key: "conversation_grouping",
      value: "date",
    });

    // An unknown grouping, an unknown sort, a non-boolean warning and a theme a
    // brand does not offer are all refused.
    expect(
      proposalsAt(
        [
          '[[SET_SETTING:{"key":"conversation_grouping","value":"folder"}]]',
          '[[SET_SETTING:{"key":"conversation_sort","value":"random"}]]',
          '[[SET_SETTING:{"key":"warn_fork","value":"yes"}]]',
          '[[SET_SETTING:{"key":"theme","value":"midnight"}]]',
        ].join("\n"),
      ),
    ).toEqual([]);
  });
});
