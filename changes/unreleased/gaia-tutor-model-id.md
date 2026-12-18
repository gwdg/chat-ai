Fix the GAIA course tutor answering `404 Unknown model/service`.

- A brand may pin several equivalent model ids (`deepseek-v4.1-flash-1017` *and*
  `bridge/deepseek-v4.1-flash-1017`), because a gateway exposes the same model under either
  name. The worked-example tutor sent the first candidate blindly, so a deployment that lists
  only the bridge spelling failed every tutor turn.
- `apis/modelIds.js` reads `/models` once (5 min cache) and the tutor now sends the pinned id
  that deployment actually offers, falling back to the preferred pin when the lookup fails.
