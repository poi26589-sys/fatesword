import type { RoadEvent } from "../data/roadEvents.js";
import type { DiceRoll } from "./diceEngine.js";
import type { PlayerState, SkillState } from "./combatEngine.js";

export function pickRoadEvent(
  seen?: readonly string[],
  rng?: () => number
): { event: RoadEvent; seen: string[] };

export const DECK_SIZE: Readonly<{ min: number; max: number }>;
export function buildEventDeck(rng?: () => number): Record<number, string[]>;
export function drawChapterEvent(
  player: any,
  chapter: number,
  rng?: () => number
): { eventId: string; player: any };

export function roadChoiceAvailability(
  player: PlayerState | null | undefined,
  eventId: string,
  choiceId: string,
  gold?: number
): { ok: boolean; reason: string };

export interface RoadEventOutcome {
  player: PlayerState;
  message: string;
  roll?: DiceRoll;
  /** Set when the roll is an ability check rather than a skill roll. */
  check?: { target: number };
  upgradedSkillId?: string;
  /** The +4 floor kicked in (只升不降). */
  floored?: boolean;
  newSkill?: SkillState;
  needsReplace?: boolean;
  disabled?: boolean;
  /** Gold won (+) or spent (−) by the choice. */
  goldDelta?: number;
  /** Achievement ids this choice unlocks. */
  achievements?: string[];
  /** v1.0 faction changes caused by the choice. */
  affinity?: { id: "lilith" | "beelzebub" | "satan"; from: number; to: number; delta: number }[];
  /** Romance pop-ups to show. */
  triggers?: ("lilithMax" | "jealousy" | "heart")[];
}

export function applyRoadEventChoice(
  player: PlayerState,
  eventId: string,
  choiceId: string,
  options?: { rng?: () => number; roll?: () => DiceRoll; gold?: number; heroName?: string }
): RoadEventOutcome;
