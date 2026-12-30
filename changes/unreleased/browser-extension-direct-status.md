Omit `browser_status` from the browser extension's direct-mode tool list, since
direct Chat AI access is only possible while the extension is installed and
allows the page. The standalone MCP relay keeps the tool. Removed the now
unneeded front-end special cases that always allowed and hid it from the
permission editor.
