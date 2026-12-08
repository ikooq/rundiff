import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compareRuns } from '../../src/core/compare.js';
import { createDemo } from '../../src/samples/demo.js';
import { validateSnapshot } from '../../src/github/snapshot.js';
import { renderReport } from '../../src/io/report.js';
import { parseTimestamp } from '../../src/core/time.js';

test('demo travels through import validation, comparison and HTML export', () => {
  const demo = createDemo();
  const result = compareRuns(validateSnapshot(demo.baseline), validateSnapshot(demo.candidate));
  assert.equal(result.summary.deltaMs, 232000);
  assert.equal(result.jobs[0].steps.find(step => step.name === 'Install dependencies').deltaMs, 104000);
  assert.equal(result.jobs[0].steps.find(step => step.name === 'Run tests').deltaMs, 131000);
  assert.deepEqual(result.jobs.map(job => job.change), ['matched', 'matched', 'removed', 'added']);
  assert.equal(result.warnings.length, 0);
  assert.ok(renderReport(result).includes('Install dependencies'));
});
test('steps inherit added/removed job change even when their names repeat', () => {
  const { baseline, candidate } = createDemo();
  const repeated = baseline.jobs[0].steps[0];
  baseline.jobs = [{ ...baseline.jobs[0], name: 'old', steps: [repeated, { ...repeated, number: 2 }] }];
  candidate.jobs = [{ ...candidate.jobs[0], name: 'new', steps: [repeated, { ...repeated, number: 2 }] }];
  const result = compareRuns(baseline, candidate);
  assert.ok(result.jobs[0].steps.every(step => step.change === 'removed'));
  assert.ok(result.jobs[1].steps.every(step => step.change === 'added'));
});
test('direct core callers cannot pass malformed metadata and status types', () => {
  for (const mutate of [
    run => { delete run.repository; }, run => { run.workflowName = {}; },
    run => { run.runId = -1; }, run => { run.jobs[0].status = {}; },
    run => { run.jobs[0].steps[0].number = '1'; }
  ]) {
    const { baseline, candidate } = createDemo();
    mutate(baseline);
    assert.throws(() => compareRuns(baseline, candidate));
  }
});
test('direct core timestamps must be ISO, not Date.parse shorthand dates', () => {
  const { baseline, candidate } = createDemo();
  baseline.startedAt = '01/01/2026';
  assert.equal(compareRuns(baseline, candidate).summary.baselineDurationMs, null);
});
test('nonexistent calendar dates cannot create false durations', () => {
  const { baseline, candidate } = createDemo();
  baseline.completedAt = '2026-02-30T12:00:00Z';
  assert.equal(compareRuns(baseline, candidate).summary.baselineDurationMs, null);
  assert.throws(() => validateSnapshot(baseline), /ISO timestamp/);
  for (const invalid of ['2026-02-29T00:00:00Z', '2026-04-31T00:00:00Z', '2026-01-01T24:00:00Z', '2026-01-01T00:00:00+24:00']) assert.equal(parseTimestamp(invalid), null);
  assert.equal(parseTimestamp('2024-02-29T01:00:00+01:00'), Date.parse('2024-02-29T00:00:00Z'));
  assert.equal(parseTimestamp('2026-01-01T00:00:00.123456Z'), Date.parse('2026-01-01T00:00:00.123Z'));
});
test('rerun attempts warn that presence changes and elapsed time may be partial', () => {
  const { baseline, candidate } = createDemo();
  candidate.attempt = 2;
  assert.ok(compareRuns(baseline, candidate).warnings.some(warning => warning.includes('partial rerun')));
});
