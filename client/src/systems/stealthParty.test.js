import { describe, expect, it } from "vitest";
import {
  DOOR,
  HYPE,
  PARTY,
  SMALL_TALK,
  canThrowFlyer,
  createParty,
  dist,
  flyerSpotFor,
  inCone,
  keyDirection,
  moveBy,
  moveCode,
  steerTo,
  stepParty,
  throwFlyer,
} from "./stealthParty.js";

/** Deterministic rng cycling through fixed values. */
const seq = (...values) => {
  let i = 0;
  return () => values[i++ % values.length];
};
const fixed = () => 0.5;

/** A tiny hand-built party: one key holder and one 大 E 人. */
function party(overrides = {}) {
  const base = createParty({ npcTotal: 2, flyers: 2 }, seq(0.3, 0.6, 0.2, 0.8));
  const npcs = [
    { ...base.npcs[0], x: 140, y: 20, heading: 0, turnIn: 99, speed: 0 },
    { ...base.npcs[1], x: 80, y: 50, heading: Math.PI, turnIn: 99, speed: 0 },
  ];
  return { ...base, npcs, ...overrides };
}

describe("超社恐派對：視線扇形", () => {
  it("只有在扇形角度與長度內才算被看到", () => {
    const npc = { x: 50, y: 50, heading: 0 };
    expect(inCone(npc, { x: 70, y: 50 }, 30)).toBe(true); // straight ahead
    expect(inCone(npc, { x: 70, y: 60 }, 30)).toBe(true); // ~27° off-axis
    expect(inCone(npc, { x: 30, y: 50 }, 30)).toBe(false); // behind
    expect(inCone(npc, { x: 50, y: 70 }, 30)).toBe(false); // 90° to the side
    expect(inCone(npc, { x: 85, y: 50 }, 30)).toBe(false); // too far
  });

  it("踏進視線社恐值快速上升、離開後緩慢下降；多道視線疊加更快", () => {
    // NPC 1 at (80,50) looks left (heading π): (60,50) is in its cone.
    let s = party({ player: { x: 60, y: 50 } });
    s = stepParty(s, 1, fixed);
    expect(s.seenBy).toEqual([1]);
    expect(s.stress).toBeCloseTo(PARTY.stressRise);
    const hidden = stepParty({ ...s, player: { x: 100, y: 50 } }, 1, fixed);
    expect(hidden.seenBy).toEqual([]);
    expect(hidden.stress).toBeCloseTo(PARTY.stressRise - PARTY.stressFall);
    expect(PARTY.stressRise).toBeGreaterThan(PARTY.stressFall * 3);

    const two = party({ player: { x: 60, y: 50 } });
    two.npcs.push({ ...two.npcs[1], id: 2, x: 60, y: 30, heading: Math.PI / 2 });
    const both = stepParty(two, 1, fixed);
    expect(both.seenBy.sort()).toEqual([1, 2]);
    expect(both.stress).toBeCloseTo(PARTY.stressRise * (1 + PARTY.extraConeRise));
  });

  it("社恐值滿 100% 立即失敗", () => {
    const s = stepParty(party({ player: { x: 60, y: 50 }, stress: 99 }), 0.5, fixed);
    expect(s.stress).toBe(100);
    expect(s.status).toBe("lost");
    // A finished party no longer changes.
    expect(stepParty(s, 1, fixed)).toBe(s);
  });
});

describe("超社恐派對：兩階段目標", () => {
  it("先摸走鑰匙，再回到門口才過關；沒鑰匙走到門口不算", () => {
    let s = party();
    expect(s.player).toEqual({ ...DOOR });
    s = stepParty(s, 0.1, fixed);
    expect(s.status).toBe("playing"); // standing at the door without the key

    // Sneak up behind the key holder (it faces right, so approach from the left).
    s = stepParty({ ...s, player: { x: 134, y: 20 } }, 0.05, fixed);
    expect(s.hasKey).toBe(true);
    expect(s.seenBy).toEqual([]);
    expect(s.status).toBe("playing");

    s = stepParty({ ...s, player: { x: DOOR.x + 3, y: DOOR.y } }, 0.05, fixed);
    expect(s.status).toBe("won");
  });

  it("刺客以固定速度走向游標，不會瞬移", () => {
    const s = steerTo(party(), { x: 150, y: DOOR.y });
    const next = stepParty(s, 0.5, fixed);
    expect(dist(next.player, DOOR)).toBeCloseTo(PARTY.playerSpeed * 0.5);
  });

  it("開場公平：除了守門的那位，沒人生在門口附近", () => {
    for (let k = 0; k < 20; k++) {
      const p = createParty({ npcTotal: 10 }, Math.random);
      expect(p.npcs).toHaveLength(10);
      expect(p.npcs.filter(n => n.isKey)).toHaveLength(1);
      for (const npc of p.npcs)
        expect(dist(npc, DOOR)).toBeGreaterThanOrEqual(PARTY.doorClearance - 0.001);
      expect(SMALL_TALK).toContain(p.npcs[1].phrase);
    }
  });
});

