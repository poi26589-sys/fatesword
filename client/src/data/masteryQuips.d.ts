export type MasteryPassive = { readonly id: "tip" | "breath"; readonly icon: string; readonly name: string; readonly text: string };
export const MASTERY_PASSIVES: Readonly<Record<"damage" | "utility", MasteryPassive>>;
export const MASTERY_RULES: Readonly<{ tipGold: number; healChance: number; heal: number; perBattle: number }>;
export const MASTERY_QUIPS: Readonly<Record<string, string>>;
