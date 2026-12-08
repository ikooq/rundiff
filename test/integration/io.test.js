import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateSnapshot, importSnapshot, MAX_IMPORT_BYTES } from '../../src/github/snapshot.js';
import { createDemo } from '../../src/samples/demo.js';
import { renderReport, escapeHtml } from '../../src/io/report.js';

test('demo snapshots validate, clone and discard arbitrary imported fields', () => {
  const input = createDemo().baseline;
  input.token = 'must never be exported';
  input.url = 'javascript:alert(1)';
  input.jobs[0].secret = 'hidden';
  const output = validateSnapshot(input);
  assert.notEqual(input, output);
  assert.equal(output.token, undefined);
  assert.equal(output.jobs[0].secret, undefined);
  assert.match(output.url, /^https:\/\/github.com\//);
});
test('reject malformed schema, structures, timestamps, IDs and repositories', () => {
  for (const mutate of [
    value => { value.schemaVersion = 9; }, value => { value.jobs = {}; },
    value => { value.jobs[0].steps = null; }, value => { value.jobs[0].id = -1; },
    value => { value.startedAt = '<script>'; }, value => { value.repository = 'owner/repo/../../evil'; },
    value => { value.attempt = 0; }, value => { value.jobs[0].steps[0].number = '1'; }
  ]) {
    const value = createDemo().baseline;
    mutate(value);
    assert.throws(() => validateSnapshot(value));
  }
});
test('unknown statuses and absent timestamps remain unknown, not zero', () => {
  const value = createDemo().baseline;
  delete value.startedAt;
  value.jobs[0].status = 'future_status';
  const output = validateSnapshot(value);
  assert.equal(output.startedAt, null);
  assert.equal(output.jobs[0].status, 'future_status');
});
test('JSON import handles valid files, malformed JSON, schema and size', async () => {
  const file = new File([JSON.stringify(createDemo().baseline)], 'before.json');
  assert.equal((await importSnapshot(file)).runId, 101);
  await assert.rejects(importSnapshot(new File(['{'], 'broken.json')), /valid JSON/);
  await assert.rejects(importSnapshot(new File(['{}'], 'wrong.json')), /schemaVersion/);
  await assert.rejects(importSnapshot({ size: MAX_IMPORT_BYTES + 1, text() { throw new Error('must not read'); } }), /10 MiB/);
  await assert.rejects(importSnapshot(null), /Choose/);
});
test('HTML report escapes all untrusted text and contains no scripts or external resources', () => {
  const malicious = '</td><script>alert("x")</script><img src=x onerror=alert(1)>';
  const { baseline, candidate } = createDemo();
  baseline.workflowName = malicious;
  const row = { name: malicious, change: malicious, baseline: { conclusion: malicious }, candidate: null,
    baselineDurationMs: null, candidateDurationMs: 0, deltaMs: null, steps: [] };
  const html = renderReport({ baseline, candidate, warnings: [malicious], summary: row, jobs: [{ ...row, steps: [row] }] });
  assert.ok(!/<script|<img|\bonerror=alert\(1\)>/i.test(html));
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(html.includes("default-src 'none'"));
  assert.ok(html.includes('Unknown'));
  assert.ok(!/<[a-z][^>]*\s(?:src|href)\s*=/i.test(html));
  assert.equal(escapeHtml(`&<>"'`), '&amp;&lt;&gt;&quot;&#39;');
  assert.throws(() => renderReport(null), /Compare/);
});
