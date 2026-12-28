# Refresh catalogue profiles and remove shared room rules

Catalogue members now store their catalogue id, language and prompt hash; existing untouched rows
are upgraded to the enriched character profiles automatically (exact legacy prompt hashes are
recognised), while user-edited or custom prompts are left alone. The shared room-rules block is no
longer appended to member system prompts, so each character answers from its own profile. Automatic
follow-ups are always generated from the last speaker's profile instead of the chair's generic
suggestions.
