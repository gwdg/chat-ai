# Changelog 

## Version: v2.0.3-beta (30.12.2026)
Highlights:
- Settings → Advanced is now **Experience** with Beginner, Intermediate and Advanced levels: Beginner is the simple chat view (chats and topics only), Intermediate adds workspaces, rendering, encryption, the Data tab, tools and the chat file rail, and Advanced adds Agents, the edit switches, the interface-visibility list, the Agentic toggle and temperature/top-p; the level also drives automatic synchronization, the default memory group, follow-up suggestions, timestamps and Agentic mode defaults
- The settings dialog gained a search that opens the tab and scrolls to a hidden block, "Compare levels" opens as an overlay, and the Meta chat can now change the default model, the default memory group and the account-wide interface preferences (revertible from the action card)
- User Settings → Chat lists saved chat settings, including the standard and named presets, and edits their model, tools, system prompt and overrides; the separate default-model selector is gone because the model is part of the saved settings
- Non-agentic (plain chat) now runs a bounded function-tool loop in the browser: MCP servers and the app's own tools (web search, image/audio generation, image analysis, document creation, Arcana Tools) are sent as OpenAI function tools and executed client-side, including MCP confirmations; the gateway's server-side tool list is no longer set, speech mode transcribes client-side, plain-path tools work with external models, and `gaia-tutor` unlocks GWDG Tools
- External models whose selected reasoning level is anything other than `none` no longer get function tools, because external models reject tools combined with `reasoning_effort`
- MCP servers gained per-server trust and per-tool permission policy (Ask, Allow, Disabled) with per-tool overrides, distinct icons and credential badges; trust and per-tool "allow" require HTTPS or localhost, and the row shows at most one security icon (warning triangle for HTTP, shield for trusted, lock for HTTPS-only)
- The MCP server dialog now supports extra request headers, a tool filter, OAuth token expiry with quick sign-in, and full-screen sheet layout on compact screens; MCP Authorization headers are normalized to `Bearer …`, `structuredContent` is forwarded to the model, and binary MCP resources are saved as previewable chat attachments
- MCP servers are managed from Advanced instead of a separate edit switch, and the feedback wording and first-rating card now state exactly what is sent (rating, comment and, while transcripts are on, the last two turns)
- Added direct browser extension integration for Chrome and Firefox: the Chat AI Browser Control extension is detected from `chromiumMcpExtensionId` and spoken to over `chrome.runtime` messaging (Firefox via the page bridge) with no local relay; a Settings → Chat preferences switch shows the detection status, and the sidebar details dialog configures per-action permissions (existing / self-created pages) and blocked/always-ask site rules
- Added file-based task skills from `.skills/<name>/SKILL.md` in the chat folder or an attached workspace, invoked from the picker or `/skill-name`, with manual, confirm or automatic invocation modes; personas can link curated skills under `_skills/`
- Chats now load root `AGENTS.md` instructions from their own folder or attached workspaces (chat folder first), captured once per conversation with a 32 KiB per-file and 64 KiB total budget, and load/unload/reload controls above the chat
- Workspace and topic pages now keep all chat settings, the system prompt and an assigned memory group, and new chats created there inherit them
- The Persona Library lists persona JSON files under `personas/` in a workspace and each workspace's `AGENTS.md`, and persona banners show the workspace origin; the catalog ignores root project metadata such as `package.json`
- The workspace file preview, docked panel and chat storage preview refresh automatically when a file changes (writes, uploads, renames, moves, deletes, Git operations), keeping unsaved editor drafts
- Firefox local folders are imported through a copy fallback where the File System Access API is unavailable, and local folder sources re-request browser permission with a Reconnect action instead of staying at `PERMISSION_DENIED`
- SAIA-FS and SAIA-RAG sources no longer appear in the `workspace_*` tools until something from that source is mounted into the workspace
- The prompt box keeps text typed while an answer is streaming, and a streaming error after text has arrived keeps the partial answer
- LaTeX math keeps currency dollars (`\$`) and renders one-line `$$…$$` as display math, and math in reasoning blocks renders through KaTeX; feedback icons sit at the far right of the assistant action row
- Accessibility: added page landmarks, a visually-hidden heading and a Skip to main content link; labelled sliders, switches, selects and message actions; removed nested interactive controls; hid inactive sidebars with `inert`/`aria-hidden`; and made the model picker keyboard-navigable (focus in the search field, arrow/Home/End, Escape returns focus) with labelled attachment controls
- Added dark and bright high contrast themes to the Chat AI brand theme chooser
- Mobile pass: sidebar "…" menus are portalled and placed within the viewport with keyboard navigation and focus return; hover-only row actions also show on touch devices; popovers keep an 8 px viewport margin and tooltips are clamped; the agent composer wraps, the agent header shows the agent name, the course meta chat uses `AppFrame`, landing and 404 pages scroll, and sidebar lists are preloaded before the app renders
- Expired-session notice stops looping and can be dismissed with its X button or Escape; the What's New panel shows a date/time last check, an info tooltip and a Meta-chat tutorial

