export function needsEnemyTarget(skillId: string): boolean;
export function resolveSkillTarget(
  combat: { enemies?: { id: string; hp: number }[] } | null,
  skillId: string,
  chosen?: string | null
): { aim: string | null; pick: boolean };
