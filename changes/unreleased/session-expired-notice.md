### Expired-session notice stops looping

A gateway 401 on `/models` used to reopen the forced session-expired dialog on every 30-second poll and on every newly mounted page hook, making the notice appear endlessly. The hook now remembers that the session has expired and opens the notice once until the page is actually reloaded. The notice can be dismissed with its X button or Escape; it no longer shows a close control wired to a no-op.