## Version: v2.0.2 (17.12.2026)
Highlights:
- Agents now run through the SAIA engine's control plane (`/engine/agents`), with each session's OpenCode API version (`/v1` or `/v2`) taken from its service row, transient 502/503/504 retries and an `/info` to `/health` fallback
- Added an HPC project files panel to agents: project tree, downloads and previews, folder creation, move and delete, project quota, and 4 MiB chunked uploads with progress and cancellation
- Added the Slurm job expiry ("Slurm ends in …") and session status dots to the agent view, refreshed only while the tab is visible, with stable numbering for unnamed sessions
- The agent service (`saia-agent`) is no longer listed as a chat model, and agent access is checked against the engine's control route
- The backend now listens on loopback by default (127.0.0.1), refuses a non-loopback bind without `BACK_AUTH_TOKEN`, and restricts browser access with a `BACK_CORS_ORIGIN` allowlist
- Encrypted responses fail closed: an unexpected content type now raises an error instead of returning ciphertext
- Added GAIA course roles for learner and trainer views, with a Student/Trainer test switch and a role read from the signed-in profile
- Added a learner learning path, topic range bars, a progressive skill tree with a list view, adaptive practice sessions and a local mistake notebook
- Added teaching views for quiz question statistics and review, learning-page views and completions, and a materials-to-outcome analytics table with CSV export (aggregates only, withheld below five participants)
- Added a Course Meta chat across followed courses and a browser-local planner for exams, next steps and notes, plus a learning plan card and a session length selector
- Courses load from their own local `courseDirectory`, and unsubscribing a course now asks first and deletes its chats
- GAIA now allows the Agents section, enables external references and starts with the prescribed HTML rendering defaults under a new `html_rendering` brand lock; the GAIA sample enables sync and advanced mode
- HTML blocks and previews keep `<head>` scripts in their original order before body scripts, and the relaxed-mode warning sits next to the Strict/Relaxed switch
- The file preview can show Markdown and HTML source read-only with a Show source / Show preview toggle
- Arcana chats now require retrieval and citations for "explain X" questions, and Arcana collection links use `owner__name` so reloading a page no longer 404s behind Apache (old links still resolve)
- Mobile pass: pages share one `AppFrame` panel stack, one panel at a time on compact screens, a compact one-line footer, icon-only file browser actions, and full-screen settings and brand consent dialogs
- Restored focus rings and labels across the shell and darkened the light/dark accent, success and warning colours for contrast
- Added CI-aware performance budgets: the shared-runner profile allows 4000 ms load / 20 ms dispatch, `PERF_DEDICATED=1` keeps the 2000 ms / 8 ms limits, and every `PERF_*` variable still overrides its row
- `secrets/front.json.sample` now lists every supported option with its default (dropping two dead keys), and both the Chat AI and GAIA samples carry the display names SAIA reports for their model ids
- Added a Bubblewrap Trusted Web Activity setup under `twa/` for packaging the PWA as an Android app
- DeepSeek V4.1 Flash 1214 and Qwen4 35B A3B now offer their documented reasoning levels (none/low/high/max and off/low/high/xhigh) and default to reasoning effort 0

