Brand model pins can list equivalent model ids, and a missing pin no longer falls back.

`restrictions.models.fixed` now accepts a string or an ordered array of ids, so a brand can name the same model under each gateway name it is exposed as (`deepseek-v4.1-flash-1017` *and* `bridge/deepseek-v4.1-flash-1017`). The GAIA brand uses this; previously its un-prefixed pin did not match a bridge-fronted local stack, the chat silently fell back to `bridge/claude-fable-5` (`external: true`), and the course quiz/page function tools were never attached.

The selector now picks the first offered id from the list. If none is offered, or the only fallback would be an external model, it reports `model_selector.unavailable` and keeps the stored model instead of switching the chat behind the user's back.
