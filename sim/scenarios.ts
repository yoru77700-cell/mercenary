import type { BotKind } from './bots.js';
export interface ScenarioDefinition { id: string; title: string; bot: BotKind; soldiers: number; zombies: number; bosses: number; roofs: number; durationSeconds: number }
export const SCENARIOS: readonly ScenarioDefinition[] = [
  { id: 'duel', title: '1v1 soldier on one roof', bot: 'Aggressor', soldiers: 1, zombies: 0, bosses: 0, roofs: 1, durationSeconds: 90 },
  { id: 'squad', title: 'Squad versus camper in a multi-roof arena', bot: 'Camper', soldiers: 5, zombies: 0, bosses: 0, roofs: 8, durationSeconds: 90 },
  { id: 'horde', title: '300 zombies chase a runner', bot: 'Runner', soldiers: 0, zombies: 300, bosses: 0, roofs: 3, durationSeconds: 180 },
  { id: 'boss', title: 'Phased boss with zombie summons', bot: 'Kiter', soldiers: 0, zombies: 30, bosses: 1, roofs: 4, durationSeconds: 120 },
  { id: 'mission', title: 'Director-driven full mission', bot: 'Runner', soldiers: 4, zombies: 80, bosses: 1, roofs: 10, durationSeconds: 240 }
];
export function scenarioById(id: string): ScenarioDefinition | undefined { return SCENARIOS.find(scenario => scenario.id === id); }
