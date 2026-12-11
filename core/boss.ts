export const enum BossPhase { One = 1, Two = 2, Three = 3 }
export const enum BossAttack { Swipe = 0, Charge = 1, Slam = 2, Summon = 3 }
export class BossController {
  phase = BossPhase.One;
  telegraph = 0;
  attack = BossAttack.Swipe;
  lastAttack = -1;
  repeatCount = 0;
  phasesReached = 1;
  constructor(readonly telegraphSeconds = 0.5) {}
  updatePhase(healthFraction: number): void {
    const next = healthFraction <= 0.33 ? BossPhase.Three : healthFraction <= 0.66 ? BossPhase.Two : BossPhase.One;
    if (next > this.phase) { this.phase = next; this.phasesReached |= 1 << (next - 1); }
  }
  chooseAttack(random01: number): BossAttack {
    let pick = Math.floor(Math.max(0, Math.min(0.999999, random01)) * 4) as BossAttack;
    if (pick === this.lastAttack && this.repeatCount >= 1) pick = ((pick + 1 + Math.floor(random01 * 3)) % 4) as BossAttack;
    this.repeatCount = pick === this.lastAttack ? this.repeatCount + 1 : 0;
    this.lastAttack = pick; this.attack = pick; this.telegraph = Math.max(0.4, this.telegraphSeconds);
    return pick;
  }
  tick(dt: number): boolean { this.telegraph = Math.max(0, this.telegraph - dt); return this.telegraph === 0; }
  get canDamage(): boolean { return this.telegraph === 0; }
}
