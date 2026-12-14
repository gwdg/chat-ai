Stop offering the agent service as a chat model

`saia-agent` was listed in the model selector because the old engine exposed it
through `/v1/models`; it is a hidden engine service, never a chat model, and the
selector now filters it out like `saia-fs`. The entitlement question moved with
it: `useAgentServiceAccess` asks the engine's agent control route instead of
reading the model list, so a 200 means the caller may start agents, a 403 means
refused, and a transport error stays "unknown" rather than "denied".