## Version: v2.0.1 (11.12.2026)
Highlights:
- Added per-chat data classification: a chat can be marked Confidential, which keeps external models, web search and MCP off, and a Privacy tab controls whether the switch is shown; a confidential chat always keeps it visible
- Added a public MCP server catalog with sign-in-type filters, OAuth sign-in and provider names, and OAuth servers are added only after a successful sign-in
- Restored the Agentic mode switch in GWDG Tools: off by default, stored per conversation, and choosing between the plain chat path and the browser agent over the same tool switches
- The Agents sidebar section no longer depends on MCP, service agents are listed and kept in sync, and loopback OpenCode agents always connect directly
- Added an Arcana page with a chat and an editor side by side, a docked file preview, in-place Markdown editing with reindexing, upload progress and index-state dots, tag filtering, owner/description fields, and sharing an Arcana as a read-only chat
- Arcana answers now cite the pages they quote, propose writes as approval cards, and download indexed Markdown; unavailable services offer a reload instead of a dead panel
- Added a GAIA courses sidebar section, nested course chats, a course skill tree, per-skill learning progress, randomized quiz options, course Arcana material and RAG tools, and a traced question path
- Courses load from a local persona directory, and `personaDirectory` in front.json serves the persona catalog from a folder instead of GitHub, in development and in the bundle
- Added a Files rail to chats without a workspace, over the chat's own storage tree
- Added a trash drop target and per-row trash action to the file navigator, and file sizes plus drag-and-drop uploads to the workspace file manager
- Mobile pass: the right panel replaces the chat instead of a 64 px strip, the footer wraps, the drawer starts below the header, the left sidebar header stays usable, and model capability icons are hidden in the header
- Module and feature gates no longer depend on unrelated switches, so the Agents sidebar can be shown while MCP stays hidden
- SAIA connectors dial the service only when a request arrives, the SAIA RAG drive uploads in 1 MiB chunks, and an oversized preview falls back to a download
- Removed the legacy Arcana REST proxy while the legacy gateway Arcana keeps working, and stopped registering read tools it cannot open
- Fixed the Chat AI footer links (Data Privacy, Terms of Use, Docs), dropped the "(ChatAI)" suffix, kept labels on one line, restored the footer's 12 px left inset, and put the Install app button before the theme switch with the same button padding
- Added `agentic_mode`, `data_classification` and `show_data_classification` to `secrets/front.json.sample`; `show_data_classification` now follows the deployment until a user flips the Privacy switch
- Fixed UGOE's external options, renamed the MPG brand id to `mpg-test`, and made brand model pins resolve aliases without falling back to an external model
- Added architecture briefing pages for GAIA courses, the public MCP catalog and Arcana Tools, plus documentation screenshots and new English/German guides

## Version: v2.0.0 (03.12.2026)
Highlights:
- The data-safety notice now opens on hover or click instead of covering the chat when a conversation loads and again on every model change; an external-model warning still opens by itself
- The Thinking icon in the model selector now follows the per-model configuration as well as the models endpoint, so it agrees with the reasoning setting in the settings panel
- Code in tilde fences (`~~~`) is left untouched by the LaTeX preprocessor, as backtick fences and inline code already were
- Added encrypted server synchronization of conversations, topics, settings, interface preferences, workspaces and agents via the SAIA filesystem
- Added an optional passkey that unlocks the sync vault without typing the passphrase, asked automatically after a reload and in any new tab while automatic sync is on; with automatic sync paused, the sidebar's "Sync now" unlocks on demand, plus a one-time offer to set it up
- A new browser now offers to set up the encrypted synchronization that already exists for the account, once per device
- Server synchronization now runs its automatic pass only from the active tab, so background tabs no longer duplicate it
- Added encrypted backups of the whole browser history as a single downloadable file
- Split Data settings into Manage data, Encrypted backup and Server synchronization sections
- Added bulk removal of all chats in Unsorted Chats
- Fixed replacing a locked sync vault and added a sidebar shortcut for the sync status, including a switch that pauses automatic synchronization
- Server synchronization now repeats an upload that was interrupted before its index fragment was published, instead of pulling older remote data over the newer local edit
- The sidebar sync button only turns green while automatic synchronization is on and the vault is unlocked; blue means paused or still locked, gray means not set up
- Added multi-session OpenCode agents with session creation, switching, renaming, removal, and nested subagent sessions
- Added agent workspace bridge access, local agent filesystems as workspace storage, and workspace file previews as full-height sidebars
- Expanded the Meta chat with agent/session access, workspace links, MCP management, cross-app search, and stateful what's-new checks across all sessions
- Added persistent agent forms, shell history, drafts, permission policies, and transcript exports
- Added collapsible code blocks and improved rendering for Typst, LaTeX, and TikZ content
- Improved workspace file operations, Git log previews, and agent filesystem metadata
- Added new tutorials and expanded English and German localizations

