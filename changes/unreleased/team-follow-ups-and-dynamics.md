# More capable AI team members, follow-up prompts and clearer controls

- **Search and evidence-aware room rules.** Team members gain a bounded read-only `search_files`
  tool next to `list_files`/`read_file`. The room rules now name transcript speaker labels, require
  staying in the member's role, building on the round instead of repeating it, and separating file
  evidence from inference. Each member gets the key point of who already answered, and the chair sees
  member roles and round notes before choosing the next speaker.
- **Clickable follow-up prompts.** When a team round ends, the chair (or a small fallback call for
  one-member and cap-ended rounds) proposes up to three follow-up prompts in the user's voice. They
  render under the last team answer; clicking one inserts it into the chat prompt without sending it.
- **Clearer team controls.** The per-member play button is now blue instead of grey.
- **Dynamics covered by tests.** New tests run virtual groups (science trio, creative pair with a
  PASS, direct and assistant @mentions, teammate handoff, single-member click, capped round, Team
  active on/off and a silent chair) and assert turn order, no repeated PASS bubble, suggestions
  stored on the round, and automatic/manual switches.
