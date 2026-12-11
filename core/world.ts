export const enum EntityKind { None = 0, Soldier = 1, Zombie = 2, Boss = 3, Player = 4 }

/** Fixed-capacity structure-of-arrays store. Entity ids are stable slot indices. */
export class World {
  readonly capacity: number;
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly vx: Float32Array;
  readonly vy: Float32Array;
  readonly health: Float32Array;
  readonly kind: Uint8Array;
  readonly active: Uint8Array;
  readonly cellHead: Int32Array;
  readonly nextInCell: Int32Array;
  readonly cellSize: number;
  readonly cellsX: number;
  readonly cellsY: number;
  count = 0;

  constructor(capacity: number, width = 256, height = 256, cellSize = 8) {
    if (!Number.isInteger(capacity) || capacity < 1) throw new RangeError('capacity must be a positive integer');
    this.capacity = capacity;
    this.cellSize = cellSize;
    this.cellsX = Math.ceil(width / cellSize);
    this.cellsY = Math.ceil(height / cellSize);
    this.x = new Float32Array(capacity); this.y = new Float32Array(capacity);
    this.vx = new Float32Array(capacity); this.vy = new Float32Array(capacity);
    this.health = new Float32Array(capacity); this.kind = new Uint8Array(capacity);
    this.active = new Uint8Array(capacity);
    this.cellHead = new Int32Array(this.cellsX * this.cellsY);
    this.nextInCell = new Int32Array(capacity);
    this.cellHead.fill(-1); this.nextInCell.fill(-1);
  }

  add(kind: EntityKind, x: number, y: number, health = 100): number {
    for (let id = 0; id < this.capacity; id++) {
      if (this.active[id] === 0) {
        this.active[id] = 1; this.kind[id] = kind;
        this.x[id] = x; this.y[id] = y; this.health[id] = health;
        this.vx[id] = 0; this.vy[id] = 0; this.count++;
        return id;
      }
    }
    throw new RangeError('world capacity exceeded');
  }

  remove(id: number): void {
    if (id < 0 || id >= this.capacity || this.active[id] === 0) return;
    this.active[id] = 0; this.kind[id] = EntityKind.None; this.count--;
  }

  /** Rebuild the fixed-size uniform spatial hash; call once after movement each tick. */
  rebuildSpatialHash(): void {
    this.cellHead.fill(-1);
    for (let id = 0; id < this.capacity; id++) {
      if (this.active[id] === 0) continue;
      let cx = Math.floor(this.x[id] / this.cellSize);
      let cy = Math.floor(this.y[id] / this.cellSize);
      if (cx < 0) cx = 0; else if (cx >= this.cellsX) cx = this.cellsX - 1;
      if (cy < 0) cy = 0; else if (cy >= this.cellsY) cy = this.cellsY - 1;
      const cell = cy * this.cellsX + cx;
      this.nextInCell[id] = this.cellHead[cell];
      this.cellHead[cell] = id;
    }
  }

  cellAt(x: number, y: number): number {
    const cx = Math.max(0, Math.min(this.cellsX - 1, Math.floor(x / this.cellSize)));
    const cy = Math.max(0, Math.min(this.cellsY - 1, Math.floor(y / this.cellSize)));
    return cy * this.cellsX + cx;
  }
}
