Keep a persona's Arcana out of the server-side gateway.

A persona's top-level `arcana` is now imported only as an app-side read
collection; it no longer also writes the legacy `settings.arcana` gateway field.
The gateway looks for that collection in its own service and failed with
`Could not access arcana(s): … does not exist` even though Arcana Tools could
read it.

Chats imported before this change keep working: the agent and the plain chat
path skip the legacy field when the same collection is already in the chat's
`arcana_shares` list. An exported chat's own `settings.arcana` is still restored.
