export interface RoadEventChoice {
  readonly id: string;
  readonly label: string;
  readonly effect: string;
  readonly risky?: boolean;
}

export interface RoadEvent {
  readonly id: string;
  readonly title: string;
  readonly icon: "book" | "bag" | "mail" | "dice" | "crown" | "glasses" | "cards" | "jelly";
  readonly line: string;
  readonly note: string;
  readonly choices: readonly [RoadEventChoice, RoadEventChoice];
}

export const ROAD_EVENTS: readonly RoadEvent[];
export const ROAD_EVENTS_BY_ID: Readonly<Record<string, RoadEvent>>;
export const ROAD_EVENT_RULES: Readonly<{
  diaryHeal: number;
  blindedDamage: number;
  angerAttackBonus: number;
  potionMaxHpRatio: number;
  daifukuHeal: number;
  invulnerableTurns: number;
  replyShield: number;
  prayThreshold: number;
  vendingCost: number;
  bowHeal: number;
  kingGold: number;
  kingClumsy: number;
  kingHeal: number;
  sunglassesCost: number;
  teaseGold: number;
  teaseDamage: number;
  sunglassesShield: number;
  insightTarget: number;
  ambushDamage: number;
  snackShield: number;
  betCost: number;
  heartQueenCrit: number;
  slimeHeal: number;
  guessGold: number;
  snackHeal: number;
  snackGoldLoss: number;
  tipGold: number;
  tipAttack: number;
}>;
