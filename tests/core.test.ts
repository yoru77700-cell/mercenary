import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../core/sim.js';
import { mulberry32 } from '../core/rng.js';
import { EntityKind, World } from '../core/world.js';

test('mulberry32 repeats exactly for equal seeds', () => {
  const a = mulberry32(123), b = mulberry32(123);
  for (let i = 0; i < 100; i++) assert.equal(a(), b());
});

test('world stores entities in typed arrays and indexes spatial cells', () => {
  const world = new World(10, 32, 32, 8);
  const id = world.add(EntityKind.Soldier, 9, 9);
  world.rebuildSpatialHash();
  assert.equal(world.kind[id], EntityKind.Soldier);
  assert.equal(world.cellHead[world.cellAt(9, 9)], id);
  world.remove(id);
  assert.equal(world.count, 0);
});

test('same seed produces byte-identical traces and fixed-step durations', () => {
  const first = createSim({ seed: 8008, entities: 64 });
  const second = createSim({ seed: 8008, entities: 64 });
  first.run(2); second.run(2);
  assert.equal(first.trace(), second.trace());
  assert.equal(first.metrics().ticks, 120);
  assert.equal(first.metrics().seconds, 2);
});
