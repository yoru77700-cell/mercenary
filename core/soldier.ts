import type { SoldierParams } from './params.js';
export class SoldierController {
  readonly stuck: Float32Array;
  readonly jumpAttempts: Uint32Array;
  readonly jumpFailures: Uint32Array;
  readonly jumpCooldown: Float32Array;
  constructor(readonly capacity: number, readonly params: SoldierParams) {
    this.stuck = new Float32Array(capacity); this.jumpAttempts = new Uint32Array(capacity);
    this.jumpFailures = new Uint32Array(capacity); this.jumpCooldown = new Float32Array(capacity);
  }
  attemptJump(id: number, gap: number, random01: number): boolean {
    if (this.jumpCooldown[id] > 0) return false;
    this.jumpAttempts[id]++;
    const failChance = Math.min(0.95, this.params.jumpFailBase * Math.max(1, gap / 4));
    if (random01 < failChance) { this.jumpFailures[id]++; this.jumpCooldown[id] = 0.7; return false; }
    this.jumpCooldown[id] = 0.3; return true;
  }
  tick(id: number, dt: number, movedDistance: number): void {
    this.jumpCooldown[id] = Math.max(0, this.jumpCooldown[id] - dt);
    this.stuck[id] = movedDistance < 0.01 ? this.stuck[id] + dt : 0;
  }
  stuckOver(id: number, seconds: number): boolean { return this.stuck[id] > seconds; }
}
