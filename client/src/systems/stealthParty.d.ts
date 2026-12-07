export type Point = { x: number; y: number };
export type PartyNpc = Point & {
  id: number;
  heading: number;
  turnIn: number;
  speed: number;
  phrase: string;
  lured: boolean;
  isKey: boolean;
};
export type PartyState = {
  time: number;
  npcs: PartyNpc[];
  player: Point;
  target: Point | null;
  hasKey: boolean;
  stress: number;
  seenBy: number[];
  flyersLeft: number;
  cooldownUntil: number;
  lure: (Point & { until: number }) | null;
  coneLength: number;
  status: "playing" | "won" | "lost";
};
type Rng = () => number;

export const ARENA: Readonly<{ w: number; h: number }>;
export const DOOR: Readonly<Point>;
export const PARTY: Readonly<{
  coneLength: number;
  coneHalfAngle: number;
  stressRise: number;
  extraConeRise: number;
  stressFall: number;
  playerSpeed: number;
  keySpeed: number;
  npcSpeed: number;
  pickupRadius: number;
  doorRadius: number;
  flyerCooldown: number;
  lureSeconds: number;
  lureRadius: number;
  crowdRadius: number;
  doorClearance: number;
}>;
export const SMALL_TALK: readonly string[];
export const HYPE: readonly string[];
export function dist(a: Point, b: Point): number;
export function inCone(npc: Point & { heading: number }, point: Point, length: number, halfAngle?: number): boolean;
export function createParty(
  opts?: { npcTotal?: number; flyers?: number; coneScale?: number },
  rng?: Rng
): PartyState;
export function canThrowFlyer(state: PartyState): boolean;
export function throwFlyer(state: PartyState, point: Point, rng?: Rng): PartyState;
export function stepParty(state: PartyState, dt: number, rng?: Rng): PartyState;
export function steerTo(state: PartyState, point: Point): PartyState;
export function conePath(npc: Point & { heading: number }, length: number, halfAngle?: number): string;
export const MOVE_KEYS: Readonly<Record<string, Point>>;
export function moveCode(event: { code?: string; key?: string }): string | null;
export function keyDirection(held: Iterable<string>): Point;
export function moveBy(state: PartyState, dir: Point, dt: number): PartyState;
export function flyerSpotFor(state: PartyState): Point;