## Version: v1.0.2 (08.10.2026)
Highlights:
- Code refactor and cleanup
- Improved usage display for org admins
- Fixed issues with some reasoning efforts and models
- Fixed multiple latex rendering issues and bugs

## Version: v1.0.1 (24.09.2026)
Highlights:
- Support reasoning effort for external models
- Internal and external filter in model selector
- Added tour support for mobile view
- Added fork chat button for user messages
- Updated npm packages
- Bug fixes

## Version: v1.0.0 (03.09.2026)
Highlights:
- Redesigned UI to be more intuitive and follow conventions for main elements 
- Added reasoning effort configuration for supported models
- Added topics instead of folders to organize chats, with custom icon and colors
- Bug fixes

## Version: v0.9.4 (21.05.2026)
Highlights:
- Upstream error messages stored and shown permanently
- Parses and displays cost statistics from /user endpoint
- Added docling processing support for .docx files 

## Version: v0.9.3 (24.04.2026)
Highlights:
- Added speech generation for received messages
- Improved message editor
- Clarified tool usage, disabled for external models
- Increased modularization for developers
- Bug fixes

## Version: v0.9.2 (22.01.2026)
Highlights:
- Added folders and search for organizing and finding conversations
- "Suggest user prompts" option to provide follow-up message suggestions
- New "summarize conversation and replace" button
- Developer can individually enable/disable UI modules, including "tools", "memory", "suggest prompts"
- Fixed and improved several tools, including arcana, web_search, and audio_generation
- Improved audio generation model
- Basic support for audio input and transcription via tools using whisper
- Possible to select and copy UI text in multiple areas
- Bug fixes

## Version: v0.9.1 (15.12.2025)
Highlights:
- Storing and denoting model name as well as token usage for each message
- Redesigned tools menu with support for additional tools
- Added UI indicator for private vs. non-private mode when using external models and services
- Bug fixes and improvements to localizations and usability

## Version: v0.9.0 (18.09.2025)
Highlights:
- Redesigned UI with the ability to collapse the left and right sidebars for maximum chatting space. Optimized for smoothness and arbitrarily large conversations and attachments.
- New model selector in the top center with the ability to display more models at once. Switched default model to Qwen 3 30B A3B Instruct 2507 for tool support and performance.
- Audio input with supported models, such as Qwen 2.5 Omni 7B model
- Support for GWDG tools to extend models' capabilities (works well with Qwen 3 30B A3B Instruct 2507)
  - Web search tool with Google
  - Image generation and modification
  - Speech generation
  - Arcana/RAG with any GWDG-local model
  - Support for external MCP Server
  - Realtime updates as tools are being used
- User can now backup all data in a single JSON file with the "Export Data" button in the user settings
- Small improvements, including better code sanitization to prevent cross-site styling, smoother auto-scrolling, new menu to navigate to other AI services, unified attach button, and more

## Version: v0.8.1 (03.07.2025)
Highlights:
- New "memory" feature: Chat AI can learn and remember relevant details from all conversations
- Memory is only stored locally in the browser
- Can now type in model selection menu to search for specific models
- Customizable global "timeout" to prevent endless-loop responses
- Added Latex rendering option besides Markdown and Plaintext
- Default settings can now be defined in configuration file
- Fixed rendering bug in last line of text before references
- Generated arcana links now open a new conversation

## Version: v0.8.0 (04.06.2025)
Highlights:
- Added selectable Personas in the UI, loaded from https://github.com/gwdg/chat-ai-personas
- "Info" messages supported in imported conversations and personas
- Simplified running and configuring Chat AI as standalone UI, compatible with SAIA API key
- Improved import/export function for conversations

## Version: v0.7.4 (19.05.2025)
Highlights:
- Fixed syncing issues when multiple Chat AI tabs are open
- Updated URL parsing for arcanas

## Version: v0.7.3 (24.04.2025)

Highlights:
- Settings panel replaced with hideable sidebar
- Attachments displayed as boxes with thumbnails in prompt
- Added attachment support for more file types
- Version number displayed in footer
- "key" field removed from arcana settings

## Version: v0.7.2 (15.04.2025)

Highlights:
- Fixed text attachments display with comprehensive support for all functionalities: resend, edit, and undo.
- Added support for more file types for attachment
- Updated references format as per RAG requirements.
- Fixed issues with LaTeX, code, and markdown renderings.
- Added a feature to choose the rendering mode of the response.
- The preview of the responses can be downloaded as a PDF.
- Fixed UI scrollbar issue when editing text.
- Resolved multiple tab/window issues.

