export type FusionHint = {
  fusionId: string;
  name: string;
  /** Slots still missing; each lists alternative skill ids. */
  missing: string[][];
  complete: boolean;
};
export type CandidateHint = FusionHint & {
  /** Display names of the partner cards (one per other slot). */
  partners: string[];
};
type Owned = ReadonlyArray<string | { id: string; locked?: boolean }> | Set<string>;
type Opts = { evil?: boolean };

export function fusionSlots(fusion: any): string[][];
export function learnable(slot: string[]): string[];
export function relatedFusions(player: any): string[];
export function skillName(id: string): string;
export function fusionDisplayName(fusion: any, evil?: boolean): string;
export function fusionHintsForSkill(skillId: string, owned: Owned, opts?: Opts): FusionHint[];
export function recipeLabel(hint: FusionHint): string;
export function fusionHintsForCandidate(
  candidateId: string,
  owned: Owned,
  opts?: Opts
): { ready: CandidateHint[]; potential: CandidateHint[] };
export function classesForTarget(target: string): string[];
export function classFusionUnlocks(target: string, owned: Owned, opts?: Opts): string[];
