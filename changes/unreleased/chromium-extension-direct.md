# Browser control extension usable directly from Chat AI

The Chat AI Browser Control Chromium extension can now be used without installing a local
relay: the MCP add dialog detects the installed extension and adds it as a server whose URL
is `chrome-extension://<id>/mcp`, and `front/src/agent/mcp.ts` talks MCP to it over
`chrome.runtime` messaging (`externally_connectable`). Every tab access still requires the
extension's confirmation; direct mode never bypasses per-tab consent.

Adds `chromiumMcpExtensionId` to `front.json` (the extension id to probe; empty hides the
one-click entry). The extension is switched on under Settings → Chat preferences ("Use browser
extension"), which shows whether the extension was detected in this browser and pauses the server
(disabled, keeping tool policies) instead of deleting it. It is a built-in browser integration:
internally the switch stores an MCP server entry, but the option and tool connection do not depend
on the MCP feature flag, the GWDG Tools MCP switch, the brand's `external.mcp` restriction or the
MCP tool policy. The per-chat GWDG Tools row "Browser extensions" defaults to on,
and the sidebar has a dedicated "Browser extension" block (once the extension was
added once in Chat preferences) with a details dialog for per-action permissions
with two permission columns per action (existing pages ask first by default,
self-created pages allow by default; `browser_status` is always allowed and not configurable). Chat AI sends the action's pair with each
call and the extension enforces it per tab; strict mode in the extension options
overrides Allow/Ask with per-tab confirmation. The extension can also close tabs
(`browser_close_tab`, `browser_close_tabs`).

Version 0.95 adds extraction, element/full-page screenshots, hover/drag,
modifier keys, uploads, clipboard, console/network capture, accessibility
outline, tab/window management, bookmarks/history/downloads and recently closed
tabs, plus site rules, an audit log in the popup and a per-minute rate limit.
All tools and settings are shared by the Chromium and Firefox builds. The extension is published to the Chrome Web Store and can be force-installed
through the same store item (`ExtensionInstallForcelist`); the production build strips the
development key and local test origins. Docs: `chat-ai-tools/tools/chromium-mcp/STORE.md`,
`PRIVACY.md` and `enterprise/`. Read-only support for incognito tabs is not included yet.

A Firefox build of the extension was added in `chat-ai-tools/tools/firefox-mcp` (generated from the
Chromium sources). Firefox has no `externally_connectable`, so a content script on the allowed Chat
AI origins bridges `window.postMessage` to the background; Chat AI detects it automatically on
Firefox (`firefox-extension://browser-control/mcp`) and uses the same tools, permissions and
per-category policy model.
