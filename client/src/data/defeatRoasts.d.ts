export interface DefeatRoast {
  speaker: string;
  line: string;
}
export const DEFEAT_ROASTS: readonly DefeatRoast[];
export function defeatRoast(node?: number, turn?: number): DefeatRoast;
