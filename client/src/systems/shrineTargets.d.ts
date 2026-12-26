export type ShrineTarget = {
  id: string;
  name: string;
  trial: string;
  win: string;
  lose: string;
  temptation: boolean;
  /** The player's own class: always open. */
  own: boolean;
};
export const SHRINE_TARGET_ORDER: readonly string[];
export const SHRINE_TARGETS: Record<string, Omit<ShrineTarget, "id" | "temptation" | "own">>;
export function shrineTargetOptions(classId: string, evil?: boolean, holy?: boolean): ShrineTarget[];
export function shrineSkillPool<T extends { classId?: string }>(
  target: string,
  skills: Record<string, T>,
  opts?: { bonus?: boolean }
): T[];
export const PRIEST_TRIAL_SECONDS: 10;
