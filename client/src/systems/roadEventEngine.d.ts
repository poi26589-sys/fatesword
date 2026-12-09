import type { RoadEvent } from "../data/roadEvents.js";
import type { DiceRoll } from "./diceEngine.js";
import type { PlayerState, SkillState } from "./combatEngine.js";

export function pickRoadEvent(
  seen?: readonly string[],
  rng?: () => number
): { event: RoadEvent; seen: string[] };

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
}

export function applyRoadEventChoice(
  player: PlayerState,
  eventId: string,
  choiceId: string,
  options?: { rng?: () => number; roll?: () => DiceRoll; gold?: number }
): RoadEventOutcome;
