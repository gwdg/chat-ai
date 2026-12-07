# Per-chat data classification

A chat can now declare whether it carries **confidential** or **public** data.
The control sits above the conversation, is brand data
(`ui.data_classification`) on a deployment that enables
`features.data_classification`, and stores `settings.data_classification`
per chat. It is enabled by default for the Chat AI brand family (GAIA opts out
with `ui.data_classification: false`); the `mpg-test` brand defaults new chats
to confidential and keeps the control in the Meta chat as well.

The **Show the data classification switch** option lives in User settings →
Chat, so a user can hide the control without leaving the chat preferences.

A confidential chat disables external models, gateway web search and MCP: the
model picker stays usable but drops every external model, and an already
selected external model is replaced by a non-external one. Those tool switches
and the MCP server picker are disabled, and sending is blocked while the stored
settings still point outside the boundary. The yellow data-safety warning
remains, and a single **Set safe settings** action turns the external options
off and selects a non-external model. Public chats keep the previous advisory
warning.

The choice is **one-way**: once a chat is confidential the public button is
disabled for the rest of its life, so earlier messages cannot be sent outside
the boundary a second time. This applies to Meta-chat proposals (only
`"confidential"` is accepted) and to reverting them. The *Show the data
classification switch* preference now only hides the control for public chats;
a confidential chat always shows it, and hiding the control never turns the
enforcement off.

**saia-feedback is disabled for a confidential chat.** The answer rating
buttons are not rendered, a comment or rating cannot be sent even if the
comment box was open, and `useFeedbackConversationSync` neither starts nor
continues a transcript delivery. The global feedback preference stays as it is
for public chats. The footer's manual bug report is unchanged: it is a
user-initiated report, not an automatic chat submission.

The preference is included in the export/import path, the Meta chat's setting
summary and proposals (`SET_SETTING` / `SET_CONVERSATION_SETTING` /
`CREATE_CHAT`), and a `data_classification` feature guide.
