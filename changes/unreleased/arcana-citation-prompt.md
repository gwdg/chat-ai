Arcana chats must retrieve and cite for explanation questions

The browser agent and the Arcana page chat now tell the model explicitly that
"explain X" / "erklär mir X" is a question about the material: search first and
cite at least one passage a tool returned. It may only cite files and pages the
tools reported, so general knowledge is not presented as course content.

This addresses the recurring "no references for explain X" incident (#551) and
reduces wrong citations (#500) without changing the retrieval service. A
regression assertion covers the Arcana system prompt; the normal chat prompt
change is a string and is covered by the agent build.
