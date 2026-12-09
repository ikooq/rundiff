# RunDiff interface direction

RunDiff is a timing workbench for developers investigating changes in GitHub Actions. The first screen promises one concrete operation: replay two runs on a shared elapsed-time clock. The synthetic preview uses the same 4:08 and 8:00 durations as the bundled example, and its call to action opens that example without a network request.

The shared ruler is the visual center. Baseline uses a violet stripe; candidate uses solid mint. Each run is aligned to its own start time. The selected moment is one vertical line across the tracks, and the readout names active jobs and steps. It visualizes timing and overlap, not a dependency graph or root cause. The existing job rows below retain their separate per-row duration scale and say so explicitly.

Palette: midnight `#10192b`, night panel `#18243a`, frost `#f1f4f9`, baseline violet `#c4b5fd`, candidate mint `#55e5c0`, slower amber `#ffc184` on dark and `#8a410a` on light. Typography uses a heavy system display for the opening and tabular figures for time. Dark is reserved for the opener and replay; the detailed inspection area stays light.

The layout keeps the comparison form near the top while reducing its visual weight. At narrow widths the opener, inputs, tracks, and controls stack without horizontal page overflow. Controls keep visible focus and usable touch targets; a native range input provides keyboard control. Forced-colors mode retains borders and labels, and reduced-motion preference is respected.
