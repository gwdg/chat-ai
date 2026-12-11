# Arcana chat resolves its model against the deployment

The chat on a collection's page stores its model with the ephemeral thread, and
that snapshot could outlive the deployment's model list: the id was renamed,
moved behind a bridge, or came from a different stack. Sending it made the API
answer `404 {"detail":"Unknown model/service"}`, and a reload did not help
because `sessionStorage` restored the same broken id.

The send now resolves the thread's model against the `/models` list the page
already fetched (`resolveModelSelection`, the same rules as the header selector:
a brand pin first, then the user's default, then the first internal model),
sends the offered id, and writes the fresh row back into the thread. When
nothing usable is offered (a brand-pinned model the server lacks), it reports
`arcana_chat.no_model` instead of attempting a request that can only 404.
