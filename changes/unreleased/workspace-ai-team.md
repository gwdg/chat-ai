# AI team in a workspace

A workspace's right panel has a new **Team** tab (`KI-Team`): AI members that share a chat with the
user and answer one after another.

- **A member is a file or a prompt.** Each member is an `agents/<slug>/AGENTS.md` in the workspace, or
  a plain prompt. A file member is read on every round, so editing the markdown changes the behaviour,
  and saving the editor writes it back. The rows are workspace-scoped: every chat attached to the
  workspace sees the same team.
- **An invisible chair runs the round.** After a finished user answer the chair sees the transcript and
  picks the next speaker, or ends the round; at most six member answers follow one user turn. A member
  may answer `PASS` to skip a round. The chat's Stop button and the panel's Stop both end the round,
  and a new user message always pre-empts.
- **Members read, never write.** Each turn gets two tools, `list_files` and `read_file`, resolved
  against the workspace the browser agent uses. Paths cannot escape the workspace, reads stop at
  60 KiB, and there is no write, shell or MCP.
- **The starter team ships eight roles.** The scientific core: Note-taker (protocol with evidence and
  open questions), Analyst (comparison, magnitude, uncertainty, counter-reading), Reviewer (method,
  statistics, claim-versus-file consistency), Librarian (which file answers the question, and what is
  stale) and Synthesizer (the one answer a round should end on). The craft roles: Designer (one
  self-contained HTML document or Mermaid diagram, accessible and offline), Visualizer (a Chart.js,
  Graphviz or Vega-Lite chart from a workspace file, with the mapping and the reading) and Writer (a
  readable Markdown section, summary or report). Artifacts live in the chat and render there; the team
  still never writes the workspace. One click writes all eight files.
- **Suggest** reads the chat digest and a bounded file index — never file contents — and proposes up
  to three members with complete AGENTS.md drafts; accepting writes the files.
- **Team answers are normal assistant messages** with the member's name above them, so they persist,
  export and sync like any other turn. The rows and the files travel with the workspace in the
  encrypted sync and the backup.
- **Language.** The team answers in the workspace's language: `Automatic` follows the interface
  language, or it is pinned to German or English in the Team tab. The starter team's files are written
  in the interface language they are created in; the runtime enforces the answer language either way.
- **React.** A button starts a round on the conversation as it stands, without a new prompt and even
  when a teammate answered last. The request carries one user-role stimulus line; the stored transcript
  gets no synthetic question. The round also keeps its own transcript, so the chair sees an answer as
  soon as it was produced.
- **One master switch.** Turning the team off pauses every member without touching their own
  switches, so switching it back on restores the selection; the per-chat "answers after each message"
  switch still decides whether a round starts at all. The workspace-level state (members, flags,
  language, pause) syncs; the per-chat auto switch is device-local.
- **Chatty can manage the team.** The Meta chat lists a workspace's members and proposes adding,
  updating, removing or re-languaging one, with the same confirm/revert card. The team is available
  from Intermediate with workspaces, and a `workspace_team` feature guide walks the panel.
