# Show the privacy and agentic defaults in the sample config

`secrets/front.json.sample` now carries the two conversation defaults that a
deployment can set and the user preference that hides the privacy control:

- `default.agentic_mode` (built-in `false`); `true` runs a new chat through the
  browser agent instead of the plain chat path.
- `default.data_classification` (`"public"` or `"confidential"`) sets the
  starting value of a new chat; leaving it out keeps the brand's own default.
- `userSettings.show_data_classification` (built-in `true`) is the Privacy tab's
  "Show the data classification switch" default, so a deployment can hide the
  switch above the chat until a user turns it back on.

The README's `default` and `userSettings` entries name the keys, and a unit test
pins that a deployment value reaches a new conversation.
