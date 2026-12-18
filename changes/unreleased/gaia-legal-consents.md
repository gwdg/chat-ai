# Align GAIA legal pages and consent gate with the current GAIA terms

- Update the GAIA about pages for the app's actual features (courses, worked examples, LLM judge, tutor, Arcana material and answer verification, learning progress).
- Ship local terms, privacy, consent and declaration pages under `/legal/*`, linked from the footer, about page and consent gate.
- Bump the GAIA consent gate to `2026-10` with the current rules and assurances, full consent wording, declaration links and the `usage_analysis` objection control (stored on the device, like the other consents).
- Document truthfully that chats and files are browser-local, and that survey/FlexNow links and server-side usage analysis are not connected in this app yet; keep the research consents and the `advanced_logging` gate for `saia-gaia` progress and feedback transcripts.
- `gaia-tutor` inherits the updated pages, links and gate from `gaia`.
