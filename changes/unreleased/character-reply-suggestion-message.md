# Character reply suggestions are a normal undoable team message

Asking a character for a reply proposal now creates its own assistant message with the character's
name and colored left rule, carrying the clickable `meta.teamSuggestions`. The existing Undo button
removes that suggestion message one click at a time like other team replies instead of mutating an
earlier assistant message. Core-model sharing formats such suggestion messages as a bulleted
"Suggested replies" note.

The member row's lightbulb suggestion button now sits left of the enable switch, and the whole row
uses a light tint of the character's color instead of only a small color dot.
