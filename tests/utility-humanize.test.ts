import test from 'node:test';
import assert from 'node:assert/strict';
import { UtilityController } from '../core/utility.js';
import { Humanizer } from '../core/humanize.js';

test('utility controller commits to behavior instead of switching every tick', () => {
  const u = new UtilityController(1, 0.5), input = { threat: 1, visibility: 1, health: 1, allySupport: 0, aggression: 1, patience: 0.5 };
  u.update(0, 0, input); const state = u.current[0];
  for (let i = 1; i < 30; i++) u.update(0, i / 60, { ...input, threat: i % 2 });
  assert.equal(u.current[0], state);
  assert.ok(u.switches[0] <= 2);
});

test('aim error increases monotonically with target speed and distance', () => {
  const h = new Humanizer(1);
  const base = Math.abs(h.aimError(10, 1, 1));
  assert.ok(Math.abs(h.aimError(20, 1, 1)) > base);
  assert.ok(Math.abs(h.aimError(10, 6, 1)) > base);
});
