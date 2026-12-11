import test from 'node:test';
import assert from 'node:assert/strict';
import { SoldierController } from '../core/soldier.js';
import { SOLDIER_PRESETS } from '../core/params.js';
import { SquadCoordinator } from '../core/squad.js';
import { BossController } from '../core/boss.js';
import { EncounterDirector } from '../core/director.js';

test('soldier jumps can fail plausibly and stuck duration is tracked', () => {
  const s = new SoldierController(1, SOLDIER_PRESETS.standard);
  assert.equal(s.attemptJump(0, 4, 0), false); assert.equal(s.attemptJump(0, 4, 0.99), false);
  s.tick(0, 2.1, 0); assert.ok(s.stuckOver(0, 2));
});
test('squad never assigns more than three attackers to one target', () => {
  const s = new SquadCoordinator(8);
  assert.deepEqual([0,1,2].map(i => s.tryAttack(i, 99)), [true,true,true]);
  assert.equal(s.tryAttack(3, 99), false); assert.ok(s.attemptFlank(1));
});
test('boss telegraphs all damaging attacks for at least 400 ms and reaches phases', () => {
  const b = new BossController(0.2);
  for (const random of [0,0,0,0.5,0.75]) { b.chooseAttack(random); assert.ok(b.telegraph >= 0.4); assert.equal(b.canDamage, false); }
  b.updatePhase(0.65); b.updatePhase(0.3); assert.equal(b.phase, 3);
  assert.equal(b.phasesReached & 7, 7);
});
test('director caps active enemies and spawns before the contact interval expires', () => {
  const d = new EncounterDirector({ contactInterval: 2, maxActiveEngagers: 25, maxSpawnPerWave: 8 });
  assert.equal(d.tick(1, 0, 20, true), 0); assert.equal(d.tick(1, 0, 20, true), 5);
  assert.equal(d.tick(1, 0, 25, true), 0);
});
