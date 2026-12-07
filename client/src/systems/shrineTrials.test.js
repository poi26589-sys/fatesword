import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { SWORDSMAN_RIDDLES, pickRiddle } from "../data/swordsmanRiddles.js";
import {
  MAX_PITY_LAYERS,
  PITY_STORAGE_KEY,
  assassinTrialSettings,
  mageTrialSettings,
  pityLayers,
  readPity,
  recordTrialOutcome,
  resetPity,
} from "./shrinePity.js";

function memoryStorage(initial = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: key => (key in data ? data[key] : null),
    setItem: (key, value) => {
      data[key] = String(value);
    },
  };
}

const shrineSource = name =>
  readFileSync(resolve(__dirname, "../components/shrines", name), "utf8");

describe("swordsman riddle bank", () => {
  it("keeps the original riddle and adds at least six world-themed ones", () => {
    expect(SWORDSMAN_RIDDLES.length).toBeGreaterThanOrEqual(7);
    expect(SWORDSMAN_RIDDLES[0].question).toContain("先有雞還是先有蛋");
    const ids = SWORDSMAN_RIDDLES.map(r => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("gives every riddle exactly three distinct options, each with a guard comeback", () => {
    for (const riddle of SWORDSMAN_RIDDLES) {
      expect(riddle.question.length).toBeGreaterThan(5);
      expect(riddle.options).toHaveLength(3);
      expect(new Set(riddle.options.map(o => o.text)).size).toBe(3);
      for (const option of riddle.options) {
        expect(option.text.length).toBeGreaterThan(0);
        expect(option.quip.length).toBeGreaterThan(5);
      }
    }
  });

  it("can draw every riddle, and the maze still decides the answer at 1/3", () => {
    const n = SWORDSMAN_RIDDLES.length;
    for (let i = 0; i < n; i += 1) {
      expect(pickRiddle(() => (i + 0.5) / n)).toBe(SWORDSMAN_RIDDLES[i]);
    }
    expect(pickRiddle(() => 1)).toBe(SWORDSMAN_RIDDLES[n - 1]);
    const source = shrineSource("SwordShrine.tsx");
    expect(source).toContain("pickRiddle()");
    expect(source).toContain("Math.floor(Math.random() * 3)");
    expect(source).toContain(".quip");
  });
});

describe("trial pity counters", () => {
  it("reads missing or corrupt storage as zero, and survives no storage at all", () => {
    expect(readPity(memoryStorage())).toEqual({
      mageShrineFailCount: 0,
      assassinShrineFailCount: 0,
    });
    expect(
      readPity(memoryStorage({ [PITY_STORAGE_KEY]: "{not json" }))
    ).toEqual({ mageShrineFailCount: 0, assassinShrineFailCount: 0 });
    expect(readPity(null)).toEqual({
      mageShrineFailCount: 0,
      assassinShrineFailCount: 0,
    });
    const throwing = {
      getItem() {
        throw new Error("blocked");
      },
      setItem() {
        throw new Error("blocked");
      },
    };
    expect(() => recordTrialOutcome("mage", false, throwing)).not.toThrow();
  });

  it("stacks one layer per consecutive failure, capped at three, per trial", () => {
    const storage = memoryStorage();
    for (let i = 1; i <= 5; i += 1) {
      recordTrialOutcome("mage", false, storage);
      expect(readPity(storage).mageShrineFailCount).toBe(i);
      expect(pityLayers("mage", storage)).toBe(Math.min(i, MAX_PITY_LAYERS));
    }
    // The assassin counter is independent.
    expect(pityLayers("assassin", storage)).toBe(0);
    recordTrialOutcome("assassin", false, storage);
    expect(pityLayers("assassin", storage)).toBe(1);
    expect(pityLayers("mage", storage)).toBe(3);
  });

  it("resets only the trial that succeeded", () => {
    const storage = memoryStorage();
    recordTrialOutcome("mage", false, storage);
    recordTrialOutcome("mage", false, storage);
    recordTrialOutcome("assassin", false, storage);
    recordTrialOutcome("mage", true, storage);
    expect(readPity(storage)).toEqual({
      mageShrineFailCount: 0,
      assassinShrineFailCount: 1,
    });
    resetPity(storage);
    expect(readPity(storage).assassinShrineFailCount).toBe(0);
    expect(() => recordTrialOutcome("priest", false, storage)).toThrow();
  });

  it("mage 雞腳抽筋: +4 s and 15% slower per layer, max 3 layers", () => {
    expect(mageTrialSettings(0)).toEqual({ layers: 0, seconds: 15, speedMultiplier: 1 });
    expect(mageTrialSettings(1).seconds).toBe(19);
    expect(mageTrialSettings(2).seconds).toBe(23);
    expect(mageTrialSettings(3).seconds).toBe(27);
    expect(mageTrialSettings(1).speedMultiplier).toBeCloseTo(0.85);
    expect(mageTrialSettings(3).speedMultiplier).toBeCloseTo(0.55);
    expect(mageTrialSettings(9)).toEqual(mageTrialSettings(3));
  });

  it("assassin 多印一疊傳單: +1 flyer per layer (max 4), 15% shorter sight cones", () => {
    expect(assassinTrialSettings(0)).toEqual({ layers: 0, npcTotal: 10, flyers: 2, coneScale: 1 });
    expect(assassinTrialSettings(1).flyers).toBe(3);
    expect(assassinTrialSettings(1).coneScale).toBeCloseTo(0.85);
    expect(assassinTrialSettings(2).flyers).toBe(4);
    expect(assassinTrialSettings(3).flyers).toBe(4);
    expect(assassinTrialSettings(3).coneScale).toBeCloseTo(0.85);
    expect(assassinTrialSettings(7)).toEqual(assassinTrialSettings(3));
  });
});

describe("trial tuning contracts", () => {
  it("mage: 1.25× light, 1.3× hitbox, 0.3 s afterimage, hit-stop, feathers, pity", () => {
    const mage = shrineSource("MageShrine.tsx");
    expect(mage).toContain("LIGHT_RADIUS = 95 * 1.25");
    expect(mage).toContain("GHOST_MS = 300");
    expect(mage).toContain("hitStopUntil");
    expect(mage).toContain("chicken-feather");
    expect(mage).toContain('recordTrialOutcome("mage", won)');
    expect(mage).toContain("BASE_MOVE_MS / settings.speedMultiplier");
    const css = shrineSource("shrines.css");
    // inset −15% on every side → 130% of the visible box.
    expect(css).toMatch(/\.karate-chicken::before\s*\{[^}]*inset:\s*-15%/);
  });

  it("assassin: stealth party wiring — pity settings, outcome recording, flyer controls", () => {
    const assassin = shrineSource("AssassinShrine.tsx");
    expect(assassin).toContain('recordTrialOutcome("assassin", result.success)');
    expect(assassin).toContain("createParty(next)");
    expect(assassin).toContain("onContextMenu");
    expect(assassin).toContain('event.key === " "');
    expect(assassin).toContain("moveCode(event)");
    expect(assassin).toContain("keyDirection(keysRef.current)");
    expect(assassin).toContain("arenaRef.current?.focus");
    expect(assassin).toContain("<KeyHint />");
    expect(assassin).toContain("player-sweat");
    expect(assassin).toContain("party-trail");
    expect(assassin).toContain("emitComicImpact(FAIL_LINE)");
    const css = shrineSource("shrines.css");
    expect(css).toContain(".party-cone");
    expect(css).toContain(".party-door.is-open");
  });
});
