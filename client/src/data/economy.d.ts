export const BATTLE_GOLD: Readonly<Record<"battle" | "elite" | "boss", number>>;
export function battleGold(kind?: string): number;
export const START_GOLD: number;
export const CAP_REFUND_GOLD: number;
export const LILITH_ALLOWANCE: number;
export const LILITH_MAX_GOLD: number;
export const TIMECARD_GOLD: number;
export const EXPENSE_NOTE_VALUE: number;
export const NEXT_RUN_BONUS: Readonly<Record<"unlucky" | "lightbulb" | "zero" | "firstDeath", number>>;
