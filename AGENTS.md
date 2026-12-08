# RunDiff working agreement

Read README.md, docs/PLAN.md, and docs/CONTRACT.md before editing.

- Deliver a polished, bounded v0.1.0. Do not add accounts, AI analysis, a backend, or billing.
- Use plain JavaScript ES modules, semantic HTML, and CSS. No third-party dependencies without explicit user authorization.
- You are not alone in this repository. Do not revert other agents' changes or edit outside your assigned ownership.
- Work in your assigned branch and worktree. Do not merge another branch or push to main.
- Freeze the shared contract in docs/CONTRACT.md. Propose changes to the integration agent before implementing a contract change.
- Never execute workflow content. Render imported text with textContent, not interpolated innerHTML. Do not persist tokens or include them in exports.
- Duration differences do not establish causality. Unknown duration is null, never zero.
- Add meaningful tests for calculation, matching, import, and security boundaries. Run the checks appropriate to your changes and report their actual output.
- Keep implementation docs honest: do not claim the app or checks exist before they do.
- Commit completed work in your branch; push only that branch. Report commit SHA, changed paths, checks, limitations, and integration notes.
