# Rename connected agent tools to connected_agentic_coding_*

The workspace-connected OpenCode agents are agentic coding agents: their prompt section now calls
them "Agentic coding agents connected to this chat's workspace", and every tool is named
`connected_agentic_coding_*` (`status`, `list_sessions`, `history`, `switch_session`,
`remove_session`, `files`, `read_file`, `fetch_file`) with descriptions that name them as agentic
coding agents. The team roster prompt now says "agents as participants, not you" instead of "other
participants, not you".
