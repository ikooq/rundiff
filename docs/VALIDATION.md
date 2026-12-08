# v0.1.0 validation record

Validation is in progress. This file records observed results, not a release claim.

## Deterministic checks

- Integration-stage `npm test`: 30 tests passed after merging comparison core and applying review fixes.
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

## Review and report smoke

- Independent code review identified and verified fixes for nonexistent calendar dates and secondary API limit classification.
- Repeat-attempt comparisons now warn that job presence and elapsed time can describe only a partial rerun.
- A second reviewer fetched real `actions/runner` run 47853886128 attempts 1 and 2: 8 jobs each, 186 vs 175 seconds. Missing step durations were reported as unknown.
- Chromium opened the generated real-data HTML report over a local preview server and displayed 3,065 job/step rows. The loaded report remained readable with the browser network disabled.
- Browser automation blocks direct file-protocol navigation, so the report browser smoke used local HTTP. The generated source has no scripts or external resources; deterministic tests check this boundary.
- The local antivirus injected a Kaspersky script into HTTP responses; the report CSP blocked it. Associated third-party console messages are environment noise, not application-origin exceptions. Do not weaken CSP to permit the injection.

This is one live smoke check, not evidence that every public workflow format has been exercised. Anonymous limits and later upstream changes can affect replay.
