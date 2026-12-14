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
- **Tuning and housekeeping.** `@Member` in a prompt forces the first speaker; the workspace sets how
  many answers a round may produce (1–6) and the panel names that cost; the chair's reason shows under
  the current speaker; "Undo last round" removes the whole trailing round. A member can have its own
  model (the chat's is the fallback).
- **The auto switch is a conversation setting** now (saved with the chat, exported and synced), not a
  device-local preference.
- **One teammate catalogue.** A single list holds the nine role drafts, eight named colleagues (Timo
  reviews research proposals, Aylin analyses data, Clara teaches) and characters with their own
  manner (Master Yoda, Sherlock, Gerald the grumpy reviewer, Marie Curie, Ada Lovelace, Sun Tzu). It
  filters by type (science, teaching, data, writing, advisory, characters), switches between named
  characters and plain roles, searches names, roles and tags, marks names already in the team, and
  adds the selection. Science, Teaching and Data are presets — selections of those entries that tick
  only the roles the team does not have yet. The dialog covers the screen on a phone.
- **The room is named in the assistant's prompt.** The chat model reads the roster of the team that
  may answer after it ("do not speak for them"), so it neither speaks for the members nor treats
  their answers as strangers.
- **An appended-prompt inspector.** A document button in the prompt bar opens a read-only list of the
  blocks the last request appended to the system prompt — workspace, team, Arcana, connected agents,
  mounts, write access, date, and the plain path's memories and voice mode — each labelled with the
  feature that added it. It covers the screen on a phone.
- **No role files in the workspace.** A member's prompt lives in its row; the add dialog no longer
  offers workspace files, and Dexie v22 adopts the text of pre-v22 files, clears the path and removes
  the role file the app owned. Removing a member deletes only its row, and a member is unique by name.
- **One answer per mention.** The direct-mention event and the turn-complete event arrive in the same
  tick; the round now claims a synchronous start lock, so they cannot both start a round and produce
  two answers.
- **No doubled names, no stale round.** A member that mirrors a speaker label is stripped before
  streaming and again when an older message is rendered, so a reply never reads
  "Ada Lovelace: [Ada Lovelace] …". Switching chats resets the shared round state instead of leaving
  the previous chat's speaker in the panel.
- **A clearer close on phones.** In the compact right panel the close control moved to the left of the
  tab strip and uses the left sheet's blue arrow (`sidebar.close_sidebar`), so "What's new", Files and
  Team start right after it.
- **Chat folders are reachable across linked workspaces.** A chat attached to several workspaces saw
  only the oldest one's mounts, so `ls /chats/<id>` answered "Path not found" for a folder that
  `workspace_list` named. The bundle now merges the chat mounts of every linked workspace. The
  media/document tools also accept the workspace id as the `source` of the chat's own storage.
- **A conversation id is a source.** `create_docx` (and the other media/document tools) failed when
  the model passed the chat's conversation id as `source`, because the prompt names the chat folder
  `/chats/<conversationId>`. The source resolver now maps that id onto the derived
  `chat-storage:<conversationId>:<folder>` source.
- **No identity drift.** The assistant's roster is explicitly third person ("other participants, not
  you … never adopt their name or voice"), and the entry quotes the role line rather than the
  prompt's "You are <name>, …" opening. Team answers are marked `meta.team` and left out of the chat
  model's payloads (both paths), so the model never sees or continues them; deleting one cannot break
  the history it receives. Members and the chair still see the transcript. Members see only the other
  members in their room rules.
- **Undo understands team replies.** The chat's undo removes **one** trailing team reply per click:
  after a chat-model answer the answer stands, and after a direct @mention the last reply takes the
  empty draft with it so the user's message becomes the draft again.
- **Ask one member, and spot who spoke.** Every member row has a play button that makes just that
  character reply (one turn, no chair). A name has its own mild colour in the panel (a dot) and in the
  chat (the name and a left rule), so a transcript is easy to scan.
- **@mentions route the prompt.** A message naming a member with @ skips the chat model and is
  answered by that member, whose name now appears in front of the reply. The composer autocompletes
  @ against the active team with the arrow keys and Enter/Tab.
- **Save an artifact.** A team message with an HTML/diagram fence gets a "Save to workspace" action
  that writes it under `design/` — on the user's confirmation, so the model still never writes.
- **Run now.** One button starts a round on the conversation as it stands, without a new prompt and
  even when a teammate answered last or the previous round was stopped; the play/stop pair replaces the
  separate Run and React buttons. The request carries one user-role stimulus line; the stored transcript
  gets no synthetic question. The round also keeps its own transcript, so the chair sees an answer as
  soon as it was produced. The workspace's "Team active" switch is now the first control, since off it
  makes the rest of the tab inert, and the chat's "answers after each message" switch sits under it,
  disabled while no attached team is active.
- **One master switch.** Turning the team off pauses every member without touching their own
  switches, so switching it back on restores the selection; the per-chat "answers after each message"
  switch still decides whether a round starts at all. The workspace-level state (members, flags,
  language, pause) syncs; the per-chat auto switch is device-local.
- **Chatty can manage the team.** The Meta chat lists a workspace's members and proposes adding,
  updating, removing or re-languaging one, with the same confirm/revert card. The team is available
  from Intermediate with workspaces, and a `workspace_team` feature guide walks the panel.
