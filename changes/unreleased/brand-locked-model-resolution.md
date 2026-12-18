Make a brand-locked model resolve to the id the deployment actually offers.

- A GAIA chat could answer `404 Unknown model/service`: the brand pins an ordered pair of
  equivalent ids (`deepseek-v4.1-flash-1017`, `bridge/deepseek-v4.1-flash-1017`) and the app sent the
  bare spelling while the gateway listed only the bridge one.
- `apis/modelIds.js` now caches the `/models` rows and exposes `pickOfferedModel` (async) and
  `peekOfferedModel` (cache only, for synchronous defaults).
- `getDefaultSettings` seeds the offered row, `useUpdateModelsData` and `ModelSelectorWrapper` replace
  a stored default/open chat with it, and `useSendMessage` resolves it again before every send, so
  neither a persisted profile nor an imported conversation can put the unoffered spelling on the
  wire. Which equivalent id wins follows the brand's order.
