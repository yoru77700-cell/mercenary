export interface MetricSnapshot { ticks: number; elapsedSeconds: number; activeEntities: number; behaviorSwitches: number; mistakes: number; stuckNpcSeconds: number; reactionSamples: number; reactionTotalSeconds: number }
export interface Evaluation { name: string; value: number; target: string; passed: boolean }
export const METRIC_TARGETS = Object.freeze({ reactionMin: 0.15, reactionMax: 0.4, maxBehaviorSwitchesPerSecond: 1.5, maxStuckFraction: 0.01, maxActiveEngagers: 25 });
export class MetricsCollector {
  ticks = 0; behaviorSwitches = 0; mistakes = 0; stuckNpcSeconds = 0; reactionSamples = 0; reactionTotalSeconds = 0;
  step(): void { this.ticks++; }
  addReaction(seconds: number): void { this.reactionSamples++; this.reactionTotalSeconds += seconds; }
  evaluate(elapsedSeconds: number, activeEntities: number, npcSeconds: number): Evaluation[] {
    const avgReaction = this.reactionSamples ? this.reactionTotalSeconds / this.reactionSamples : 0;
    const switchRate = this.behaviorSwitches / Math.max(1, elapsedSeconds);
    const stuckFraction = this.stuckNpcSeconds / Math.max(1, npcSeconds);
    return [
      { name: 'reaction time', value: avgReaction, target: '150–400 ms', passed: avgReaction >= METRIC_TARGETS.reactionMin && avgReaction <= METRIC_TARGETS.reactionMax },
      { name: 'behavior switches/s', value: switchRate, target: '<1.5', passed: switchRate < METRIC_TARGETS.maxBehaviorSwitchesPerSecond },
      { name: 'stuck NPC-time', value: stuckFraction, target: '<1%', passed: stuckFraction < METRIC_TARGETS.maxStuckFraction },
      { name: 'active entities', value: activeEntities, target: 'scenario-defined', passed: true }
    ];
  }
}
