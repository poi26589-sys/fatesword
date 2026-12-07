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
  choiceId: string
): { ok: boolean; reason: string };

export interface RoadEventOutcome {
  player: PlayerState;
  message: string;
  roll?: DiceRoll;
  upgradedSkillId?: string;
  /** The +4 floor kicked in (只升不降). */
  floored?: boolean;
  newSkill?: SkillState;
  needsReplace?: boolean;
  disabled?: boolean;
}

export function applyRoadEventChoice(
  player: PlayerState,
  eventId: string,
  choiceId: string,
  options?: { rng?: () => number; roll?: () => DiceRoll }
): RoadEventOutcome;
