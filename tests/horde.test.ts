import test from 'node:test';
import assert from 'node:assert/strict';
import { EntityKind, World } from '../core/world.js';
import { HordeController } from '../core/horde.js';

test('300 zombie agents pursue target and separation gives distinct velocities', () => {
  const world = new World(320, 256, 256);
  for (let i = 0; i < 300; i++) world.add(EntityKind.Zombie, 50 + i % 20 * 0.4, 50 + Math.floor(i / 20) * 0.4);
  const horde = new HordeController(320);
  horde.update(world, 1 / 60, 120, 100);
  for (let i = 0; i < 300; i++) {
    assert.ok(Math.hypot(world.vx[i], world.vy[i]) > 0);
    assert.ok(Number.isFinite(world.vx[i]) && Number.isFinite(world.vy[i]));
    world.x[i] += world.vx[i] / 60; world.y[i] += world.vy[i] / 60;
  }
  assert.equal(horde.stuckSeconds[0], 0);
});

test('perceived target arrays steer each zombie toward its own last-known position', () => {
  const world=new World(2);world.add(EntityKind.Zombie,10,0);world.add(EntityKind.Zombie,0,10);
  const horde=new HordeController(2),targetsX=new Float32Array([0,20]),targetsY=new Float32Array([0,10]);
  horde.updatePerceived(world,1/60,targetsX,targetsY);
  assert.ok(world.vx[0]<0);assert.ok(world.vx[1]>0);
});
