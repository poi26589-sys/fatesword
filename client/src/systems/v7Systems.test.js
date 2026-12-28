import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { ACHIEVEMENTS, ROYAL_ACHIEVEMENTS } from "./achievements.js";
import { newRomance, applyAffinity } from "./affinity.js";
import { STOCK_ODDS, drawSpecials, openShop, purchaseAffinity, restockChain, sellItem, specialsOpen } from "./blackMarket.js";
import {
  canUseBattleItem,
  createCombat,
  createPlayer,
  makeSkill,
  persuade,
  persuadeTarget,
  useBattleItem,
  useSkill,
} from "./combatEngine.js";
import { CROSS_LIMIT, canLearnCross, crossChances, grantForbiddenBook, spendCross } from "./crossClass.js";
import { readDeaths, recordDeath, setUndying, takeRunBonus, undyingEnabled } from "./deathLog.js";
import { diceResult } from "./diceEngine.js";
import { ENDINGS, codexCgUnlocked } from "./endings.js";
import { takeFate } from "./fate.js";
import { hiddenGoalReached, noteHiddenChoice } from "./hiddenEnding.js";
import { withRunPerks } from "./runPerks.js";
import { chapterNodes, everyPathHas } from "./routeMap.js";
import {
  clearCheckpoint,
  isFinishedRun,
  buildSave,
  parseSave,
  readCheckpoint,
  writeCheckpoint,
} from "./saveGame.js";
import { CODEX_CHARACTERS, CHAPTER_CG, endingCg } from "../components/game/assets.ts";
import { BADGE_CODES, EXTRA_BADGES, badgeFor } from "../components/game/badges.ts";
import { DOUBLE_EDGED } from "../data/merchantItems.js";
import { ROAD_EVENTS } from "../data/roadEvents.js";

const SRC = resolve(__dirname, "..");
const PUBLIC = resolve(SRC, "../public");
const store = () => {
  const map = new Map();
  return { getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)), removeItem: k => map.delete(k) };
};
const hero = (over = {}) => ({
  ...createPlayer("swordsman", [makeSkill("slash", diceResult(3, 5)), makeSkill("guard", diceResult(3, 4))]),
  romance: newRomance(),
  ...over,
});

describe("6_戰鬥與數值平衡表：骰子倍率", () => {
  it("0 → ×0, 1～5 → ×0.7, 6～8 → ×1, 9～10 → ×1.5, 11 → ×1.8, 12 → ×2", () => {
    expect(Array.from({ length: 13 }, (_, t) => diceResult(Math.min(6, t), t - Math.min(6, t)).multiplier)).toEqual([0, 0.7, 0.7, 0.7, 0.7, 0.7, 1, 1, 1, 1.5, 1.5, 1.8, 2]);
  });
});

describe("戰鬥嘴遁與道具列", () => {
  it("needs 8 / 9 / 10 for a mob, an elite and a boss; once per fight", () => {
    expect(persuadeTarget(createCombat(hero(), "goblin"))).toBe(8);
    expect(persuadeTarget(createCombat(hero(), "gargoyle"))).toBe(9);
    const boss = createCombat(hero(), "chickenboss");
    expect(persuadeTarget(boss)).toBe(10);
    expect(persuade(boss, diceResult(4, 6)).phase).toBe("won");
    const failed = persuade(boss, diceResult(4, 5));
    expect(failed.persuadeUsed).toBe(true);
    expect(failed.phase).not.toBe("won");
    expect(persuade(failed, diceResult(6, 6))).toBe(failed);
  });
  it("one battle item per turn, without spending the action", () => {
    const start = createCombat(hero({ items: { pep: 2 } }), "goblin");
    expect(canUseBattleItem(start, "pep")).toBe(true);
    const used = useBattleItem(start, "pep");
    expect(used.turn).toBe(start.turn);
    expect(used.player.items.pep).toBe(1);
    expect(canUseBattleItem(used, "pep")).toBe(false);
  });
});

describe("跨職業機緣", () => {
  it("only opened chapters allow a new cross-class skill; the forbidden book adds one", () => {
    let p = hero({ crossPlan: { chapters: [2], extra: 0, used: 0 } });
    expect(canLearnCross(p, "fireball", 1)).toBe(false);
    expect(canLearnCross(p, "whirlwind", 1)).toBe(true);
    expect(canLearnCross(p, "fireball", 2)).toBe(true);
    p = spendCross(p, "fireball");
    expect(crossChances(p, 3)).toBe(0);
    expect(crossChances(grantForbiddenBook(p), 3)).toBe(1);
    const greedy = { ...p, crossPlan: { chapters: [1, 1], extra: 9, used: 0 } };
    expect(crossChances(greedy, 1)).toBe(CROSS_LIMIT);
  });
});

