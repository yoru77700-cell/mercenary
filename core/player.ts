export interface PlayerCommand { moveX: number; moveY: number; jump: number; jumpHeld: number; sprint: number; aim: number; aimX: number; aimY: number; fire: number; dodge: number; reload: number }
export function makePlayerCommand(): PlayerCommand { return { moveX: 0, moveY: 0, jump: 0, jumpHeld: 0, sprint: 0, aim: 0, aimX: 0, aimY: 1, fire: 0, dodge: 0, reload: 0 }; }

/** Deterministic shared player motion. Inputs are commands only; no browser/player-state access. */
export class PlayerController {
  x = 0; z = 0; height = 0; vx = 0; vz = 0; verticalVelocity = 0; yaw = 0;
  runupSeconds = 0; dodgeCooldown = 0; grounded = true; previousJump = 0;
  fireCount = 0; reloadCount = 0; damageTaken = 0; health = 100;
  tick(command: PlayerCommand, dt: number): void {
    let mx = clamp(command.moveX, -1, 1), my = clamp(command.moveY, -1, 1);
    const magnitude = Math.hypot(mx, my); if (magnitude > 1) { mx /= magnitude; my /= magnitude; }
    const speed = command.sprint ? 7 : 4.2;
    this.vx = mx * speed; this.vz = my * speed;
    this.x += this.vx * dt; this.z += this.vz * dt;
    if (command.aim || Math.abs(command.aimX) + Math.abs(command.aimY - 1) > 0.01) this.yaw = Math.atan2(command.aimX, command.aimY);
    else if (Math.abs(mx) + Math.abs(my) > 0.1) this.yaw = Math.atan2(mx, my);
    if (this.grounded && magnitude > 0.1) this.runupSeconds = Math.min(0.8, this.runupSeconds + dt);
    if (command.jump && !this.previousJump && this.grounded) {
      this.grounded = false; this.verticalVelocity = 5.2 + this.runupSeconds * 1.5; this.runupSeconds = 0;
    }
    if (command.dodge && this.dodgeCooldown <= 0) {
      const direction = Math.atan2(command.aimX, command.aimY);
      this.x += Math.sin(direction) * 1.8; this.z += Math.cos(direction) * 1.8; this.dodgeCooldown = 0.8;
    }
    this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
    if (!this.grounded) {
      this.verticalVelocity -= 9.8 * dt; this.height += this.verticalVelocity * dt;
      if (this.height <= 0) { this.height = 0; this.verticalVelocity = 0; this.grounded = true; }
    }
    this.fireCount += command.fire ? 1 : 0; this.reloadCount += command.reload ? 1 : 0;
    this.previousJump = command.jump;
  }
  takeDamage(amount:number):void { const damage=Math.max(0,amount);this.health=Math.max(0,this.health-damage);this.damageTaken+=damage; }
}

/** Fixed-capacity typed-array input history. Recording a tick allocates nothing. */
export class InputRecorder {
  readonly tick: Uint32Array; readonly fields: Float32Array; count = 0;
  constructor(readonly capacity: number) { this.tick = new Uint32Array(capacity); this.fields = new Float32Array(capacity * 11); }
  record(tick: number, c: PlayerCommand): void {
    if (this.count >= this.capacity) throw new RangeError('input log capacity exceeded');
    const i = this.count++, o = i * 11; this.tick[i] = tick;
    this.fields[o] = c.moveX; this.fields[o+1] = c.moveY; this.fields[o+2] = c.jump; this.fields[o+3] = c.jumpHeld;
    this.fields[o+4] = c.sprint; this.fields[o+5] = c.aim; this.fields[o+6] = c.aimX; this.fields[o+7] = c.aimY; this.fields[o+8] = c.fire;
    this.fields[o+9] = c.dodge; this.fields[o+10] = c.reload;
  }
  commandAt(index: number, out: PlayerCommand): PlayerCommand {
    const o = index * 11; out.moveX=this.fields[o]; out.moveY=this.fields[o+1]; out.jump=this.fields[o+2]; out.jumpHeld=this.fields[o+3];
    out.sprint=this.fields[o+4]; out.aim=this.fields[o+5]; out.aimX=this.fields[o+6]; out.aimY=this.fields[o+7]; out.fire=this.fields[o+8]; out.dodge=this.fields[o+9]; out.reload=this.fields[o+10]; return out;
  }
  toJSONL(seed: number): string {
    let json = JSON.stringify({ type: 'session', seed, ticks: this.count }) + '\n';
    for (let i=0;i<this.count;i++) { const o=i*11; json += JSON.stringify({ tick:this.tick[i], moveX:this.fields[o], moveY:this.fields[o+1], jump:this.fields[o+2], jumpHeld:this.fields[o+3], sprint:this.fields[o+4], aim:this.fields[o+5], aimX:this.fields[o+6], aimY:this.fields[o+7], fire:this.fields[o+8], dodge:this.fields[o+9], reload:this.fields[o+10] })+'\n'; }
    return json;
  }
}
function clamp(n:number,min:number,max:number):number { return Math.max(min,Math.min(max,n)); }
