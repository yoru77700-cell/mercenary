import { performance } from 'node:perf_hooks';
import { createSim } from '../core/sim.js';

const seeds = Number(process.env.SIM_SEEDS ?? 2);
let passed = true;
console.log(`Mercenary deterministic sim | task 1 | ${seeds} seeds`);
for (let seed = 1; seed <= seeds; seed++) {
  const a = createSim({ seed, entities: 1000 });
  const b = createSim({ seed, entities: 1000 });
  a.run(1); b.run(1);
  const deterministic = a.trace() === b.trace();
  const start = performance.now();
  for (let i = 0; i < 60; i++) a.step();
  const msPerTick = (performance.now() - start) / 60;
  console.log(`seed=${seed} deterministic=${deterministic} entities=${a.metrics().active} tick=${msPerTick.toFixed(3)}ms`);
  passed &&= deterministic;
}
const benchmark = createSim({ seed: 42, entities: 1000 });
const start = performance.now();
benchmark.step();
const elapsed = performance.now() - start;
console.log(`acceptance: 1000 entity step ${elapsed.toFixed(3)}ms (< 1ms target)`);
if (!passed) process.exitCode = 1;
