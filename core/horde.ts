import { EntityKind, World } from './world.js';

export const enum HordeState { Pursue = 0, Attack = 1, Stagger = 2, Dead = 3 }
export interface HordeParams { speed: number; separation: number; separationRadius: number; attackRange: number }
export const DEFAULT_HORDE_PARAMS: HordeParams = { speed: 2.4, separation: 1.1, separationRadius: 1.4, attackRange: 1.2 };

/** Horde steering uses bounded typed-array state; update performs no per-agent allocations. */
export class HordeController {
  readonly state: Uint8Array;
  readonly stuckSeconds: Float32Array;
  private readonly oldX: Float32Array;
  private readonly oldY: Float32Array;
  private readonly gridHeads: Int32Array;
  private readonly gridTouched: Uint8Array;
  private readonly touchedCells: Int32Array;
  private touchedCount = 0;
  private readonly gridNext: Int32Array;
  private readonly gridSize: number;
  private readonly gridCell: number;
  constructor(readonly capacity: number, readonly params: HordeParams = DEFAULT_HORDE_PARAMS) {
    this.state = new Uint8Array(capacity); this.stuckSeconds = new Float32Array(capacity);
    this.oldX = new Float32Array(capacity); this.oldY = new Float32Array(capacity);
    this.gridCell = Math.max(0.25, params.separationRadius);
    this.gridSize = Math.ceil(256 / this.gridCell);
    this.gridHeads = new Int32Array(this.gridSize * this.gridSize);
    this.gridHeads.fill(-1);
    this.gridTouched = new Uint8Array(this.gridSize * this.gridSize);
    this.touchedCells = new Int32Array(this.gridSize * this.gridSize);
    this.gridNext = new Int32Array(capacity);
  }
  update(world: World, dt: number, targetX: number, targetY: number): void {
    this.updateInternal(world,dt,targetX,targetY,null,null);
  }
  updatePerceived(world: World, dt: number, targetX: Float32Array, targetY: Float32Array): void {
    this.updateInternal(world,dt,0,0,targetX,targetY);
  }
  private updateInternal(world:World,dt:number,singleTargetX:number,singleTargetY:number,targetXs:Float32Array|null,targetYs:Float32Array|null):void {
    const r2 = this.params.separationRadius * this.params.separationRadius;
    for (let i = 0; i < this.touchedCount; i++) {
      const cell = this.touchedCells[i]; this.gridHeads[cell] = -1; this.gridTouched[cell] = 0;
    }
    this.touchedCount = 0;
    for (let id = 0; id < world.capacity; id++) {
      if (!world.active[id] || world.kind[id] !== EntityKind.Zombie) continue;
      const cx = Math.max(0, Math.min(this.gridSize - 1, Math.floor(world.x[id] / this.gridCell)));
      const cy = Math.max(0, Math.min(this.gridSize - 1, Math.floor(world.y[id] / this.gridCell)));
      const cell = cy * this.gridSize + cx;
      if (!this.gridTouched[cell]) { this.gridTouched[cell] = 1; this.touchedCells[this.touchedCount++] = cell; }
      this.gridNext[id] = this.gridHeads[cell]; this.gridHeads[cell] = id;
    }
    const cellRange = Math.ceil(this.params.separationRadius / this.gridCell);
    for (let id = 0; id < world.capacity; id++) {
      if (!world.active[id] || world.kind[id] !== EntityKind.Zombie) continue;
      const x = world.x[id], y = world.y[id];
      const targetX=targetXs?targetXs[id]:singleTargetX,targetY=targetYs?targetYs[id]:singleTargetY;
      let dx = targetX - x, dy = targetY - y;
      const targetLength = Math.hypot(dx, dy);
      let sx = 0, sy = 0;
      const cx = Math.floor(x / this.gridCell), cy = Math.floor(y / this.gridCell);
      for (let oyCell = -cellRange; oyCell <= cellRange; oyCell++) {
        const ny = cy + oyCell;
        if (ny < 0 || ny >= this.gridSize) continue;
        for (let oxCell = -cellRange; oxCell <= cellRange; oxCell++) {
          const nx = cx + oxCell;
          if (nx < 0 || nx >= this.gridSize) continue;
          let other = this.gridHeads[ny * this.gridSize + nx];
          while (other >= 0) {
            if (other !== id && world.kind[other] === EntityKind.Zombie) {
              const dx = x - world.x[other], dy = y - world.y[other], d2 = dx * dx + dy * dy;
              if (d2 > 0.0001 && d2 < r2) { const weight = 1 / d2; sx += dx * weight; sy += dy * weight; }
            }
            other = this.gridNext[other];
          }
        }
      }
      if (targetLength > 0.001) { dx /= targetLength; dy /= targetLength; }
      dx += sx * this.params.separation; dy += sy * this.params.separation;
      const length = Math.hypot(dx, dy);
      if (length > 0.001) { world.vx[id] = dx / length * this.params.speed; world.vy[id] = dy / length * this.params.speed; }
      else { world.vx[id] = 0; world.vy[id] = 0; }
      this.state[id] = targetLength < this.params.attackRange ? HordeState.Attack : HordeState.Pursue;
      if (Math.hypot(x - this.oldX[id], y - this.oldY[id]) < 0.002) this.stuckSeconds[id] += dt;
      else this.stuckSeconds[id] = 0;
      this.oldX[id] = x; this.oldY[id] = y;
    }
  }
}
