export type AnomalyId = "egg" | "doublecast" | "divine";

export interface AnomalyMetadata {
  id: AnomalyId;
  name: string;
  description: string;
}

export interface AnomalyRules {
  stunChance: number;
  copyChance: number;
  maxHpHeal: number;
  cooldownResetChance: number;
}

export const ANOMALIES: Readonly<Record<AnomalyId, AnomalyMetadata>>;
export const ANOMALY_RULES: Readonly<AnomalyRules>;