describe("女神的命運佇列", () => {
  it("bends exactly the queued rolls, then leaves the dice alone", () => {
    let player = { fate: ["high", "zero"] };
    const first = takeFate(player, diceResult(0, 1));
    expect(first.roll.total).toBeGreaterThanOrEqual(10);
    const second = takeFate(first.player, diceResult(6, 6));
    expect(second.roll.total).toBe(0);
    const natural = diceResult(2, 3);
    expect(takeFate(second.player, natural).roll).toBe(natural);
  });
});

describe("全域死亡統計", () => {
  it("counts across runs: milestones, boss medals and the full set", () => {
    const s = store();
    expect(recordDeath({}, s).medals).toEqual(["death1"]);
    expect(takeRunBonus(s)).toBe(5);
    expect(takeRunBonus(s)).toBe(0);
    recordDeath({ bossId: "chickenboss" }, s);
    recordDeath({ bossId: "foxboss" }, s);
    const last = recordDeath({ bossId: "satanboss" }, s);
    expect(last.medals).toEqual(expect.arrayContaining(["deathSatan", "deathAll"]));
    expect(recordDeath({}, s).medals).toContain("death5");
    expect(readDeaths(s).total).toBe(5);
    expect(undyingEnabled(s)).toBe(true);
    setUndying(false, s);
    expect(undyingEnabled(s)).toBe(false);
  });
  it("不死小強 keeps 1 HP once per run", () => {
    const p = withRunPerks(hero({ hp: 1 }), ["death30"], { undying: true });
    const c = createCombat(p, "goblin");
    c.enemies[0].hp = c.enemies[0].maxHp = 9999;
    const saved = useSkill(c, "basic", c.enemies[0].id);
    expect(saved.player.hp).toBe(1);
    expect(useSkill(saved, "basic", c.enemies[0].id).phase).toBe("lost");
  });
});

describe("黑市雙刃劍", () => {
  it("stocks both masks under the black cloud, none once one is bought", () => {
    expect(drawSpecials(() => 0.99, {}, { darkCloud: true })).toEqual(["maskPearl", "maskCharcoal"]);
    expect(drawSpecials(() => 0.99, {}, { darkCloud: true, maskBought: "maskPearl" })).toEqual([]);
  });
  it("沒有劇情時多半不擺攤：雙刃劍各 25%，面膜 10% 且最多一款", () => {
    expect(STOCK_ODDS).toEqual({ doubleEdged: 0.25, forbiddenBook: 0.25, mask: 0.1 });
    expect(drawSpecials(() => 0.25, {}, { chapter: 2, hpRatio: 0.5 })).toEqual([]);
    const masks = r => drawSpecials(r, {}, { chapter: 1 }).filter(id => id.startsWith("mask"));
    expect(masks(() => 0)).toEqual(["maskPearl"]);
    const seq = [0.9, 0.9, 0.05, 0.9]; // 考勤表、秘笈沒中；面膜中，抽到第二款
    expect(masks(() => seq.shift())).toEqual(["maskCharcoal"]);
  });
  it("story goods never show up early, whatever the dice say", () => {
    for (const chapter of [1, 2, 3])
      for (const hpRatio of [0.1, 1]) {
        const out = drawSpecials(() => 0, {}, { chapter, hpRatio, romance: newRomance() });
        expect(out).not.toContain("loveBook");
        expect(out).not.toContain("sunglasses");
      }
    const rage = { ...newRomance(), jealous: true };
    expect(drawSpecials(() => 0.99, {}, { romance: rage })).toEqual(["loveBook"]);
    expect(drawSpecials(() => 0.99, {}, { romance: { ...rage, heartMode: true, bookDelivered: true } })).toEqual(["sunglasses"]);
  });
  it("the others follow the chapter and the hero's HP", () => {
    const at = opts => drawSpecials(() => 0.2, {}, opts).filter(id => id !== "forbiddenBook");
    expect(at({ chapter: 1 })).toEqual(["timecard"]);
    expect(at({ chapter: 2 })).toEqual(["timecard", "fakePillow"]);
    expect(at({ chapter: 3 })).toEqual(["fakePillow"]);
    expect(at({ chapter: 3, hpRatio: 0.5 })).toEqual(["concealer", "fakePillow"]);
  });
  it("the section closes with nothing left to sell, and an old stall drops early story goods", () => {
    const shop = { ...openShop(() => 0.99), specials: [] };
    expect(specialsOpen(shop)).toBe(false);
    expect(specialsOpen({ ...shop, specials: ["timecard"] })).toBe(true);
    expect(specialsOpen({ ...shop, specials: ["timecard"], sold: ["timecard"] })).toBe(false);
    expect(specialsOpen({ ...shop, specials: ["maskPearl", "maskCharcoal"], sold: ["maskPearl"] })).toBe(false);
    const old = restockChain({ ...shop, gifts: ["catPillow", "sunglasses"], specials: ["loveBook", "timecard"] }, newRomance());
    expect(old).toMatchObject({ gifts: ["catPillow"], specials: ["timecard"] });
  });
  it("every double-edged good moves somebody's affinity", () => {
    for (const item of DOUBLE_EDGED.filter(i => i.kind !== "concealer"))
      expect(Object.keys(purchaseAffinity(item, "swordsman")).length, item.id).toBeGreaterThan(0);
  });
  it("selling the royal pillow pays 25 gold and is gone", () => {
    const sale = sellItem("sellPillow", { royalPillow: 1 });
    expect(sale.gold).toBe(25);
    expect(sale.offer.affinity).toEqual({ beelzebub: -5 });
    expect(sale.items.royalPillow ?? 0).toBe(0);
  });
});

