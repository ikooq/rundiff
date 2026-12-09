import { compareRuns } from './compare.js';

export const HISTORY_SAMPLE_LIMIT = 5;

function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

/** Summarize observed candidate timing against up to five completed successes. */
export function analyzeHistory(candidate, baselines, { branch = null, excludedReruns = 0 } = {}) {
  if (!Array.isArray(baselines) || baselines.length < 1 || baselines.length > HISTORY_SAMPLE_LIMIT) {
    throw new Error('History needs between one and five baseline runs.');
  }
  if (!candidate || candidate.status !== 'completed') {
    throw new Error('Choose a completed candidate run for history comparison.');
  }
  const baselineIds = new Set();
  const comparisons = baselines.map((baseline) => {
    if (baseline?.status !== 'completed' || baseline.conclusion !== 'success' || baseline.attempt !== 1 ||
        baseline.repository !== candidate.repository || baseline.runId === candidate.runId) {
      throw new Error('A history baseline changed or is not a first-attempt success in the same repository. Retry later.');
    }
    if (baselineIds.has(baseline.runId)) throw new Error('History includes a duplicate baseline run. Retry later.');
    baselineIds.add(baseline.runId);
    return compareRuns(baseline, candidate);
  });
  const usable = comparisons.filter((item) => item.summary.baselineDurationMs !== null);
  const values = usable.map((item) => item.summary.baselineDurationMs);
  const baselineMedianMs = median(values);
  const candidateDurationMs = comparisons[0].summary.candidateDurationMs;
  const deltaMs = baselineMedianMs === null || candidateDurationMs === null
    ? null : candidateDurationMs - baselineMedianMs;
  const deltaPercent = deltaMs === null || baselineMedianMs === 0
    ? null : deltaMs / baselineMedianMs * 100;
  const counts = new Map();
  for (const job of candidate.jobs) counts.set(job.name, (counts.get(job.name) ?? 0) + 1);
  const jobs = [...counts].map(([name, count]) => {
    if (count !== 1) return { name, ambiguous: true, coverage: 0, candidateDurationMs: null, candidateConclusion: null,
      baselineMedianMs: null, deltaMs: null };
    const matched = usable.flatMap((comparison) => comparison.jobs.filter((row) =>
      row.name === name && row.change === 'matched' && row.baselineDurationMs !== null));
    const jobValues = matched.map((row) => row.baselineDurationMs);
    const jobMedian = median(jobValues);
    const candidateJobMs = comparisons[0].jobs.find((row) => row.name === name && row.candidate)?.candidateDurationMs ?? null;
    const candidateJob = candidate.jobs.find((row) => row.name === name);
    return { name, ambiguous: false, coverage: jobValues.length, candidateDurationMs: candidateJobMs,
      candidateConclusion: candidateJob.conclusion ?? candidateJob.status ?? null,
      baselineMedianMs: jobMedian,
      deltaMs: jobMedian === null || candidateJobMs === null ? null : candidateJobMs - jobMedian };
  }).sort((a, b) => {
    const notable = (job) => ['failure', 'cancelled', 'timed_out', 'startup_failure'].includes(job.candidateConclusion) ? 1 : 0;
    if (notable(a) !== notable(b)) return notable(b) - notable(a);
    const aMagnitude = a.deltaMs === null ? -1 : Math.abs(a.deltaMs);
    const bMagnitude = b.deltaMs === null ? -1 : Math.abs(b.deltaMs);
    return bMagnitude - aMagnitude || a.name.localeCompare(b.name, 'en');
  });
  const warnings = [];
  if (candidate.attempt > 1) warnings.push('The candidate is a rerun and may contain only selected jobs.');
  if (excludedReruns) warnings.push(`${excludedReruns} successful rerun(s) were excluded from the baseline sample because they may be partial.`);
  if (usable.length < baselines.length) warnings.push(`${baselines.length - usable.length} earlier run(s) had unknown elapsed time and were excluded from the median.`);
  if (usable.length < 3) warnings.push('Fewer than three timed baseline runs are available; treat the median as a small sample.');
  if (candidateDurationMs === null) warnings.push('Candidate elapsed time is unknown; no run-level change is calculated.');
  return {
    candidate,
    branch,
    sampleRuns: baselines.map((run, index) => ({ runId: run.runId, attempt: run.attempt, url: run.url,
      durationMs: comparisons[index].summary.baselineDurationMs })),
    sampleCount: usable.length,
    discoveredCount: baselines.length,
    baselineMedianMs,
    baselineMinMs: values.length ? Math.min(...values) : null,
    baselineMaxMs: values.length ? Math.max(...values) : null,
    candidateDurationMs,
    deltaMs,
    deltaPercent,
    jobs,
    warnings,
  };
}
