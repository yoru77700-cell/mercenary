import { mulberry32 } from './rng.js';
import { EntityKind, World } from './world.js';

export interface SimOptions { seed: number; scenario?: string; params?: Record<string, number>; entities?: number }
export interface SimMetrics { ticks: number; seconds: number; entities: number; active: number }
export interface Sim {
  readonly world: World;
  readonly dt: number;
  step(): void;
  run(seconds: number): void;
  trace(): string;
  metrics(): SimMetrics;
}

/** Headless deterministic foundation. Behavior systems are layered onto this loop in later tasks. */
export function createSim(options: SimOptions): Sim {
  const world = new World(Math.max(1024, options.entities ?? 1024));
  const rng = mulberry32(options.seed);
  const state = new Uint8Array(world.capacity);
  const target = new Int32Array(world.capacity);
  const behavior = new Uint8Array(world.capacity);
  const aimError = new Float32Array(world.capacity);
  target.fill(-1);
  const initial = options.entities ?? 8;
  for (let i = 0; i < initial; i++) {
    const kind = i === 0 ? EntityKind.Player : i % 2 ? EntityKind.Soldier : EntityKind.Zombie;
    world.add(kind, 8 + rng() * 48, 8 + rng() * 48);
  }
  const dt = 1 / 60;
  let ticks = 0;
  let traceLines = '';
  function step(): void {
    // Intentionally allocation-free tick: integrate fixed-step velocities and rebuild hash.
    for (let id = 0; id < world.capacity; id++) {
      if (world.active[id] === 0) continue;
      world.x[id] += world.vx[id] * dt;
      world.y[id] += world.vy[id] * dt;
    }
    world.rebuildSpatialHash();
    ticks++;
  }
  function run(seconds: number): void {
    const count = Math.max(0, Math.floor(seconds * 60));
    for (let i = 0; i < count; i++) step();
  }
  function trace(): string {
    let result = traceLines;
    for (let id = 0; id < world.capacity; id++) {
      if (!world.active[id]) continue;
      result += JSON.stringify({ tick: ticks, id, kind: world.kind[id], x: world.x[id], y: world.y[id], health: world.health[id], state: state[id], target: target[id], behavior: behavior[id], aimError: aimError[id] }) + '\n';
    }
    return result;
  }
  function metrics(): SimMetrics { return { ticks, seconds: ticks * dt, entities: world.capacity, active: world.count }; }
  world.rebuildSpatialHash();
  return { world, dt, step, run, trace, metrics };
}