## Version: v0.7.1 (26.02.2025)

Highlights:
- Support for video input
- Updated logo file
- Improved support for arcanas
- Improved markdown and LaTeX rendering
- Added support for more file type attachments
- Added support for PDF processing using docling
- Added image and text attachment previews
- Smoother response display
- Improved support for multiple conversations
- Added edit button for responses
  
## Version: v0.7.0 (18.12.2024)

Highlights:
- Support for arcanas
- Support for multiple conversations.
- Added profile window
- Improved LaTeX rendering with simplified code and markdown fixes.
- UI Support for scale-to-zero models.
- Model status popups for unavailable models.
- Code copy button added for responses.
- UI fixes: Responsive width, improved profile pop-ups, and settings flow.

Fixes:
- Retry button path fixed.
- LaTeX bugs resolved and libraries optimized.
- Markdown handling improved.
- First name typo corrected.

## Version: v0.6.3 (23.10.2024)

Features:
-   Token limit removed: No more restrictions on the number of tokens.
-   Image upload feature: You can now upload images with an exportable option. Images can be added by copy-pasting from the clipboard or via drag-and-drop functionality.
-   CSV upload: Users can now upload CSV files directly.
-   Model status indicator: Added a point system that shows the status of models (e.g., active, loading).
-   Temporary model execution: Users can run available models temporarily, even if they are not active.

UI Updates:

-   Clipart addition: Added clipart of an image near the model selection section to indicate where image uploads are allowed.

## Version: v0.6.2 (10.10.2024)
- Updated models API endpoint to /models

## Version: v0.6.1 (04.10.2024)

Features:
- Sharing model and settings with base64-encoded URL parameter
- Importing external settings, i.e., personas

UI Updates:
- Made scrollbar for model selection more visible
- Fixed header issue on tablet-size screens
- Improved overall design of options section

## Version: v0.6.0

### Memory and Performance Improvements:
- **Memory leak resolved**: Issue caused by using `rehype-highlight` was fixed by switching to `react-syntax-highlighter`.
- **Removed unwanted libraries**: Unnecessary libraries were removed to improve performance and reduce bundle size.

### UI and View Enhancements:
- Zoom down to 90%: Adjusted view for better user experience and interface visibility.
- Minor UI changes:
    - Resolved clear history toast issue.
    - Removed edit button from the system prompt UI.
    - Added "Do not show again" option to clear history.

### Feature Enhancements:
- Top_p and Temperature slider added:
    - A slider for `top_p` allows users to adjust the total probability distribution for next token selection, similar to temperature.
    - Fixed and improved sliders for `temperature` and `top_p` to allow for easier customization.
- Custom configuration page integrated: Separate page for custom configuration of `temperature` and `top_p` merged into the main page for a seamless experience.
- Export and Import functionality: Users can export the settings for `temperature` and `top_p` as a JSON file. Imported settings will automatically configure the interface.

### PDF and TXT Export:
- **PDF beautification completed**: Improved the look and layout of exported PDF files.
- **Endnotes with export**: PDF and TXT exports now include `temperature`, `top_p` and model name in the endnotes.

### Additional Features:
- **Prompt resending/editing**: Users can now resend or edit prompts for better control.
- **Unwanted announcement bar removed**: Cleaned up the interface by removing unnecessary elements.

<hr>

## Old Version Information

### Version: v0.5.1
- Bug fixes
- Polished UI

### Version: v0.5
- Decoupled proxies
- Service announcement
- Bug fixes and cleanup

### Version: v0.4.2
- Security patch for proxy
- Conversation save/load bug fixes
- Improved error messages

### Version: v0.4.1
- Bug fixes
- Minor UI cleanup

### Version: v0.4
- Website now running in production mode (much faster)
- Better error handling on frontend and backend
- Bug fixes

### Version: v0.3.2
- UI changes, progress loading
- Model names fixed
- Bug fixes

### Version: v0.3.1
- Added initial DB file
- Ask for mic permission
- Cleaner UI
- Readable model names

### Version: v0.3

#### Design:
- Rebranded as Chat AI
- Responsive design
- Light/dark mode
- English/German interface

#### Features:
- Change system prompt for internal models
- Change temperature for internal models
- Load/save chat history
- API service
- Admin visualization with Prometheus
- Dump/restore database
