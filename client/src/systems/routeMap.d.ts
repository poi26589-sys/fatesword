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
}

export interface RouteState {
  chapter: number;
  at: string | null;
  visited: string[];
}

export const NODE_KINDS: Readonly<Record<RouteNodeType, { icon: string; label: string }>>;
export const CHAPTERS: readonly ChapterInfo[];
export const LAST_CHAPTER: number;
export const CHAPTER_NODES: Readonly<Record<number, readonly RouteNode[]>>;
export const ROUTE_NODES_BY_ID: Readonly<Record<string, RouteNode>>;
export function linkTargets(j: number, n: number, m: number, layerIndex?: number): number[];
export function chapterInfo(chapter: number): ChapterInfo;
export function chapterSteps(chapter: number): number;
export function startRoute(chapter?: number): RouteState;
export function routeNode(route: RouteState | null | undefined): RouteNode | null;
export function routeStep(route: RouteState | null | undefined): number;
export function nextChoices(route: RouteState | null | undefined): RouteNode[];
export function canMoveTo(route: RouteState, id: string): boolean;
export function moveTo(route: RouteState, id: string): RouteState;
export const SIGHT_LAYERS: number;
export function visibleIds(route: RouteState | null | undefined): Set<string>;
export function isChapterBoss(node: RouteNode | null | undefined): boolean;
export function isFinalNode(node: RouteNode | null | undefined): boolean;
export function nextChapterRoute(route: RouteState): RouteState;
export function isValidRoute(route: unknown): route is RouteState;
export function overallProgress(route: RouteState): { done: number; total: number };
export const UNKNOWN_EVENT_NAME: string;
export const UNKNOWN_EVENT_SUBTITLE: string;
