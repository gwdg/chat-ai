Fix reloading an Arcana collection page behind Apache.

The page link wrote the collection reference as `/arcana/alice%2Fpapers`. Apache
keeps `AllowEncodedSlashes off` by default and answers any URL that carries an
encoded slash with a bare `404 Not Found`, so opening the page worked (the
client navigates without asking the server) while a reload never reached the
app. The link now writes the storage spelling `/arcana/alice__papers`, and the
page resolves both that and the older encoded-slash form, so existing bookmarks
keep working wherever the server lets the request through. `arcanaPageHref`
(the collection links the Meta chat and the agent tools report) uses the same
segment.
