// Callback page for the MCP OAuth flow (public/oauth-callback.html).
//
// The authorization server redirects here with `code` and `state`. The opener
// receives the payload via postMessage when the browser preserved
// `window.opener`; the localStorage slot is the fallback for servers or
// browsers that apply COOP. `mcpOAuth.ts` validates the state and exchanges the
// code; this page never talks to the authorization server itself.
(() => {
  const params = new URLSearchParams(window.location.search);
  const payload = {
    type: "chatai:mcp-oauth",
    code: params.get("code") || undefined,
    state: params.get("state") || undefined,
    error: params.get("error") || undefined,
    error_description: params.get("error_description") || undefined,
    timestamp: Date.now(),
  };

  try {
    localStorage.setItem("chatai:mcp-oauth-callback:v1", JSON.stringify(payload));
  } catch {
    // Storage can be unavailable; postMessage still works in most browsers.
  }

  if (window.opener && !window.opener.closed) {
    try {
      window.opener.postMessage(payload, window.location.origin);
    } catch {
      // The opener belongs to another origin or has been closed.
    }
  }

  const status = document.getElementById("status");
  if (status) {
    if (payload.error) {
      status.textContent =
        payload.error_description || payload.error || "The sign-in failed.";
    } else if (payload.code) {
      status.textContent = "Sign-in complete. This window closes automatically.";
    } else {
      status.textContent = "The server did not return an authorization code.";
    }
  }

  // A window opened by script may close itself. If it cannot, the message
  // above tells the user what happened and the link returns to the app.
  window.setTimeout(() => {
    try {
      window.close();
    } catch {
      // ignore
    }
  }, 600);
})();
