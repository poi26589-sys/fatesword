import type { DiceRoll } from "./diceEngine.js";
import type { FateKind } from "../data/roadEvents.js";
export function pendingFate(player: any): FateKind[];
export function takeFate<P, R extends DiceRoll>(player: P, roll: R, rng?: () => number): { roll: R & { fated?: FateKind }; player: P; fate: FateKind | null };
