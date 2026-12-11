export interface HumanizeParams { aimSpeed: number; baseNoiseDeg: number; reactionSeconds: number; hesitation: number; mistakeRate: number }
export const DEFAULT_HUMANIZE: HumanizeParams = { aimSpeed: 135, baseNoiseDeg: 1.2, reactionSeconds: 0.25, hesitation: 0.2, mistakeRate: 0.035 };
export class Humanizer {
  readonly aimAngle: Float32Array;
  readonly reaction: Float32Array;
  readonly mistakes: Uint16Array;
  constructor(readonly capacity: number, readonly params: HumanizeParams = DEFAULT_HUMANIZE) {
    this.aimAngle = new Float32Array(capacity); this.reaction = new Float32Array(capacity); this.mistakes = new Uint16Array(capacity);
  }
  aimError(distance: number, targetSpeed: number, randomSigned: number): number {
    const amount = this.params.baseNoiseDeg * (1 + Math.max(0, distance) / 20) * (1 + Math.max(0, targetSpeed) / 8);
    return amount * randomSigned;
  }
  tick(id: number, desiredAngle: number, dt: number, random01: number, randomSigned: number): number {
    if (this.reaction[id] > 0) { this.reaction[id] = Math.max(0, this.reaction[id] - dt); return this.aimAngle[id]; }
    if (random01 < this.params.mistakeRate * dt * 60) { this.mistakes[id]++; this.reaction[id] = this.params.hesitation; return this.aimAngle[id]; }
    const delta = wrap(desiredAngle - this.aimAngle[id]);
    const maxTurn = this.params.aimSpeed * Math.PI / 180 * dt;
    this.aimAngle[id] += Math.max(-maxTurn, Math.min(maxTurn, delta));
    return this.aimAngle[id] + this.aimError(1, 0, randomSigned) * Math.PI / 180;
  }
  startReaction(id: number, delaySeconds: number): void { this.reaction[id] = Math.max(0, delaySeconds); }
}
function wrap(angle: number): number { while (angle > Math.PI) angle -= Math.PI * 2; while (angle < -Math.PI) angle += Math.PI * 2; return angle; }
