export const enum Behavior { Patrol = 0, Investigate = 1, Attack = 2, Flank = 3, Retreat = 4, Search = 5 }
export interface UtilityInput { threat: number; visibility: number; health: number; allySupport: number; aggression: number; patience: number }
export class UtilityController {
  readonly current: Uint8Array;
  readonly committedUntil: Float32Array;
  readonly lastEntered: Float32Array;
  readonly switches: Uint16Array;
  constructor(readonly capacity: number, readonly commitmentSeconds = 0.5, readonly reentrySeconds = 0.3) {
    this.current = new Uint8Array(capacity); this.committedUntil = new Float32Array(capacity);
    this.lastEntered = new Float32Array(capacity); this.lastEntered.fill(-Infinity); this.switches = new Uint16Array(capacity);
  }
  update(id: number, time: number, input: UtilityInput): Behavior {
    const current = this.current[id] as Behavior;
    if (time < this.committedUntil[id]) return current;
    const aggression = clamp(input.aggression), patience = clamp(input.patience);
    const scores = [0.18, input.threat > 0.1 ? 0.45 + patience * 0.15 : 0.1,
      input.visibility * (0.35 + aggression * 0.55) + input.threat * 0.2,
      input.threat * (0.3 + patience * 0.35) + input.allySupport * 0.25,
      (1 - clamp(input.health)) * (0.35 + input.threat * 0.45) - aggression * 0.1,
      input.threat > 0.1 ? patience * 0.25 : 0.12];
    let best = current, bestScore = scores[current];
    for (let b = 0; b < scores.length; b++) if (scores[b] > bestScore) { bestScore = scores[b]; best = b as Behavior; }
    if (best !== current && time - this.lastEntered[id] >= this.reentrySeconds) {
      this.current[id] = best; this.lastEntered[id] = time; this.committedUntil[id] = time + this.commitmentSeconds;
      this.switches[id]++;
    }
    return this.current[id] as Behavior;
  }
}
function clamp(v: number): number { return Math.max(0, Math.min(1, v)); }
