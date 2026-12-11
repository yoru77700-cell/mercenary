export interface DirectorParams { contactInterval: number; maxActiveEngagers: number; maxSpawnPerWave: number }
export const DEFAULT_DIRECTOR: DirectorParams = { contactInterval: 60, maxActiveEngagers: 25, maxSpawnPerWave: 8 };
export class EncounterDirector {
  timeSinceContact = 0;
  totalSpawned = 0;
  wave = 0;
  constructor(readonly params: DirectorParams = DEFAULT_DIRECTOR) {}
  tick(dt: number, visibleEnemies: number, activeEngagers: number, playerAlive: boolean): number {
    if (!playerAlive) return 0;
    this.timeSinceContact = visibleEnemies > 0 ? 0 : this.timeSinceContact + dt;
    if (this.timeSinceContact < this.params.contactInterval || activeEngagers >= this.params.maxActiveEngagers) return 0;
    const capacity = this.params.maxActiveEngagers - activeEngagers;
    const spawn = Math.max(0, Math.min(capacity, this.params.maxSpawnPerWave));
    if (spawn > 0) { this.wave++; this.totalSpawned += spawn; this.timeSinceContact = 0; }
    return spawn;
  }
}
