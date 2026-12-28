Keep the partial answer when a streaming response fails.

When the response stream ended with an error after text had already arrived,
the chat replaced the partial answer with an empty error bubble and a retry
button. The content received so far is now retained in the assistant message
on both the plain chat path and the browser agent path, while the error is
still recorded for diagnostics.
