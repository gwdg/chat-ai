Restore the Agentic mode switch in GWDG Tools

GWDG Tools carries an **Agentic mode** switch again. It is on by default and
runs the chat through the pi browser agent; switching it off sends the same
conversation through the plain chat path. Both workflows read the same
`settings.tools` switches, so turning the mode off does not change which tools
the chat offers: the plain path forwards the enabled tools to the gateway, and
the panel keeps one tool list in either mode. The switch is stored per
conversation as `settings.agentic_mode` (missing means on), travels with the
export and the Meta chat's per-chat settings, and turning it off sets
`enable_tools` so the gateway receives the same selection.
