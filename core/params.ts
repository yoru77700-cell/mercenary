export interface SoldierParams { reactionMs: number; aimSpeed: number; aimNoiseDeg: number; aggression: number; patience: number; awareness: number; jumpFailBase: number }
export const SOLDIER_PRESETS: Readonly<Record<string, SoldierParams>> = {
  standard: { reactionMs: 260, aimSpeed: 135, aimNoiseDeg: 1.2, aggression: 0.55, patience: 0.5, awareness: 0.65, jumpFailBase: 0.07 },
  easy: { reactionMs: 360, aimSpeed: 100, aimNoiseDeg: 2.2, aggression: 0.35, patience: 0.65, awareness: 0.45, jumpFailBase: 0.1 },
  hard: { reactionMs: 175, aimSpeed: 175, aimNoiseDeg: 0.8, aggression: 0.75, patience: 0.4, awareness: 0.82, jumpFailBase: 0.04 }
};
export const SIM_HZ = 60;
export const FIXED_DT = 1 / SIM_HZ;
