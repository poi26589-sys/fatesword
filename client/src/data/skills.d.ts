export type SkillTag = "神聖" | "暗黑" | "融合" | "終極技" | string;

export interface ClassDefinition {
  id: "swordsman" | "mage" | "priest" | "assassin" | string;
  name: string;
  hp: number;
  /** v7 base attack and starting shield. */
  attack: number;
  shield: number;
  tagline: string;
  description: string;
  color: string;
  skills: readonly string[];
}

export interface SkillDefinition {
  id: string;
  name: string;
  classId: string;
  cooldown: number;
  description: string;
  icon: string;
  tags: readonly SkillTag[];
  targeting?: "single" | "all";
  damageType?: string;
  damage?: number;
  [mechanic: string]: unknown;
}

export interface FusionDefinition {
  id: string;
  name: string;
  description: string;
  cooldown: number;
  icon: string;
  tags: readonly SkillTag[];
  materials: readonly (string | readonly string[])[];
  [mechanic: string]: unknown;
}

export const CLASS_IDS: {
  readonly SWORDSMAN: "swordsman";
  readonly MAGE: "mage";
  readonly PRIEST: "priest";
  readonly ASSASSIN: "assassin";
};
export const SKILL_IDS: Record<string, string>;
export const CLASSES: readonly ClassDefinition[];
export const CLASSES_BY_ID: Readonly<Record<string, ClassDefinition>>;
export const SKILLS: Readonly<Record<string, SkillDefinition>>;
export const SKILL_LIST: readonly SkillDefinition[];
export const FUSION_IDS: Readonly<Record<string, string>>;
export const FUSIONS: FusionDefinition[];
export const FUSION_BY_ID: Readonly<Record<string, FusionDefinition>>;
export const FUSION_DATA: FusionDefinition[];
export const FLAMEBLADE_ID: string;
export const TEMPLE_CROSS_ID: string;
export const IAI_SATSUJIN_ID: string;
export const CHAOS_CANNON_ID: string;
export const POISON_ELEMENTAL_ARRAY_ID: string;
export const SHADOW_REQUIEM_ID: string;
