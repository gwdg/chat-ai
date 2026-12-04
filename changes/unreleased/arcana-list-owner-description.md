Arcana Tools: `list_arcanas` now prints each readable collection as its own
block with the Arcana reference, owner and full description, instead of a single
`- owner/name: description` line. A chat that holds several collections gives
the model the owner and the complete description of every one, so it can pick
the right collection without guessing, and a collection without a description
is marked `(none)` rather than left blank.
