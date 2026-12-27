export type RouteNodeType =
  | "battle"
  | "elite"
  | "boss"
  | "shrine"
  | "merchant"
  | "camp"
  | "event";

export interface RouteNode {
  id: string;
  chapter: number;
  layer: number;
  lane: number;
  lanes: number;
  type: RouteNodeType;
  name: string;
  subtitle: string;
  encounter: string | null;
  links: string[];
}

export interface ChapterInfo {
  id: number;
  title: string;
  short: string;
  tagline: string;
  bg: string | null;
  theme: string;
  layers: unknown[];
  monsterSheet: string;
}

export interface RouteState {
  chapter: number;
  at: string | null;
  visited: string[];
  /** v1.0 random topology seed (absent = hand-made layout). */
  seed?: number;
}

export const NODE_KINDS: Readonly<Record<RouteNodeType, { icon: string; label: string }>>;
export const CHAPTERS: readonly ChapterInfo[];
export const LAST_CHAPTER: number;
export const CHAPTER_NODES: Readonly<Record<number, readonly RouteNode[]>>;
export const ROUTE_NODES_BY_ID: Readonly<Record<string, RouteNode>>;
export function linkTargets(j: number, n: number, m: number, layerIndex?: number): number[];
export function chapterInfo(chapter: number): ChapterInfo;
export function chapterSteps(chapter: number): number;
export function startRoute(chapter?: number, seed?: number): RouteState;
export function seededRng(seed: number): () => number;
export function newRouteSeed(rng?: () => number): number;
export const REQUIRED_ON_EVERY_PATH: readonly RouteNodeType[];
/** Where the two 營火 of a chapter stand: [layer, lane]. */
export const CAMP_SLOTS: readonly (readonly [number, number])[];
export const NODE_BAG: Readonly<Record<string, number>>;
export const PATH_MINIMUMS: Readonly<Record<string, number>>;
export function minOnPath(nodes: readonly RouteNode[], kind: RouteNodeType): number;
export function hasBackToBack(nodes: readonly RouteNode[]): boolean;
export function everyPathHas(nodes: readonly RouteNode[], kind: RouteNodeType): boolean;
export function validLayout(nodes: readonly RouteNode[]): boolean;
export function chapterNodes(chapter: number, seed?: number): readonly RouteNode[];
export function nodeById(route: RouteState | null | undefined, id: string | null | undefined): RouteNode | null;
export function routeKinds(route: RouteState | null | undefined): string[];
export function routeNode(route: RouteState | null | undefined): RouteNode | null;
export function routeStep(route: RouteState | null | undefined): number;
export function nextChoices(route: RouteState | null | undefined): RouteNode[];
export function canMoveTo(route: RouteState, id: string): boolean;
export function moveTo(route: RouteState, id: string): RouteState;
export function typeAhead(route: RouteState | null | undefined, type: RouteNodeType): boolean;
export const SIGHT_LAYERS: number;
export function visibleIds(route: RouteState | null | undefined, sight?: number): Set<string>;
export function isChapterBoss(node: RouteNode | null | undefined): boolean;
export function isFinalNode(node: RouteNode | null | undefined): boolean;
export function nextChapterRoute(route: RouteState): RouteState;
export function isValidRoute(route: unknown): route is RouteState;
export function overallProgress(route: RouteState): { done: number; total: number };
export const UNKNOWN_EVENT_NAME: string;
export const UNKNOWN_EVENT_SUBTITLE: string;
