export const TITLES: Readonly<Record<string, string>>;
export interface RunPerks {
  pairPower: boolean;
  saint: boolean;
  duality: boolean;
  chickenGrudge: boolean;
  onsenRegular: boolean;
  undying: boolean;
  farSight: boolean;
}
export function perksFrom(medals?: readonly string[], opts?: { undying?: boolean }): RunPerks;
export function withRunPerks<P>(player: P, medals?: readonly string[], opts?: { undying?: boolean }): P;
export function bestTitle(medals?: readonly string[]): string;
