Require a successful OAuth sign-in before adding a server, and show the provider.

An OAuth server is only added after the popup sign-in finishes; a cancelled or
failed flow leaves the global list untouched, both from the catalog and from the
manual form. The catalog also lists the OAuth providers of the visible group,
and the manual form can read the advertised authorization server, its scopes and
whether self-registration is supported before starting the flow.
