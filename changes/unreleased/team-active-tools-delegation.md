# Team active drives automatic rounds, members share the chat's tools

- **One switch.** The per-chat "Antwortet nach jeder Nachricht" (`settings.team_auto`) option is
  gone. The workspace's **Team active** switch is the only master: while on, the chair decides after
  each plain chat answer whether a member makes sense and stays silent on greetings, thanks, small
  talk or already complete answers.
- **Mentions connect the models.** The chat model can ask a teammate to act by writing `@Name` in
  its reply (for example to create a report); that member is forced first. A member can mention the
  next teammate the same way, which skips the chair for that turn. User `@mentions` still route
  directly. The roster prompt tells the chat assistant about this.
- **Same tools as the chat.** Each member turn now builds `team/toolset.ts` from the same constructors
  as `runAgent`: browser storage/file/media/document tools (honouring access-storage and write
  switches), workspace source tools, connected-agent tools and Arcana tools, over the same workspace
  VFS, plus the team's `list_files`/`read_file`/`search_files` helpers. MCP tools stay out because
  their confirmation card only exists inside agent steps.
- **Browser bundle fix.** The chat toolset builder now loads lazily only when a team
  round starts, and `agent/tools.ts` imports the Node-global shim first, so pi's tool
  modules never evaluate `process` / `Buffer` before the browser shim exists.
- **Tests.** Virtual-group tests cover Team active on/off and a silent chair, assistant and teammate
  `@mentions`, toolset construction/execution, and the previous follow-up and PASS behaviours.
