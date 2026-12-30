Add a single managed background browser window to the Chat AI browser
extension. New tabs opened by `browser_open` default to this unfocused
extension-owned window (pass `background: false` to use the active window), and
its extension-created tabs are managed without Ask/strict confirmation while
blocked sites, always-ask rules and Never still apply. If the user closes the
window, the next call creates a replacement without asking.
