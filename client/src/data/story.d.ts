import type { EndingId } from "../systems/endings.js";

/** Scene art id (see components/game/ComicArt.tsx SCENES). */
export type PrologueCast =
  | "demon"
  | "carry"
  | "princess"
  | "scroll"
  | "goddess"
  | "party"
  | "dicerules";

export interface ProloguePanel {
  narration?: string;
  sfx?: string;
  cast?: PrologueCast;
  /** Typewriter voice (soundEngine VOICES id). */
  voice?: string;
  /** Which side of the frame the character art sits on; text takes the other. */
  focus?: "left" | "right" | "center";
  /** Put caption + bubble at the bottom when the faces fill the top of the art. */
  textAt?: "bottom";
  speaker?: string;
  emote?: string;
  line?: string;
  aside?: string;
}

export interface PrologueAct {
  id: string;
  act: string;
  title: string;
  scene: "night" | "throne" | "fate" | "ending";
  /** True ending: one full picture (STORY_ART id) for the whole act. */
  art?: string;
  panels: readonly ProloguePanel[];
}

export interface ClassQuip {
  mood: string;
  tone: string;
  line: string;
}

export const PROLOGUE_ACTS: readonly PrologueAct[];
export const CLASS_QUIPS: Readonly<Record<string, ClassQuip>>;

export const ENDING_TITLE: string;
export const ENDING_ACTS: readonly PrologueAct[];
export function endingActsFor(player: any): readonly PrologueAct[];
export const BRANCH_ACTS: Readonly<Partial<Record<EndingId, readonly Omit<PrologueAct, "act">[]>>>;
export function endingShow(ending: EndingId, player?: any, heroName?: string): readonly PrologueAct[];
