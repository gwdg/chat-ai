# Let `show_data_classification` follow the deployment

`userSettings.show_data_classification` was stored in the profile as `true`,
which redux-persist restored on every existing browser, so setting it to
`false` in `front.json` only reached brand-new profiles.

- The stored value is `null` ("follow the deployment") by default. Hiding the
  switch in `front.json` now reaches an existing profile, while a flip of the
  Privacy tab switch stores an explicit `true`/`false` that always wins.
- Redux migration 12 turns the old stored `true` into `null`; an explicit
  `false` is kept, so a user who hid the switch keeps it hidden.
- A chat that is already confidential still always shows its switch: the
  preference can only hide it before the chat is classified.
- The Meta chat's own settings summary reports the same effective value.

The README describes the new meaning; a deployed `front.json` needs a rebuild
or restart to pick up a changed value.
