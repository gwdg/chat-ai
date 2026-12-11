Show the Files rail in chats without a workspace

A chat that is not attached to a workspace now renders the same right-hand
sidebar as a workspace chat, over the chat's own OPFS tree
(`chats/<conversationId>`). The panel starts collapsed in that case and remembers
its fold state per conversation (`chatai.chat.files-collapsed:<id>`), while
workspace chats keep the existing shared key and viewport default. A normal chat
shows only the Files/Preview tabs, not the What's new report, which stays
workspace- and Meta-chat-only. The shared `WorkspaceStorageTree` accepts a
`conversationId` fallback and builds a `ConversationStorageProvider` for it, so
browsing, previews, uploads and the other file actions are the same code path in
both places.
