# RunDiff interface direction

RunDiff is a timing workbench for developers investigating GitHub Actions. The first screen asks whether one run is unusual, offers an offline five-run history, and keeps the two-run replay alongside it. The synthetic preview uses the same 4:08 and 8:00 durations as the bundled example; both example buttons work without a network request.

The history view starts with the candidate outcome, then median, candidate duration, and observed change. A shared dot scale shows each earlier run and the candidate, with a readable duration beside every point. Unknown durations have no dot. Job cards show candidate outcomes, median changes and coverage. This gives the median visible context without suggesting statistical significance from five observations.

The two-run replay uses a shared ruler. Baseline uses a violet stripe; candidate uses solid mint. Each run is aligned to its own start time. The selected moment is one vertical line across the tracks, and the readout names active jobs and steps. It visualizes timing and overlap, not a dependency graph or root cause. Job rows below retain their separate per-row duration scale and say so explicitly.

Palette: midnight `#10192b`, night panel `#18243a`, frost `#f1f4f9`, baseline violet `#c4b5fd`, candidate mint `#55e5c0`, slower amber `#ffc184` on dark and `#8a410a` on light. Typography uses a heavy system display for the opening and tabular figures for time. Dark is reserved for the opener and replay; the detailed inspection area stays light.

The layout keeps the comparison form near the top while reducing its visual weight. At narrow widths the opener, inputs, dot chart, tracks, and controls stack without horizontal page overflow. Controls keep visible focus and usable touch targets; a native range input provides keyboard control. Forced-colors mode retains borders, dot outlines and labels, and reduced-motion preference is respected. Synthetic IDs render as plain text so the demo never implies a fake GitHub run is live.
