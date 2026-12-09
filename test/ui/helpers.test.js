import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatDuration, describeDelta, laneScale } from '../../src/ui/format.js';
import { sortRows } from '../../src/ui/sort.js';
import { describeStatus, describeChange, safeHttpUrl } from '../../src/ui/status.js';

test('timing display preserves unknown and zero; both-zero bars are not full length', () => {
  assert.equal(formatDuration(null), 'Unknown');
  assert.equal(formatDuration(NaN), 'Unknown');
  assert.equal(formatDuration(0), '0 ms');
  assert.deepEqual(laneScale(0, 0), { baseline: 0, candidate: 0 });
  assert.deepEqual(laneScale(null, 1000), { baseline: null, candidate: 100 });
  assert.equal(describeDelta(null, null).tone, 'unknown');
  assert.equal(describeDelta(-1000, -10).tone, 'faster');
});
test('UI sorts without mutation, uses stable ties, and keeps unknown timing last', () => {
  const rows = Object.freeze([{ name: 'a', deltaMs: null }, { name: 'b', deltaMs: 1 }, { name: 'c', deltaMs: 1 }, { name: 'd', deltaMs: -2 }]);
  assert.deepEqual(sortRows(rows, 'source', 'asc'), rows);
  assert.notEqual(sortRows(rows, 'source', 'asc'), rows);
  assert.deepEqual(sortRows(rows, 'delta', 'desc').map(row => row.name), ['b', 'c', 'd', 'a']);
  assert.deepEqual(sortRows(rows, 'delta', 'asc').map(row => row.name), ['d', 'b', 'c', 'a']);
});
test('prototype-shaped unknown statuses stay text and unsafe hyperlinks are refused', () => {
  for (const value of ['__proto__', 'constructor', 'toString']) {
    assert.equal(describeStatus({ status: 'completed', conclusion: value }).label, value);
    assert.equal(describeStatus({ status: value }).label, value);
    assert.equal(describeChange(value).label, value);
  }
  assert.equal(safeHttpUrl('javascript:alert(1)'), null);
  assert.equal(safeHttpUrl('data:text/html,<script>'), null);
  assert.equal(safeHttpUrl('https://github.com/ikooq/rundiff'), 'https://github.com/ikooq/rundiff');
  assert.equal(safeHttpUrl('https://github.com/example/rundiff-demo/actions/runs/101'), null);
});
