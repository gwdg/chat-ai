# Team discussion paradigms

- Add a per-workspace AI team discussion paradigm inspired by MALLM: **Shared (memory)** keeps the
  original chair-led round where every member sees the full transcript; **Relay** shows each member
  only the conversation plus the previous answer; **Independent reports** asks enabled members
  one after another without showing each other's answers or making chair calls; **Debate**
  alternates speakers and asks each to challenge the previous answer.
- The Team tab exposes the selector with a short explanation, and the round cost line notes when no
  chair call is made. The paradigm travels in the workspace sync/backup record and is optional, so
  old records keep their hash and default to memory.
- The Meta chat reads the paradigm in `list_team_members` and can propose `TEAM_MEMBER` op
  `paradigm` through the confirmable card.
