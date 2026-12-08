# v0.1.0 validation record

Validation is in progress. This file records observed results, not a release claim.

## Deterministic checks

- Integration-stage `npm test`: 28 tests passed after merging comparison core.
- Coverage includes wall time vs parallel jobs, renamed/reordered steps, duplicate names, unknown/zero timings, schema boundaries, pagination, explicit attempts, malformed API responses, HTTP errors, import size and JSON errors, HTML escaping, and static-server path restrictions.
- Remaining release checks: integrate the UI branch, verify the full app in a browser, build the static site, and verify remote CI.

## Live GitHub pair

Command:

```sh
npm run smoke:live -- https://github.com/actions/setup-python/actions/runs/47743795977/attempts/1 https://github.com/actions/setup-python/actions/runs/47980032370/attempts/1
```

Observed on 2026-12-08:

- Both attempts loaded anonymously using API version 2026-03-10.
- Each attempt contained 306 jobs, requiring four jobs pages per run.
- All 306 job pairs compared; no comparison warnings.
- Baseline elapsed time: 211 seconds. Candidate elapsed time: 268 seconds. Difference: +57 seconds (+27.01%).
- JSON snapshots and standalone report were generated under ignored `work/live/`, not committed as fixtures.

This is one live smoke check, not evidence that every public workflow format has been exercised. Anonymous limits and later upstream changes can affect replay.
