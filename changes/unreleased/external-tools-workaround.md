Drop tools for external models that enable reasoning.

External models reject function tools combined with `reasoning_effort` on
`/chat/completions` ("To use function tools, use /v1/responses or set
reasoning_effort to 'none'"). Until the Responses API is used, an external
model whose selected reasoning level is anything other than `none` now goes
out without tools on the plain chat path (`chatCompletions.jsx`) and in the
browser agent (`runAgent.ts`). External detection covers the `/models`
`external` flag, the "(External)" name marker and the backend's id rule
(`openai-*`/`claude*`), so the Meta chat's id-only model still matches.
