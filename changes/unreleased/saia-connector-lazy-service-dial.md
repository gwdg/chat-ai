# SAIA connectors dial the service only when a request arrives

The in-process connectors in `saia-rag-cli`, `saia-fs`, `saia-feedback` and
`saia-gaia` opened the local service connection together with the registry
tunnel. A pooled tunnel then waited up to four minutes for the registry to route
a request, but the service closes an idle connection much earlier (Hypercorn's
default keep-alive timeout is 5 s). So the registry almost always popped a tunnel
whose service side was already half-closed, sent the request, saw the tunnel die
and retried against the next stale one.

That retry chain is the 25–42 s stall measured on every 1 MiB upload chunk (the
same request answers in milliseconds against the service directly), and why an
upload looked stuck at 0 % while the service had already stored the file.
The connectors now dial the service after the first bytes arrive from the
registry, exactly like the generic `saia-engine/saia-connector`. `saia-rag-cli`
pins this with `test_the_service_is_dialled_only_when_a_request_arrives`.

Restart the service (`make saia`) to load the fixed connector; nothing changes in
the deployment configuration.
