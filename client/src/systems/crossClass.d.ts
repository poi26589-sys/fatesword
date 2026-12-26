export interface CrossPlan { chapters: number[]; extra: number; used: number }
export const CROSS_LIMIT: number;
export const CROSS_ODDS: readonly number[];
export function rollCrossPlan(rng?: () => number): CrossPlan;
export function crossPlanOf(player: any): CrossPlan;
export function isCrossClass(player: any, skillId: string): boolean;
export function crossChances(player: any, chapter?: number): number;
export function canLearnCross(player: any, skillId: string, chapter?: number): boolean;
export function spendCross<P>(player: P, skillId: string, had?: boolean): P;
export function grantForbiddenBook<P>(player: P): P;
export function crossStatus(player: any, chapter?: number): string;