describe("「買一送一出國旅行」傳單誘餌", () => {
  it("每場 2 張、冷卻 3 秒；用完就不能再丟", () => {
    let s = party();
    expect(canThrowFlyer(s)).toBe(true);
    s = throwFlyer(s, { x: 80, y: 60 }, fixed);
    expect(s.flyersLeft).toBe(1);
    expect(canThrowFlyer(s)).toBe(false); // cooling down
    expect(throwFlyer(s, { x: 10, y: 10 }, fixed)).toBe(s);
    s = stepParty(s, PARTY.flyerCooldown + 0.01, fixed);
    expect(canThrowFlyer(s)).toBe(true);
    s = throwFlyer(s, { x: 80, y: 60 }, fixed);
    expect(s.flyersLeft).toBe(0);
    s = stepParty(s, PARTY.flyerCooldown + 0.01, fixed);
    expect(canThrowFlyer(s)).toBe(false);
  });

  it("範圍內大 E 人衝向傳單、視線轉向傳單並喊揪團；4 秒後恢復寒暄", () => {
    let s = throwFlyer(party({ player: { x: 60, y: 50 } }), { x: 100, y: 80 }, fixed);
    const lured = s.npcs.find(n => n.id === 1);
    expect(lured.lured).toBe(true);
    expect(HYPE).toContain(lured.phrase);
    expect(s.lure.until).toBeCloseTo(PARTY.lureSeconds);

    s = stepParty(s, 0.5, fixed);
    const npc = s.npcs.find(n => n.id === 1);
    // Facing the flyer, no longer the assassin standing at (60,50).
    const toFlyer = Math.atan2(80 - npc.y, 100 - npc.x);
    expect(Math.abs(npc.heading - toFlyer)).toBeLessThan(1e-9);
    expect(s.seenBy).not.toContain(1);
    // It moved toward the flyer.
    expect(dist(npc, { x: 100, y: 80 })).toBeLessThan(dist({ x: 80, y: 50 }, { x: 100, y: 80 }));

    // The key holder never leaves its spot, it only turns to look.
    const keyHolder = s.npcs.find(n => n.isKey);
    expect({ x: keyHolder.x, y: keyHolder.y }).toEqual({ x: 140, y: 20 });

    s = stepParty(s, PARTY.lureSeconds, fixed);
    expect(s.lure).toBeNull();
    expect(s.npcs.every(n => !n.lured)).toBe(true);
    expect(SMALL_TALK).toContain(s.npcs.find(n => n.id === 1).phrase);
  });

  it("保底：傳單多 1 張、視線縮短 15%", () => {
    const pity = createParty({ npcTotal: 10, flyers: 3, coneScale: 0.85 }, fixed);
    expect(pity.flyersLeft).toBe(3);
    expect(pity.coneLength).toBeCloseTo(PARTY.coneLength * 0.85);
  });
});

describe("鍵盤方向鍵＋WASD 即時移動", () => {
  it("方向鍵與 WASD 以實體按鍵辨識（大小寫、Shift 都不影響）", () => {
    expect(moveCode({ code: "ArrowUp", key: "ArrowUp" })).toBe("ArrowUp");
    expect(moveCode({ code: "KeyW", key: "W" })).toBe("KeyW");
    expect(moveCode({ key: "D" })).toBe("KeyD");
    expect(moveCode({ code: "KeyQ", key: "q" })).toBeNull();
  });
  it("同時按住 ↑ 和 → 斜向移動，相反方向互相抵銷", () => {
    expect(keyDirection(["ArrowUp", "ArrowRight"])).toEqual({ x: 1, y: -1 });
    expect(keyDirection(["KeyA", "KeyD"])).toEqual({ x: 0, y: 0 });
    expect(keyDirection(["KeyW", "ArrowUp"])).toEqual({ x: 0, y: -1 });
  });
  it("斜向速度與直線相同，並接管滑鼠目標", () => {
    const start = { ...steerTo(party(), { x: 150, y: 20 }), player: { x: 100, y: 50 } };
    const straight = moveBy(start, { x: 1, y: 0 }, 0.1);
    const diagonal = moveBy(start, { x: 1, y: -1 }, 0.1);
    const len = s => Math.hypot(s.player.x - 100, s.player.y - 50);
    expect(len(straight)).toBeCloseTo(PARTY.keySpeed * 0.1, 5);
    expect(len(diagonal)).toBeCloseTo(PARTY.keySpeed * 0.1, 5);
    expect(diagonal.target).toBeNull();
  });
  it("貼牆斜走會沿牆滑動，不會卡在角落", () => {
    const wall = { ...party(), player: { x: 3, y: 50 } };
    const slid = moveBy(wall, { x: -1, y: -1 }, 0.2);
    expect(slid.player.x).toBe(3);
    expect(slid.player.y).toBeLessThan(50);
    const corner = { ...party(), player: { x: 3, y: 3 } };
    const out = moveBy(corner, { x: 1, y: 1 }, 0.2);
    expect(out.player.x).toBeGreaterThan(3);
    expect(out.player.y).toBeGreaterThan(3);
  });
  it("空白鍵的傳單落在最近大 E 人的另一側，把人群引離刺客", () => {
    const s = party();
    const spot = flyerSpotFor(s);
    const near = s.npcs.reduce((a, b) => (dist(a, s.player) <= dist(b, s.player) ? a : b));
    expect(dist(spot, s.player)).toBeGreaterThan(dist(near, s.player));
  });
});
