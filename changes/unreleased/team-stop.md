Stop now ends an AI-team round reliably.

- `chatCompletions` treats the fetch client's `APIUserAbortError` (an abort before response headers) as a quiet cancellation, so an aborted member turn finishes its message instead of throwing and leaving the bubble loading forever.
- A member turn no longer starts another model request after a tool round once Stop was pressed, and tool execution receives the round's abort signal.
- Stop pressed while a round is still preparing is remembered instead of being cleared when the round starts.
- The chat Stop button is shown for a running answer even when it is the last message rather than the second-to-last.
