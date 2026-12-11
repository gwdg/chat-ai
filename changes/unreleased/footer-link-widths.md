# Keep footer labels on one line

The desktop footer put the link row in a fixed `3vh` box with
`overflow-hidden`, so a label that wrapped (German "Datenschutz" at narrow
desktop widths, and any label next to the version string) had its second line
cut off and pushed the neighbouring links around.

- A link label never breaks mid-word now (`whitespace-nowrap`); the row grows
  to its content (`min-h-[3vh]` instead of a fixed height) and wraps between
  links, and the version block only takes the width it needs. The language,
  theme and tutorial controls stay aligned at the right edge.

Checked with screenshots at 1440, 1024, 800 and 390 px in English and German.
