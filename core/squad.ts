export const enum SquadRole { Assault = 0, FlankLeft = 1, FlankRight = 2, Support = 3 }
export class SquadCoordinator {
  readonly role: Uint8Array;
  readonly target: Int32Array;
  readonly attacking: Uint8Array;
  flankAttempts = 0;
  constructor(readonly capacity: number, readonly maxAttackers = 3) {
    this.role = new Uint8Array(capacity); this.target = new Int32Array(capacity); this.target.fill(-1); this.attacking = new Uint8Array(capacity);
    for (let i = 0; i < capacity; i++) this.role[i] = i % 4;
  }
  assign(id: number, targetId: number): SquadRole { this.target[id] = targetId; return this.role[id] as SquadRole; }
  tryAttack(id: number, targetId: number): boolean {
    this.target[id] = targetId;
    let count = 0;
    for (let i = 0; i < this.capacity; i++) if (this.target[i] === targetId && this.attacking[i]) count++;
    if (this.attacking[id]) return true;
    if (count >= this.maxAttackers) return false;
    this.attacking[id] = 1; return true;
  }
  release(id: number): void { this.attacking[id] = 0; }
  attemptFlank(id: number): boolean { if (this.role[id] === SquadRole.FlankLeft || this.role[id] === SquadRole.FlankRight) { this.flankAttempts++; return true; } return false; }
}
