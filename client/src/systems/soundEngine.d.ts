export type VoiceId =
  | "king"
  | "demon"
  | "princess"
  | "goddess"
  | "swordsman"
  | "mage"
  | "priest"
  | "assassin"
  | "narrator";

export type SfxKind =
  | "tick"
  | "hover"
  | "click"
  | "dice"
  | "thud"
  | "gulp"
  | "gold"
  | "heartbeat"
  | "flyer"
  | "fail"
  | "impact"
  | "hit"
  | "win"
  | "gradeS"
  | "gradeA"
  | "gradeF";

export const VOICES: Readonly<
  Record<VoiceId, { freq: number; type: OscillatorType; gain: number }>
>;
export function voiceFor(speaker?: string | null): VoiceId;
export function rollSoundKind(roll: unknown): "fail" | "gold" | "plain";
export function isSilentChar(ch: string | undefined): boolean;
export function isMuted(): boolean;
export function setMuted(next: boolean): void;
export function subscribeMuted(fn: (muted: boolean) => void): () => void;
export function unlockAudio(): AudioContext | null;
export function installAudioUnlock(): () => void;
export function playSfx(kind: SfxKind): void;
export function playRollResult(roll: unknown): void;
export function playGradeSting(grade: string | null | undefined): void;
export function playBlip(voice?: string): void;
export function installUiSounds(root?: Document | HTMLElement | null): () => void;
