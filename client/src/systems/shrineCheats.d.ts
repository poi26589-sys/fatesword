import type { DiceRoll } from "./diceEngine.js";

export type ShrineClassId = "swordsman" | "mage" | "priest" | "assassin";

export type ShrineCheatOption =
  | number
  | string
  | {
      delta?: 1 | -1;
      direction?: 1 | -1;
      change?: 1 | -1;
      /** Assassin settlement: zero-based roll indices currently on offer. */
      candidates?: readonly number[];
      /** Assassin settlement: zero-based roll index of the slot to overwrite. */
      targetIndex?: number;
    };

export interface ApplyShrineCheatInput {
  classId: ShrineClassId | string;
  evil?: boolean;
  rolls?: readonly DiceRoll[];
  /** Zero-based index; defaults to the final existing result. */
  currentIndex?: number;
  option?: ShrineCheatOption;
  used?: boolean;
  hp?: number;
  /** "class" (default): the class cheat. "blood": 血祭灌鉛 (any class). */
  mode?: "class" | "blood";
}

export interface ShrineCheatResult {
  rolls: DiceRoll[];
  message: string;
  used: boolean;
  disabled?: boolean;
  reason?: string;
  broken?: boolean;
  closed?: boolean;
  hpCost?: number;
  loadedNext?: boolean;
  modifiedIndex?: number;
  /** Assassin: zero-based index of the result that was copied. */
  sourceIndex?: number;
  /** Set when the blood sacrifice rewrote the result. */
  blood?: boolean;
}

export const BLOOD_CHEAT: Readonly<{
  hpCost: number;
  minHp: number;
  divineChance: number;
}>;

export function bloodCheatAvailability(input?: {
  rolls?: readonly DiceRoll[];
  currentIndex?: number;
  hp?: number;
  used?: boolean;
}): { ok: boolean; reason: string; index?: number };

/** Zero-based index the assassin copies at settlement; -1 with no history. */
export function assassinSwapSource(
  rolls: readonly DiceRoll[],
  candidateIndices?: readonly number[]
): number;

export function applyShrineCheat(
  input?: ApplyShrineCheatInput,
  rng?: () => number
): ShrineCheatResult;

export function rollLoadedDice(rng?: () => number): DiceRoll;
