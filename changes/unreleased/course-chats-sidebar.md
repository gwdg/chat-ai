# Course chats live under their course in the sidebar

Chats started from a course now carry the course id on their persona and are
rendered nested below that course in the sidebar, instead of appearing in the
Chats section. Each course row can be folded like a topic group and shows the
number of chats it holds.

The sidebar's New chat control keeps the course context: on a course page or in
a course chat it starts another chat of the same course. A course whose
subscription was ended still appears while it owns chats, so those chats stay
reachable. Unsubscribing now asks for confirmation and deletes the course's
chats, because they have no home in the Chats section.
