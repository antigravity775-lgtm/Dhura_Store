import test from 'node:test';
import assert from 'node:assert/strict';
import { seededShuffle } from './shuffle.js';
test('same seed+salt is stable, permutes, and different seeds differ', () => {
  const a = Array.from({ length: 30 }, (_, i) => i);
  assert.deepEqual(seededShuffle(a, 'x', 1), seededShuffle(a, 'x', 1));
  assert.deepEqual([...seededShuffle(a, 'x', 1)].sort((p, q) => p - q), a);
  assert.notDeepEqual(seededShuffle(a, 'x', 1), seededShuffle(a, 'x', 2));
  assert.deepEqual(a, Array.from({ length: 30 }, (_, i) => i));
});
