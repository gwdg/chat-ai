# MCP servers from Advanced, and honest feedback wording

- **Advanced manages MCP servers.** Adding one is how a user connects a server, so it no longer needs
  the separate "MCP servers" edit switch: `manage.mcp_servers` follows the level (still narrowed by
  `restrictions.experience.manage.mcp_servers` and refused for a GAIA student), and a stored `false`
  is ignored. Arcanas and Agents keep their read-only switches, so the Experience tab now shows two.
  The "starts at Advanced" note says "Arcanas and Agents, and managing MCP servers".
- **No false promise in an empty chat.** "Your conversations are never stored on our servers" is
  dropped while answer feedback with chat transcripts actually sends chat text (module on, the switch
  on, and the brand's chat-content consent granted); with transcripts off it stays, because a rating
  then carries no chat text.
- **The feedback switch says what it does.** "Feedback an den Betrieb senden" became "Antwort-Feedback
  an den Betrieb senden" (*Send answer feedback to the operator*), and both descriptions now name the
  rating, the comment and — while transcripts are on — the last two turns of the chat. The notice in
  the comment box follows the same rule instead of always claiming the conversation is sent.
- **First feedback is explained.** The first rating on a device opens a card that states what will be
  sent (rating, comment and the last two turns; or the rating only) before the request leaves the
  browser, and the rating continues after confirmation. The card is stored per device
  (`feedback_notice_dismissed`) and does not return.
