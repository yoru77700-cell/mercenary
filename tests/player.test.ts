import test from 'node:test';
import assert from 'node:assert/strict';
import { InputRecorder, makePlayerCommand, PlayerController } from '../core/player.js';

test('player controller consumes deterministic move/jump commands without browser dependencies',()=>{
  const p=new PlayerController(),c=makePlayerCommand();c.moveY=1;c.jump=1;c.jumpHeld=1;
  p.tick(c,1/60);assert.ok(p.z>0);assert.ok(p.height>0);assert.equal(p.grounded,false);
});
test('input log replays identical per-tick player state from the recorded commands',()=>{
  const log=new InputRecorder(120),a=new PlayerController(),b=new PlayerController(),c=makePlayerCommand(),r=makePlayerCommand();
  for(let t=0;t<120;t++){c.moveX=t%40<20?1:-1;c.moveY=t%30<15?0.5:0;c.jump=Number(t%50===0);c.jumpHeld=c.jump;c.sprint=Number(t%60<20);c.aimX=1;c.aimY=0;c.fire=Number(t%6===0);log.record(t,c);a.tick(c,1/60);}
  for(let i=0;i<log.count;i++){log.commandAt(i,r);b.tick(r,1/60);}
  assert.equal(a.x,b.x);assert.equal(a.z,b.z);assert.equal(a.height,b.height);assert.equal(a.fireCount,b.fireCount);
  assert.equal(log.toJSONL(42).split('\n').length,122);
});
