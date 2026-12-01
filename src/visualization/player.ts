export const PLAYER_SPEEDS = [0.5, 1, 2] as const;
export type PlayerSpeed = (typeof PLAYER_SPEEDS)[number];

/** Time each step stays on screen while playing, at 1× = `base` ms. */
export function stepDelayMs(speed: PlayerSpeed, base = 900): number {
  return Math.round(base / speed);
}

/** Keeps a step inside [0, last]; rounds a slider value to a whole step. */
export function clampStep(step: number, last: number): number {
  if (!Number.isFinite(step) || last <= 0) return 0;
  return Math.min(Math.max(Math.round(step), 0), last);
}

/** Step after pressing play: from the end it starts over at 0. */
export function playStart(step: number, last: number): number {
  return step >= last ? 0 : step;
}
