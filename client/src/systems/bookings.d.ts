export const DEBT_FOE: "debtcollector";
export function bookFight<P>(player: P, encounter: string): P & { nextEncounter: string };
export function planFight(
  player: any,
  node: { type: string; encounter?: string | null; chapter?: number },
  forced?: string | null
): { player: any; encounter: string; extra: string | null; debt: boolean };
