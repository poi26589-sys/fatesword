import { describe, expect, it, vi } from "vitest";
import {
  GRADES,
  MAX_FUMBLE_LAYERS,
  RollEngine,
  faceWeights,
  gradeFor,
  gradeOdds,
  totalDistribution,
} from "./rollEngine.js";

/** rng that walks a fixed list of unit values (then repeats the last). */
function seq(...values) {
  let i = 0;
  return () => values[Math.min(i++, values.length - 1)];
}
const FACE = f => (f + 0.5) / 7; // unit value that lands on face f with uniform weights
const sum = o => GRADES.reduce((a, g) => a + o[g], 0);

describe("RollEngine 等級與權重", () => {
  it("grades totals F 0–2 · C 3–5 · B 6–8 · A 9–10 · S 11–12", () => {
    expect([0, 2, 3, 5, 6, 8, 9, 10, 11, 12].map(gradeFor)).toEqual(
      ["F", "F", "C", "C", "B", "B", "A", "A", "S", "S"]
    );
  });

  it("0 layers = the old uniform dice (F 6/49, S 3/49)", () => {
    expect(faceWeights(0)).toEqual([1, 1, 1, 1, 1, 1, 1]);
    const odds = gradeOdds(0);
    expect(odds.F).toBeCloseTo(6 / 49);
    expect(odds.S).toBeCloseTo(3 / 49);
    expect(sum(odds)).toBeCloseTo(1);
    expect(totalDistribution().reduce((a, b) => a + b, 0)).toBeCloseTo(1);
  });

  it("each fumble layer shifts weight to high faces; at 3 layers F is impossible", () => {
    const f = [0, 1, 2, 3].map(l => gradeOdds(l).F);
    const s = [0, 1, 2, 3].map(l => gradeOdds(l).S);
    expect(f[1]).toBeLessThan(f[0]);
    expect(f[2]).toBeLessThan(f[1]);
    expect(f[3]).toBe(0);
    expect(s[1]).toBeGreaterThan(s[0]);
    expect(s[2]).toBeGreaterThan(s[1]);
    expect(sum(gradeOdds(3))).toBeCloseTo(1);
    expect(faceWeights(9)).toEqual(faceWeights(MAX_FUMBLE_LAYERS)); // capped
  });

  it("draws the same faces as Math.random × 7 when there is no pity", () => {
    const engine = new RollEngine({ rng: seq(FACE(4), FACE(2)) });
    const roll = engine.roll();
    expect(roll.dice).toEqual([4, 2]);
    expect(roll.grade).toBe("B");
    expect(roll.fumbleLayers).toBe(0);
  });
});

describe("fumbleCount 保底", () => {
  it("F adds a layer (max 3); B/C keep it; A/S clear it", () => {
    const engine = new RollEngine({ rng: () => 0 }); // 0+0 every draw
    engine.roll();
    engine.roll();
    expect(engine.fumbleCount).toBe(2);
    // 2 layers: weights [.5,.5,1,1,1,1.5,1.5] (sum 7) → faces 2 and 3 = 5 → C
    engine.rng = seq(1.5 / 7, 2.5 / 7);
    expect(engine.roll().grade).toBe("C");
    expect(engine.fumbleCount).toBe(2);
    engine.rng = () => 0;
    engine.roll();
    expect(engine.fumbleCount).toBe(3);
    engine.rng = () => 0.999; // 6+6 → S
    expect(engine.roll().grade).toBe("S");
    expect(engine.fumbleCount).toBe(0);
  });

  it("at 3 layers an F is re-drawn (reason pity) and never lands", () => {
    const onReroll = vi.fn();
    const engine = new RollEngine({ fumbleCount: 3, onReroll, rng: seq(0, 0, 0.999, 0.4) });
    const roll = engine.roll();
    expect(roll.grade).not.toBe("F");
    expect(roll.pity).toBe(true);
    expect(onReroll).toHaveBeenCalledTimes(1);
    expect(onReroll.mock.calls[0][0].reason).toBe("pity");
    expect(onReroll.mock.calls[0][0].previous.grade).toBe("F");
  });

  it("even a stuck rng can't fumble at the cap (falls back to 1+2)", () => {
    const engine = new RollEngine({ fumbleCount: 3, rng: () => 0 });
    const roll = engine.roll();
    expect(roll.dice).toEqual([1, 2]);
    expect(roll.grade).toBe("C");
    expect(roll.anomaly).toBeNull();
  });

  it("forced dev rolls ignore weights and leave the counter alone", () => {
    const engine = new RollEngine({ fumbleCount: 2 });
    const roll = engine.roll({ forced: 0 });
    expect(roll.dice).toEqual([0, 0]);
    expect(roll.forced).toBe(true);
    expect(engine.fumbleCount).toBe(2);
  });

  it("over many rolls the counter never leaves 0～3", () => {
    const engine = new RollEngine();
    for (let i = 0; i < 2000; i++) {
      engine.roll();
      expect(engine.fumbleCount).toBeGreaterThanOrEqual(0);
      expect(engine.fumbleCount).toBeLessThanOrEqual(MAX_FUMBLE_LAYERS);
    }
  });
});

describe("遺物鉤子 onFumbleRolled / onReroll", () => {
  it("onFumbleRolled gets the roll and the new layer count", () => {
    const hook = vi.fn();
    const engine = new RollEngine({ rng: () => 0, onFumbleRolled: hook });
    engine.roll();
    expect(hook).toHaveBeenCalledTimes(1);
    expect(hook.mock.calls[0][0].roll.grade).toBe("F");
    expect(hook.mock.calls[0][0].fumbleCount).toBe(1);
  });

  it("a relic can answer { reroll: true } for one free re-draw", () => {
    const rerolls = [];
    const engine = new RollEngine({ rng: seq(0, 0, FACE(5), FACE(5)) });
    engine.onFumbleRolled(() => ({ reroll: true }));
    engine.onReroll(e => rerolls.push(e.reason));
    const roll = engine.roll();
    expect(roll.dice).toEqual([5, 5]);
    expect(roll.rerolled).toBe("hook");
    expect(rerolls).toEqual(["hook"]);
  });

  it("a hook re-draw that fumbles again does not loop", () => {
    const hook = vi.fn(() => "reroll");
    const engine = new RollEngine({ rng: () => 0, onFumbleRolled: hook });
    const roll = engine.roll();
    expect(roll.grade).toBe("F");
    expect(hook).toHaveBeenCalledTimes(2); // original + the re-draw, no third
    expect(engine.fumbleCount).toBe(2);
  });

  it("manual reroll() emits its reason; unsubscribe and broken hooks are safe", () => {
    const seen = [];
    const engine = new RollEngine({ rng: () => 0.5 });
    const off = engine.onReroll(e => seen.push(e.reason));
    engine.onReroll(() => {
      throw new Error("bad relic");
    });
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const first = engine.roll();
    engine.reroll(first, "luckyCoin");
    off();
    engine.reroll(first, "ignored");
    expect(seen).toEqual(["luckyCoin"]);
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
    expect(() => engine.on("nope", () => {})).toThrow();
  });
});
