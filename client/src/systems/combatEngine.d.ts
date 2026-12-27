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
  options?: { chapter?: number; label?: string; extra?: string | null }
): any;
export function useSkill(
  state: any,
  skillId: string,
  targetId?: string,
  forced?: DiceRollInput | 0 | 6 | 12 | null
): any;
export const PERSUADE_TARGETS: Readonly<{ mob: number; elite: number; boss: number }>;
export const PERSUADE_AFFINITY: Readonly<{ success: number; doubleSix: number }>;
export function enemyIntent(
  enemy: any,
  state: any
): { amount: number | null; skip: boolean; label: string; notes: string[] };
export function persuadeTarget(state: any): number;
export function monsterTip(state: any, rng?: () => number): any;
export function persuade(state: any, roll?: DiceRollInput | 0 | 6 | 12 | null): any;
export function canUseBattleItem(state: any, key: string): boolean;
export function useBattleItem(state: any, key: string, targetId?: string | null, rng?: () => number): any;
export function critChance(player: any): number;
export const PARITY_BONUS: number;
export const MEDLEY_DAMAGE: number;
export const FAKE_PILLOW_SHIELD: number;
export const CHICKEN_PHASE2: Readonly<Record<string, unknown>>;
export const FOX_PHASE2: Readonly<Record<string, unknown>>;
export const SATAN_PHASE2: Readonly<Record<string, unknown>>;
export const SATAN_RULES: Readonly<{ openingShield: number; laserEvery: number; laserDamage: number; giftAttack: number }>;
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
export const HOLY_RULES: { readonly healBonus: number; readonly pairChance: number; readonly pairFaceMax: number };
export function holyAmount(player: { holy?: boolean } | null | undefined, amount: number): number;
export function resetForBattle(player: PlayerState): PlayerState;
export type { DiceRoll, DiceQuality };
export type { FusionDefinition, SkillDefinition };