describe("存檔點與存檔搬移", () => {
  const state = { player: hero(), route: { chapter: 2, at: null, visited: [], seed: 9 }, completed: true, combat: null, gold: 40, eventId: null, pity: null };
  it("the chapter checkpoint survives and can be cleared", () => {
    const s = store();
    expect(readCheckpoint(s)).toBeNull();
    writeCheckpoint(state, s);
    expect(readCheckpoint(s)).toMatchObject({ gold: 40, route: { chapter: 2 } });
    clearCheckpoint(s);
    expect(readCheckpoint(s)).toBeNull();
  });
  it("a v4 save standing in the old 8-step chapter 3 restarts at its entrance", () => {
    const old = parseSave(JSON.stringify({ ...buildSave(state), version: 4, route: { chapter: 3, at: "c3-6-1", visited: ["c3-1-1", "c3-6-1"], seed: 9 } }));
    expect(old.route).toMatchObject({ chapter: 3, at: null, visited: [] });
    expect(isFinishedRun({ ...state, route: { chapter: 3, at: "c3-12-1", visited: [] } })).toBe(true);
  });
  it("chapter 3 is shuffled too and always offers a shrine and two events", () => {
    for (let seed = 1; seed <= 40; seed++)
      for (const kind of ["shrine", "event"]) expect(everyPathHas(chapterNodes(3, seed), kind)).toBe(true);
  });
});

describe("美術資源", () => {
  const onDisk = url => existsSync(join(PUBLIC, url.replace(/^\/+/, "")));
  it("every chapter, ending and badge picture exists", () => {
    for (const ch of [1, 2, 3]) expect(onDisk(CHAPTER_CG[ch]), `chapter ${ch}`).toBe(true);
    expect(Object.keys(ENDINGS)).toEqual(expect.arrayContaining(["A", "B1", "B2", "B3", "C", "D", "E"]));
    for (const e of Object.values(ENDINGS)) expect(onDisk(endingCg(e.image)), e.id).toBe(true);
    const codes = ACHIEVEMENTS.map(a => a.code);
    for (const code of BADGE_CODES) {
      expect(codes).toContain(code);
      expect(onDisk(badgeFor(code)), code).toBe(true);
    }
    // Every royal medal has its own art; only the souvenirs keep an emoji.
    expect(ROYAL_ACHIEVEMENTS.map(a => a.code).sort()).toEqual([...BADGE_CODES]);
    expect(readdirSync(join(PUBLIC, "images/icons/badges")).sort()).toEqual([...BADGE_CODES, ...EXTRA_BADGES].map(c => `${c.toLowerCase()}.webp`).sort());
    expect(badgeFor(undefined)).toBeNull();
    expect(CODEX_CHARACTERS).toBeTruthy();
  });
});

describe("結局 D 最高機密", () => {
  const files = [];
  const walk = dir => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (/\.(tsx?|jsx?|css)$/.test(name) && !/\.test\./.test(name)) files.push(path);
    }
  };
  walk(SRC);
  it("the score only exists in systems/, never in a component, a page or event data", () => {
    const leaks = files.filter(f => /hidden_d_score|HIDDEN_D_GOAL/.test(readFileSync(f, "utf8"))).map(f => f.slice(SRC.length + 1).replace(/\\/g, "/"));
    expect(leaks.every(f => f.startsWith("systems/")), leaks.join()).toBe(true);
  });
  it("adds no log line, message or medal hint", () => {
    const before = hero();
    const after = noteHiddenChoice(before, "buy/timecard");
    const { hidden_d_score, ...rest } = after;
    expect(hidden_d_score).toBeGreaterThan(0);
    expect(rest).toEqual(before);
    expect(hiddenGoalReached(before)).toBe(false);
    const medal = ACHIEVEMENTS.find(a => a.id === "endingD");
    expect(medal.hidden).toBe(true);
    expect(medal.riddle).not.toMatch(/國王|別西卜|零成就|上班/);
    for (const e of ROAD_EVENTS) expect(JSON.stringify(e)).not.toMatch(/隱藏分|結局 D|積分/);
  });
  it("the codex CG gate and the cheerleader stay independent of it", () => {
    expect(codexCgUnlocked({ medals: 0, dev: false, history: [] })).toBe(false);
    expect(applyAffinity(hero(), { goddess: 6 }).triggers).toContain("cheerleader");
  });
});
