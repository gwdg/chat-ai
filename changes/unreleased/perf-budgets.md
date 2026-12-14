Add CI-aware browser performance budgets

`npm run test:perf` builds the mocked production bundle, serves it, and measures
cold load, settings click-to-visible, 120 prompt updates (dispatch and frame
p95/max) and the longest main-thread task. CI runs a "shared runner" profile
with doubled budgets (4000 ms load, 20 ms dispatch) because the measured numbers
on a loaded runner already exceed the dedicated-machine limits on unchanged
bundles; `PERF_DEDICATED=1` keeps the tight 2000 ms / 8 ms numbers when the job
has its own machine, and every `PERF_*` variable still overrides its row. Each
run records the profile and the budgets it used in the report annotations.
