# Sync the OpenCode agent's header and composer model picker

The agent page now shares one model state between its header selector and the composer picker, and
the composer uses the main chat's model list and metadata while borrowing OpenCode provider/model ids
when the server knows them. Picking a model in either place updates the agent session.
