Restore the Agentic mode switch in GWDG Tools

GWDG Tools carries an **Agentic mode** switch again. It is off by default and
runs the chat through the plain chat path; switching it on runs the same
conversation through the pi browser agent. Both workflows read the same
`settings.tools` switches, so changing the mode does not change which tools the
chat offers: the plain path forwards the enabled tools to the gateway, and the
panel keeps one tool list in either mode. The switch is stored per conversation
as `settings.agentic_mode` (missing means off), travels with the export and the
Meta chat's per-chat settings, and switching it off sets `enable_tools` so the
gateway receives the same selection.
