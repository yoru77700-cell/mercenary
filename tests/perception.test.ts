import test from 'node:test';
import assert from 'node:assert/strict';
import { Perception, type Wall } from '../core/perception.js';

test('vision never sees a target behind an occluding wall', () => {
  const perception = new Perception(1);
  const wall: Wall = { minX: 4, minY: -1, maxX: 6, maxY: 1 };
  for (let i = 0; i < 60; i++) perception.tick(1 / 60, [wall], 0, 0, 1, 0, 10, 0, false, 0);
  assert.equal(perception.confidence[0], 0);
  assert.equal(perception.aware[0], 0);
});

test('reaction delay is bounded 150–400 ms and confidence decays over eight seconds', () => {
  const perception = new Perception(1);
  const delay = perception.setReaction(0, 0.5);
  assert.ok(delay >= 0.15 && delay <= 0.4);
  for (let i = 0; i < 24; i++) perception.tick(1 / 60, [], 0, 0, 1, 0, 10, 0, false, 0.5);
  assert.ok(perception.aware[0] === 1);
  for (let i = 0; i < 480; i++) perception.tick(1 / 60, [], 0, 0, 1, 0, 100, 0, false, 0.5);
  assert.equal(perception.confidence[0], 0);
});

test('hearing events trigger a response signal without granting visual confidence', () => {
  const p = new Perception(1);
  assert.equal(p.tick(1 / 60, [], 0, 0, 1, 0, 100, 0, true, 0.5), true);
  assert.equal(p.confidence[0], 0);
});
