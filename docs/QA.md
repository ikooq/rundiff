# Release QA Report (v0.1.0)

Performed on branch `feat/release-qa` (branched from `origin/main` at `c117b68`) on 2026-12-08.

## What Was Checked and Commands

1. **Syntax & Automated Test Suite**
   - `npm run check` (`node scripts/check.js`): syntax-checked 22 JavaScript files.
   - `npm test` (`node --test`): ran all 33 existing unit and integration tests covering:
     - `compareRuns` core logic (parallel jobs wall time, missing/invalid/nonexistent timestamps, skipped/cancelled states, zero durations and zero-baseline percentage, duplicate/ambiguous names, reordered steps, schema validation, immutability).
     - GitHub client (`src/github/client.js`, `src/github/snapshot.js`): URL parsing, explicit rerun attempts, pagination, truncated/inconsistent pagination, HTTP 404, primary/secondary rate-limit errors, network errors.
     - Import/export & server (`src/io/report.js`, `src/samples/demo.js`, `scripts/serve.js`): malformed JSON, 10 MiB / 20,000-item caps, HTML escaping of untrusted strings, standalone report without scripts or external resources.
     - UI helpers (`src/ui/format.js`, `src/ui/sort.js`, `src/ui/status.js`): stable non-mutating sorts, unknown/zero timing bars, prototype-shaped status strings, unsafe hyperlink refusal.

2. **Real Browser QA (Chromium via browser subagent on `http://127.0.0.1:4179`)**
   - Served via `PORT=4179 node scripts/serve.js`.
   - Verified initial empty state, `"Try example"` demo (4 jobs, summary, enabled `"Export report"`), and 0 console/page errors.
   - Verified keyboard navigation and visible focus (`ArrowRight` to expand 4 steps, `Escape` to collapse, `ArrowDown` to move focus to the next job's step-toggle button with high-contrast focus ring).
   - Verified mobile viewport (`390x844`): no horizontal overflow (`scrollWidth <= innerWidth`), step expansion functional.
   - Verified live public GitHub Actions comparison: `https://github.com/actions/runner/actions/runs/47853886128/attempts/1` vs `https://github.com/actions/runner/actions/runs/47853886128/attempts/2` loaded 8 jobs, 16 warnings (rerun-attempt notice + unknown step durations), −11 s (−5.9%), 0 console errors.
   - Verified stale-result handling on invalid URLs and empty required URLs.

## Found Defects and Fixes

1. **Stale comparison result remained visible after form validation error**
   - **Symptom**: When a comparison (e.g. `"Try example"`) was already displayed and the user submitted the form with an empty required URL (e.g. Baseline filled with `"https://example.com/invalid"`, Candidate empty), `src/ui/app.js` displayed `"Enter a candidate URL."` but left the previous comparison result visible and `"Export report"` enabled.
   - **Fix**: In `src/ui/app.js` (form `submit` handler), when `!check.ok`, cleared `state.comparison = null`, cleared `state.expanded`, and called `renderResults()` and `syncActions()` so stale results are removed and `"Export report"` is disabled.
   - **Verification**: Re-tested in Chromium on `http://127.0.0.1:4179` — confirmed `"Enter a candidate URL."` appears, `"No comparison yet"` is shown, `"Export report"` is disabled, and 0 console errors occur.

## Check Results

- `npm run check`: **22 files passed** (0 errors).
- `npm test`: **33/33 tests passed** (0 failed, 0 skipped) after the fix.
- Browser QA: **all checked flows passed** with **0 console/page errors**.

## Unchecked Scenarios and Limitations

- **Live rate-limit exhaustion (403/429)** and **live 404** were not triggered against `api.github.com` in the browser session; these paths are covered by mocked tests in `test/integration/client.test.js`.
- **File-protocol (`file://`) opening** of exported HTML reports was not automated due to browser automation restrictions on `file://` navigation; standalone report structure (no scripts/external resources) is verified by `test/integration/io.test.js`.
- **Large (>10 MiB) JSON file upload** in the browser UI was not manually uploaded; size and item-count limits are verified by `test/integration/io.test.js`.
