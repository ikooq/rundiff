# Contributing to RunDiff

Thanks for helping make GitHub Actions comparisons easier to understand. Bug reports with reproducible public runs, accessibility feedback, and focused pull requests are welcome.

## Report an issue

Search existing issues first. For a bug, include the steps you took, what you expected, what happened, your browser, and whether you used public run URLs or imported RunDiff snapshots. A pair of **public** run URLs is especially useful for timing or rerun issues. Never paste tokens, private run data, or confidential logs into an issue. You can instead provide a small synthetic example using the [snapshot schema](docs/CONTRACT.md).

Timing differences are observations. If a comparison looks wrong, describe the displayed values and the relevant GitHub timestamps or job states; avoid assuming a root cause from a duration alone.

## Make a change

RunDiff uses browser JavaScript modules and Node.js 22 or later. There are no package dependencies or build tools to install.

```sh
git clone https://github.com/ikooq/rundiff.git
cd rundiff
npm start
```

Before proposing a pull request, run:

```sh
npm run check
npm test
npm run build
```

Use focused commits and explain the behavior changed, how you verified it, and any remaining limitations. Add a meaningful test when changing comparison logic, GitHub API handling, import/export, URL parsing, or a security boundary. For a UI change, also check keyboard use and a narrow screen. The [module contract](docs/CONTRACT.md) explains the snapshot format and comparison semantics.

Keep imported and API text inert in the interface and exported reports. Do not commit credentials, private snapshots, or captured workflow logs. RunDiff does not execute workflow content.
