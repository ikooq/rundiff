import { parseRunUrl } from '../github/client.js';

const MAX_JOBS = 10;
const MAX_WARNINGS = 5;
const MAX_OUTPUT = 12000;

function safeText(value, limit = 160) {
  const plain = String(value ?? 'Unknown')
    .replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, ' ')
    .replace(/[\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const characters = [...plain];
  const shortened = characters.length > limit ? `${characters.slice(0, limit).join('')}…` : plain;
  return shortened
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/([\\`*_{}\[\]()#+\-.!|])/g, '\\$1')
    .replace(/@/g, '@\u200b');
}

function runUrl(snapshot) {
  if (!snapshot || !Number.isSafeInteger(snapshot.attempt) || snapshot.attempt < 1) {
    throw new Error('Comparison contains an invalid run attempt.');
  }
  const parsed = parseRunUrl(snapshot.url);
  if (parsed.repository !== snapshot.repository || parsed.runId !== snapshot.runId ||
      (parsed.attempt !== null && parsed.attempt !== snapshot.attempt)) {
    throw new Error('Comparison contains inconsistent run metadata.');
  }
  return `https://github.com/${parsed.repository}/actions/runs/${parsed.runId}/attempts/${snapshot.attempt}`;
}

function duration(value) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return 'Unknown';
  if (value === 0) return '0 ms';
  return `${(value / 1000).toFixed(2)} s`;
}

function signedDuration(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'Unknown';
  if (value === 0) return '0 ms';
  return `${value > 0 ? '+' : '−'}${duration(Math.abs(value))}`;
}

function percentage(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'percentage unavailable';
  const rounded = Math.round(Math.abs(value) * 10) / 10;
  return `${value > 0 ? '+' : value < 0 ? '−' : ''}${rounded.toFixed(1)}%`;
}

function outcome(item) {
  if (!item) return '—';
  return safeText(item.conclusion ?? item.status ?? 'Unknown', 60);
}

function priority(row) {
  if (row.statusChanged) return 0;
  if (row.change !== 'matched') return 1;
  if (typeof row.deltaMs === 'number' && Number.isFinite(row.deltaMs)) return 2;
  return 3;
}

/** A bounded, deterministic GitHub-flavored Markdown summary for manual sharing. */
export function renderMarkdownSummary(comparison) {
  if (!comparison || !comparison.summary || !Array.isArray(comparison.jobs) ||
      !Array.isArray(comparison.warnings)) {
    throw new Error('Compare two runs before copying a Markdown summary.');
  }
  const baselineUrl = runUrl(comparison.baseline);
  const candidateUrl = runUrl(comparison.candidate);
  const summary = comparison.summary;
  const jobs = comparison.jobs.map((row, index) => ({ row, index })).sort((left, right) => {
    const difference = priority(left.row) - priority(right.row);
    if (difference) return difference;
    const leftMagnitude = Number.isFinite(left.row.deltaMs) ? Math.abs(left.row.deltaMs) : -1;
    const rightMagnitude = Number.isFinite(right.row.deltaMs) ? Math.abs(right.row.deltaMs) : -1;
    return rightMagnitude - leftMagnitude || left.index - right.index;
  }).slice(0, MAX_JOBS);

  const lines = [
    '## RunDiff comparison',
    '',
    `- **Baseline:** [Run #${comparison.baseline.runId}, attempt ${comparison.baseline.attempt}](${baselineUrl}) — ${outcome(comparison.baseline)}`,
    `- **Candidate:** [Run #${comparison.candidate.runId}, attempt ${comparison.candidate.attempt}](${candidateUrl}) — ${outcome(comparison.candidate)}`,
    `- **Workflow:** ${safeText(comparison.candidate.workflowName, 120)} (${safeText(comparison.candidate.repository, 120)})`,
    `- **Elapsed wall time:** ${duration(summary.baselineDurationMs)} → ${duration(summary.candidateDurationMs)}; change ${signedDuration(summary.deltaMs)} (${percentage(summary.deltaPercent)}).`,
    '',
    'Job durations can overlap. Elapsed time is not the sum of parallel jobs. Timing changes do not establish a cause.',
    '',
    `### Jobs (up to ${MAX_JOBS}; outcome and presence changes first, then largest duration changes)`,
    '',
    '| Job | Presence | Baseline | Candidate | Duration change | Outcome |',
    '| --- | --- | ---: | ---: | ---: | --- |',
  ];
  for (const { row } of jobs) {
    lines.push(`| ${safeText(row.name, 120)} | ${safeText(row.change, 24)} | ${duration(row.baselineDurationMs)} | ${duration(row.candidateDurationMs)} | ${signedDuration(row.deltaMs)} | ${outcome(row.baseline)} → ${outcome(row.candidate)} |`);
  }
  if (comparison.jobs.length > jobs.length) lines.push(`\n${comparison.jobs.length - jobs.length} more jobs omitted.`);
  if (comparison.warnings.length) {
    lines.push('', '### Warnings', '');
    for (const warning of comparison.warnings.slice(0, MAX_WARNINGS)) lines.push(`- ${safeText(warning, 220)}`);
    if (comparison.warnings.length > MAX_WARNINGS) lines.push(`- ${comparison.warnings.length - MAX_WARNINGS} more warnings omitted.`);
  }
  lines.push('', 'Generated by RunDiff. Review run names and metadata before sharing.');
  const output = lines.join('\n');
  if (output.length > MAX_OUTPUT) throw new Error('Markdown summary exceeds the size limit.');
  return output;
}
