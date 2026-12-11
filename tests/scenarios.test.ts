import test from 'node:test';
import assert from 'node:assert/strict';
import { PlayerBot } from '../sim/bots.js';
import { SCENARIOS, scenarioById } from '../sim/scenarios.js';
import { MetricsCollector } from '../sim/metrics.js';

test('scenario catalog covers all five required fight types', () => {
  assert.deepEqual(SCENARIOS.map(s => s.id), ['duel','squad','horde','boss','mission']);
  assert.equal(scenarioById('horde')?.zombies, 300);
});
test('scripted bot trajectories repeat for equal seeds', () => {
  const a = new PlayerBot('Runner', 5), b = new PlayerBot('Runner', 5);
  for (let i = 0; i < 120; i++) assert.deepEqual(a.tick(i, 1/60), b.tick(i, 1/60));
});
test('metrics use immutable acceptance thresholds', () => {
  const m = new MetricsCollector(); m.addReaction(0.25);
  assert.equal(m.evaluate(10, 8, 100)[0].passed, true);
});
