# Interface direction

Audience: developers investigating a changed GitHub Actions duration. The primary job is two run links in, observed timing changes out.

Palette: paper #f5f7fa, ink #182b3a, muted #526576, rule #d7e1e9, baseline indigo #5366b0, candidate teal #087e8b. Orange #9a4c16 indicates slower timings and deep green #176749 indicates faster timings; words and symbols carry the same meaning.

Type: Segoe UI/system sans for controls and prose; the platform monospace face for numeric timing and code-shaped inputs. Left-aligned content, limited to 1120px. No remote fonts or illustration dependencies.

Layout:

```text
RunDiff                                      GitHub
See where your CI slowed down.
[baseline URL             ][candidate URL           ]
[Compare runs] [Try example]           [Export report]
▸ Compare local JSON files
Result sentence / warnings
[baseline time] [candidate time] [observed difference]
Jobs                                      [Sort]
  job name, change, paired timing bars, ▸ steps
Run metadata
```

The characteristic visual is a paired timing trace, striped for baseline and solid for candidate. This represents the actual comparison rather than a generic analytics chart. Keep metadata below the investigation, collapse optional import, and let the demo show real product behavior. On mobile stack inputs and timing figures; retain labels, prevent page overflow, and preserve visible focus and reduced motion.

Review against brief: a large decorative hero and equal-card dashboard would delay the developer's task. Replaced them with the run form and hierarchical job list. Only the three elapsed-time figures use comparable panels because they are genuinely parallel quantities.
