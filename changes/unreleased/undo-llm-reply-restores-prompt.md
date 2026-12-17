# Undo removes only the reply and restores the user prompt for a redo

The chat's Undo now uses a shared `planUndo` helper: team replies are removed one at a time
(keeping a non-empty draft), and an LLM or agent reply is removed together with at most the trailing
empty draft while the preceding user message becomes the last entry so the composer shows it again.
This also works when a message list ends directly on the reply without an empty trailing draft, where
the old `length - 2` slice could drop the user message as well.
