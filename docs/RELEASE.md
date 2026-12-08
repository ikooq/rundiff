# RunDiff v0.1.0 release preparation

## Release gate

- Run `npm run check`, `npm test`, and `npm run build` from a clean checkout on Node 22+.
- Exercise the demo, two public run URLs, an explicit rerun attempt, JSON import, and standalone report export in a browser.
- Check mobile layout and keyboard operation. Verify that untrusted text is inert.
- Confirm anonymous API limits are explained, and missing timings remain unknown.
- Check README screenshots against the actual app. Run `npm run smoke:live -- BASELINE_URL CANDIDATE_URL` on a completed pair.
- Inspect CI before tagging. Record actual results in VALIDATION.md; do not treat a successful build alone as release approval.

## Publishing a demo on GitHub Pages

The application is a static site. No API keys, backend, npm install, or bundler are needed.

1. Run `npm run build`. The generated `dist/` directory contains only public app assets.
2. In repository Settings → Pages, select GitHub Actions as the deployment source.
3. Add a deployment workflow using checkout, setup-node 22, the verification commands above, configure-pages, upload-pages-artifact with `path: dist`, and deploy-pages.
4. Give only the deployment job `pages: write` and `id-token: write`; use the `github-pages` environment.
5. Verify the published project path, including module and CSS URLs, before adding the demo URL to README.

Deployment is intentionally not enabled by the foundation workflow. These are publishing instructions, not a claim that a public demo exists.

## Draft release notes

RunDiff compares two GitHub Actions runs directly in your browser. See which jobs and steps changed duration or outcome, explore a synthetic demo, import schema-versioned snapshots, and export a script-free HTML report.

Limitations: public github.com runs only for live fetching; anonymous API quotas apply. Step matching uses exact unique names and never guesses duplicate matches or renames. Added/removed indicates presence in the selected attempt, not necessarily a workflow definition change. Reruns can contain only selected jobs. Run elapsed time ends at the latest known non-skipped job finish and can cover a partial rerun; it is not billed runner time. Timing differences do not prove a cause. JSON imports must use RunDiff schemaVersion 1.

## Launch drafts (do not auto-post)

Show HN title: `Show HN: RunDiff – compare two GitHub Actions runs in your browser`

Post outline: describe one actual slow-run investigation, show the two-link flow, include a working demo and source link, explain how it differs from ghadiff, and acknowledge timing variability and rate limits. Do not invent a personal incident, benchmark, user count, or star-growth forecast.

Technical article outline: how attempt-specific jobs pagination works; why updated_at is not a completion timestamp; how unique step-name matching handles inserted steps; what the report can and cannot establish.

After release, seek feedback in relevant developer communities according to their current posting rules. No promotional messages have been sent.
