# Team messages use a header above the answer, not an indented inline label

A team or consultation answer now prints its speaker name (and consultation badge) as a block header
above the content, and the content itself uses the full message width. The old floated `Name: …`
label and its `pl-2` indent are gone; the member's coloured `border-l-2` clamp around the block
stays, so a reply is still recognisable at a glance without costing horizontal space.
