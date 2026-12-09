import type { DiceAnomaly, DiceRoll, DiceQuality } from "./diceEngine.js";
import type { FusionDefinition, SkillDefinition } from "../data/skills.js";

export interface SkillState {
  id: string;
  displayName?: string;
  quality: DiceQuality;
  multiplier: number;
  dice: [number, number];
  total: number;
  anomaly: DiceAnomaly;
  permanentMultiplier: number;
  cooldownLeft: number;
  locked?: boolean;
}

export type DiceRollInput = Omit<DiceRoll, "anomaly"> & {
  anomaly?: DiceAnomaly;
};

export interface PlayerState {
  classId: string;
  name: string;
  hp: number;
  maxHp: number;
  shield: number;
  skills: SkillState[];
  pendingSkills?: SkillState[];
  permanentMultiplier: number;
  evil: boolean;
  attackBonus: number;
  statuses: Record<string, unknown>;
  fusionCooldowns: Record<string, number>;
  /** Whole-run combat counters: player actions taken and fusions cast. */
  combatStats?: { turns: number; fusions: number };
  /** Route / medal bookkeeping owned by the page (never written by the engine). */
  runStats?: Record<string, unknown>;
  [extra: string]: unknown;
}

export function makeSkill(
  id: string,
  roll?: DiceRollInput | 0 | 6 | 12 | null,
  permanentMultiplier?: number
): SkillState;
export function normaliseRoll(
  roll?: DiceRollInput | 0 | 6 | 12 | null
): DiceRoll;
export function createPlayer(
  classId: string,
  initialSkills?: unknown[]
): PlayerState;
export interface EnemyDef {
  id: string;
  name: string;
  hp: number;
  attack: number;
  type: string;
  rank?: "elite" | "boss";
}
export const ENCOUNTERS: Readonly<Record<string, EnemyDef[]>>;
export function encounterEnemies(key: string, chapter?: number): EnemyDef[];
export function createCombat(
  player: PlayerState,
  nodeIndex?: number | string,
  options?: { chapter?: number; label?: string }
): any;
export function useSkill(
  state: any,
  skillId: string,
  targetId?: string,
  forced?: 0 | 6 | 12 | null
): any;
export function getAvailableFusions(player: PlayerState): FusionDefinition[];
export function fusionPower(player: PlayerState, definition: { materials?: readonly unknown[] }): number;
export function corruptPriest(
  player: PlayerState,
  rolls?: Array<DiceRollInput | 0 | 6 | 12 | null>
): PlayerState;
export function sanctifyPriest(
  player: PlayerState,
  roll?: DiceRollInput | 0 | 6 | 12 | null
): PlayerState;
export const LUCKY_COIN_BONUS: number;
export const CHAPTER_SCALE: Readonly<Record<number, readonly number[]>>;
export const RANKED_SCALE: Readonly<Record<number, readonly number[]>>;
export const HOLY_RULES: { readonly healBonus: number; readonly pairChance: number };
export function holyAmount(player: { holy?: boolean } | null | undefined, amount: number): number;
export function resetForBattle(player: PlayerState): PlayerState;
export type { DiceRoll, DiceQuality };
export type { FusionDefinition, SkillDefinition };
