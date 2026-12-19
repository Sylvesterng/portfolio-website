import assert from 'node:assert/strict';
import { test } from 'node:test';
import { laneAt } from '../../src/lib/race.ts';

test('lane shows elapsed time and stops exactly at its total', () => {
  assert.deepEqual(laneAt(0, 5), { label: '0.0s', done: false });
  assert.deepEqual(laneAt(2340, 5), { label: '2.3s', done: false });
  assert.deepEqual(laneAt(4990, 5), { label: '4.9s', done: false });
  assert.deepEqual(laneAt(5000, 5), { label: '5.0s', done: true });
  assert.deepEqual(laneAt(9999, 1), { label: '1.0s', done: true });
  assert.deepEqual(laneAt(-5, 5), { label: '0.0s', done: false });
});
