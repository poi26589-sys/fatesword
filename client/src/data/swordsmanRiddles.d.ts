export interface RiddleOption {
  readonly text: string;
  /** The guard's comeback for picking this option, shown win or lose. */
  readonly quip: string;
}

export interface SwordsmanRiddle {
  readonly id: string;
  readonly question: string;
  readonly options: readonly [RiddleOption, RiddleOption, RiddleOption];
}

export const SWORDSMAN_RIDDLES: readonly SwordsmanRiddle[];
export function pickRiddle(rng?: () => number): SwordsmanRiddle;
