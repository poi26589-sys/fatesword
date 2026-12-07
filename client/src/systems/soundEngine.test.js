import { describe, expect, it } from "vitest";
import { diceResult } from "./diceEngine.js";
import {
  VOICES,
  isSilentChar,
  playBlip,
  playRollResult,
  playSfx,
  rollSoundKind,
  setMuted,
  isMuted,
  voiceFor,
} from "./soundEngine.js";

describe("sound engine (pure parts, no AudioContext in node)", () => {
  it("picks the sad trombone for 0+0 and the golden chord for 11–12", () => {
    expect(rollSoundKind(diceResult(0, 0))).toBe("fail");
    expect(rollSoundKind(diceResult(5, 6))).toBe("gold");
    expect(rollSoundKind(diceResult(6, 6))).toBe("gold");
    expect(rollSoundKind(diceResult(5, 5))).toBe("plain");
    expect(rollSoundKind(diceResult(0, 1))).toBe("plain");
    expect(rollSoundKind(null)).toBe("plain");
  });

  it("gives each speaker a voice: low king, shrill princess, faint assassin", () => {
    expect(voiceFor("美男子國王")).toBe("king");
    expect(voiceFor("機率女神")).toBe("goddess");
    expect(voiceFor("鄰國魔王")).toBe("demon");
    expect(voiceFor("公主")).toBe("princess");
    expect(voiceFor("assassin")).toBe("assassin");
    expect(voiceFor(undefined)).toBe("narrator");
    expect(VOICES.king.freq).toBeLessThan(VOICES.narrator.freq);
    expect(VOICES.princess.freq).toBeGreaterThan(VOICES.narrator.freq);
    expect(VOICES.assassin.gain).toBeLessThan(VOICES.narrator.gain);
  });

  it("skips blips on spaces and punctuation", () => {
    expect(isSilentChar("，")).toBe(true);
    expect(isSilentChar("!")).toBe(true);
    expect(isSilentChar(" ")).toBe(true);
    expect(isSilentChar("王")).toBe(false);
  });

  it("is a safe no-op without a browser, and the mute flag toggles", () => {
    expect(() => playSfx("gold")).not.toThrow();
    expect(() => playRollResult(diceResult(0, 0))).not.toThrow();
    expect(() => playBlip("king")).not.toThrow();
    const before = isMuted();
    setMuted(!before);
    expect(isMuted()).toBe(!before);
    setMuted(before);
  });
});
