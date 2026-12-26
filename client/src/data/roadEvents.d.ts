import type { CastId } from "./cast.js";
export type FateKind = "high" | "low" | "zero" | "floor7";
export interface QuestOutcome {
  readonly gold?: number;
  readonly hp?: number;
  readonly hurt?: number;
  readonly maxHp?: number;
  readonly fullHeal?: boolean;
  readonly flatAttack?: number;
  readonly armor?: number;
  readonly affinity?: Readonly<Partial<Record<CastId | "monsters", number>>>;
  readonly items?: Readonly<Record<string, number>>;
  readonly achievements?: readonly string[];
  readonly buffs?: Readonly<Record<string, number>>;
  readonly flags?: Readonly<Record<string, unknown>>;
  readonly loot?: { readonly flat?: number; readonly pct?: number };
  readonly fate?: readonly FateKind[];
  readonly cheerleader?: boolean;
  readonly bobaTreated?: boolean;
  readonly longBuff?: { readonly label: string; readonly bonus: number; readonly battles: number };
  /** Encounter key: a forced battle right now. */
  readonly fight?: string;
  readonly whenFull?: QuestOutcome;
  readonly cleanse?: boolean;
  readonly revealHint?: boolean;
  readonly wedding?: "A" | "B";
  readonly message: string;
}
export interface RoadEventChoice {
  readonly id: string;
  readonly label: string;
  readonly effect: string;
  readonly risky?: boolean;
  /** Gold paid up front. */
  readonly cost?: number;
  readonly outcome?: QuestOutcome;
  readonly check?: { readonly target: number; readonly pass: QuestOutcome; readonly fail: QuestOutcome };
  readonly random?: readonly QuestOutcome[];
  readonly ifItem?: { readonly key: string; readonly yes: QuestOutcome; readonly no: QuestOutcome };
}
export interface RoadEvent {
  readonly id: string;
  /** Sheet id: SQ-01…SQ-36, WD-01…WD-03. */
  readonly code: string;
  readonly title: string;
  readonly icon: "book" | "bag" | "mail" | "dice" | "crown" | "glasses" | "cards" | "jelly";
  readonly line: string;
  readonly note: string;
  /** Chapter pools the event belongs to. */
  readonly chapters: readonly number[];
  readonly choices: readonly RoadEventChoice[];
  readonly wedding?: 1 | 2 | 3;
  readonly rare?: boolean;
}
export const ROAD_EVENTS: readonly RoadEvent[];
export const ROAD_EVENTS_BY_ID: Readonly<Record<string, RoadEvent>>;
export const WEDDING_EVENTS: Readonly<Record<number, string>>;
export const HERALD_ID: string;
export const RARE_EVENT_CHANCE: number;
export const CHAPTER_EVENT_POOLS: Readonly<Record<number, readonly string[]>>;
