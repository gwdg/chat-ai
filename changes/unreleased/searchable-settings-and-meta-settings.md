# Searchable settings, and the Meta chat can change every setting

Follow-up to the experience levels: the settings dialog gained a search, the duplicated Experience
heading is gone, a help card no longer closes the dialog, and the Meta chat can now write the settings
it could only read.

- **Settings search.** The field above the tab rail matches an option's label and description across
  every tab the deployment offers. Level-hidden options are found too, marked with the level that
  shows them: choosing one opens its area, reveals the hidden block for that visit and scrolls the
  option into view. The two Experience switch groups are routed to the level cards instead, because
  their reducers refuse a change below Advanced. Modules, brand locks and deployment gates still
  filter the list, so the search never offers something the dialog would not render at all.
- **One "Experience" heading.** The tab header and the section used to print the same title and two
  slightly different descriptions; the section now starts with the "Compare levels" link and the tab
  header carries the merged description.
- **"Compare levels" keeps the dialog open.** Help links inside the settings open their reference card
  as an overlay, so the reader returns to the same tab. Every other dialog still replaces the current
  one.
- **The Meta chat covers every user setting.** `SET_SETTING` now accepts the default model, the
  default memory group and the account-wide interface preferences (dark mode, brand theme, chat
  sorting and grouping, the welcome tour, the sidebar usage figure and all eight confirmation
  warnings), applied to the `interface_settings` slice and revertible from the action card. Memory
  groups have their own `MEMORY_GROUP` marker (add, rename, delete); deleting a group moves its
  memories to the standard one. Consent records (`agree_web_search`, brand consents) and window state
  stay the user's own, and end-to-end encryption keys are still imported only in Settings →
  Encryption.
- The default model is stored as the `/models` row, validated against the offered models when the
  card is applied, and a model the brand pins is refused at proposal time.
