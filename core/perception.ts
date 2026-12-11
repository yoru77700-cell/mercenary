export interface Wall { minX: number; minY: number; maxX: number; maxY: number }
export interface PerceptionParams { viewDistance: number; halfAngleRad: number; reactionMin: number; reactionMax: number; memorySeconds: number }
export const DEFAULT_PERCEPTION: PerceptionParams = { viewDistance: 32, halfAngleRad: 1.15, reactionMin: 0.15, reactionMax: 0.4, memorySeconds: 8 };

/** Reusable per-agent memory; caller supplies visible player position rather than raw player state access. */
export class Perception {
  readonly confidence: Float32Array;
  readonly lastX: Float32Array;
  readonly lastY: Float32Array;
  readonly reactionRemaining: Float32Array;
  readonly aware: Uint8Array;
  readonly heard: Uint8Array;
  constructor(readonly capacity: number, readonly params: PerceptionParams = DEFAULT_PERCEPTION) {
    this.confidence = new Float32Array(capacity); this.lastX = new Float32Array(capacity); this.lastY = new Float32Array(capacity);
    this.reactionRemaining = new Float32Array(capacity); this.aware = new Uint8Array(capacity); this.heard = new Uint8Array(capacity);
  }
  /** Deterministic uniform delay between configured bounds from the supplied RNG stream. */
  setReaction(id: number, random01: number): number {
    const delay = this.params.reactionMin + Math.max(0, Math.min(1, random01)) * (this.params.reactionMax - this.params.reactionMin);
    this.reactionRemaining[id] = delay; return delay;
  }
  tick(dt: number, walls: readonly Wall[], npcX: number, npcY: number, facingX: number, facingY: number,
       targetX: number, targetY: number, audible: boolean, random01: number, id = 0): boolean {
    if (id < 0 || id >= this.capacity) throw new RangeError('invalid perception id');
    this.heard[id] = audible ? 1 : 0;
    const dx = targetX - npcX, dy = targetY - npcY, distance2 = dx * dx + dy * dy;
    const faceLength = Math.hypot(facingX, facingY) || 1;
    const withinCone = distance2 <= this.params.viewDistance ** 2 &&
      (distance2 < 0.0001 || (dx * facingX + dy * facingY) / (Math.sqrt(distance2) * faceLength) >= Math.cos(this.params.halfAngleRad));
    let occluded = false;
    if (withinCone) for (let i = 0; i < walls.length; i++) if (segmentIntersectsRect(npcX, npcY, targetX, targetY, walls[i])) { occluded = true; break; }
    if (withinCone && !occluded) {
      this.confidence[id] = 1; this.lastX[id] = targetX; this.lastY[id] = targetY;
      if (this.reactionRemaining[id] <= 0 && !this.aware[id]) this.setReaction(id, random01);
      this.reactionRemaining[id] = Math.max(0, this.reactionRemaining[id] - dt);
      if (this.reactionRemaining[id] <= 0) this.aware[id] = 1;
    } else {
      this.confidence[id] = Math.max(0, this.confidence[id] - dt / this.params.memorySeconds);
      this.reactionRemaining[id] = Math.max(0, this.reactionRemaining[id] - dt);
      if (this.confidence[id] === 0) this.aware[id] = 0;
    }
    return this.aware[id] === 1 || audible;
  }
}

function segmentIntersectsRect(x1: number, y1: number, x2: number, y2: number, r: Wall): boolean {
  // Slab intersection, excluding contact only at the target endpoint so a target behind a wall is blocked.
  let tMin = 0, tMax = 1;
  const dx = x2 - x1, dy = y2 - y1;
  if (Math.abs(dx) < 1e-9) { if (x1 < r.minX || x1 > r.maxX) return false; }
  else {
    let a = (r.minX - x1) / dx, b = (r.maxX - x1) / dx;
    if (a > b) { const t = a; a = b; b = t; }
    tMin = Math.max(tMin, a); tMax = Math.min(tMax, b);
  }
  if (Math.abs(dy) < 1e-9) { if (y1 < r.minY || y1 > r.maxY) return false; }
  else {
    let a = (r.minY - y1) / dy, b = (r.maxY - y1) / dy;
    if (a > b) { const t = a; a = b; b = t; }
    tMin = Math.max(tMin, a); tMax = Math.min(tMax, b);
  }
  return tMax >= tMin && tMax > 0.001 && tMin < 0.999;
}
