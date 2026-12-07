export interface RoadEventChoice {
  readonly id: string;
  readonly label: string;
  readonly effect: string;
  readonly risky?: boolean;
}

export interface RoadEvent {
  readonly id: string;
  readonly title: string;
  readonly icon: "book" | "bag" | "mail" | "dice";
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
}>;
