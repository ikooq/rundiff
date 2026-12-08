# RunDiff

Compare two GitHub Actions runs and see which jobs and steps got slower.

**Status: project foundation. The application is not implemented yet.** RunDiff is a working name.

## First release

- Paste two public GitHub Actions run URLs to compare completed runs.
- See job and step durations, status changes, and added or removed items.
- Try a built-in synthetic example without authentication or API calls.
- Import normalized JSON snapshots and export a standalone HTML report.
- Process imported files in the browser; no backend or paid API.

Timing differences are observations, not proof of a root cause. Runner variability, missing timestamps, skipped steps, and reruns must remain visible.

## Development

The first version uses browser-native JavaScript ES modules, HTML, and CSS, with Node's built-in test runner. No dependencies or build step are required. The app and development server will be added during implementation.

- Product scope and shared interface: [docs/CONTRACT.md](docs/CONTRACT.md)
- Ownership and integration: [docs/PLAN.md](docs/PLAN.md)
- Agent instructions: [AGENTS.md](AGENTS.md)

## Positioning

Existing tools include [ghadiff](https://github.com/Aswincloud/ghadiff) and [github-actions-ui](https://github.com/GauJosh/github-actions-ui). RunDiff focuses on a browser workflow: two public run links in, a visual comparison out, without installing a CLI or modifying workflows. This distinction still needs user validation.

## License

MIT
