import type { RoadEventChoice } from "../data/roadEvents.js";
import type { CastId } from "../data/cast.js";
import type { DiceRoll } from "./diceEngine.js";
import type { PlayerState } from "./combatEngine.js";

export const DECK_SIZE: Readonly<{ min: number; max: number }>;
export function buildEventDeck(rng?: () => number): Record<number, string[]>;
export function drawChapterEvent(
  player: any,
  chapter: number,
  rng?: () => number
): { eventId: string; player: any };
export function roadChoiceAvailability(
  player: any,
  eventId: string,
  choiceId: string,
  gold?: number
): { ok: boolean; reason: string };
export function goddessHint(player: any, choice: RoadEventChoice): string;
export function cleansePending<P>(player: P): P;
export function eventItemName(key: string): string;

export interface RoadEventOutcome {
  player: PlayerState;
  message: string;
  roll?: DiceRoll;
  /** Set when the roll is an ability check rather than a skill roll. */
  check?: { target: number };
  disabled?: boolean;
  /** Gold won (+) or spent (−) by the choice. */
  goldDelta?: number;
  /** Achievement ids this choice unlocks. */
  achievements?: string[];
  affinity?: { id: CastId; from: number; to: number; delta: number }[];
  /** Romance pop-ups to show. */
  triggers?: ("lilithMax" | "jealousy" | "heart" | "cheerleader" | "goddessAngry")[];
  /** Encounter key of a battle that starts right away (SQ-11B). */
  fight?: string;
  /** SQ-23A: the page adds one locked medal's hint. */
  revealHint?: boolean;
}

export function applyRoadEventChoice(
  player: PlayerState,
  eventId: string,
  choiceId: string,
  options?: { rng?: () => number; roll?: () => DiceRoll; gold?: number; heroName?: string; chapter?: number }
): RoadEventOutcome;
