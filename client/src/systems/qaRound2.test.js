import { afterEach, describe, expect, it, vi } from "vitest";
import { createCombat, createPlayer, enemyIntent, makeSkill, persuade, useSkill } from "./combatEngine.js";
import { bookFight, planFight } from "./bookings.js";
import { ENDINGS, endingLines, routeStyles } from "./endings.js";
import { applyRoadEventChoice } from "./roadEventEngine.js";
import { ENDING_ACTS, endingActsFor } from "../data/story.js";
import { shareText } from "../data/shareStats.js";
import { statusPills } from "../data/statusLabels.js";
import { enemyTaunt } from "../data/enemyTaunts.js";
import { diceResult } from "./diceEngine.js";
import { BOOK_KEY, jealousyRescue, newRomance } from "./affinity.js";
import { buildSave, endingPending, isFinishedRun, readSave, writeSave } from "./saveGame.js";

afterEach(() => vi.restoreAllMocks());

const memory = () => {
  const m = new Map();
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
};

describe("QA #1 冰霜新星", () => {
  const cast = (roll, random) => {
    const c = createCombat(createPlayer("mage", [makeSkill("frost", roll)]), "toad", { chapter: 2 });
    vi.spyOn(Math, "random").mockReturnValue(random);
    return useSkill(c, "frost", c.enemies[0].id).log.some(l => l.includes("被凍結了"));
  };
  it("freezes an enemy that was never stunned, at 20% / 40%", () => {
    expect(cast(diceResult(3, 4), 0.19)).toBe(true);
    expect(cast(diceResult(3, 4), 0.21)).toBe(false);
    expect(cast(diceResult(4, 6), 0.39)).toBe(true);
    expect(cast(diceResult(4, 6), 0.41)).toBe(false);
  });
});

describe("QA #2 最終戰存檔", () => {
  const won = extra => ({
    player: { ...createPlayer("mage", [makeSkill("frost", diceResult(3, 4))]), ...extra },
    route: { chapter: 3, at: "c3-12-1", visited: ["c3-12-1"], seed: 7 },
    completed: false, combat: { phase: "won", enemies: [] }, gold: 5, eventId: null, pity: null,
  });
  it("keeps the run until the ending is recorded, then clears it", () => {
    const s = memory();
    expect(writeSave(won(), s)).toBe(true);
    expect(endingPending(readSave(s))).toBe(true);
    expect(writeSave(won({ ended: true }), s)).toBe(false);
    expect(readSave(s)).toBeNull();
    expect(isFinishedRun(buildSave(won({ ended: true })))).toBe(true);
  });
});

describe("QA #4 吃醋保底", () => {
  const road = { chapter: 3, merchantAhead: false, eventAhead: false, gold: 0, bookPrice: 25 };
  const hero = (romance, items = {}) => ({ romance: { ...newRomance(), ...romance }, items });
  it("only delivers when the road ahead has no shop, and never while one is left", () => {
    expect(jealousyRescue(hero({ jealous: true }), road)).toBe("merchant");
    expect(jealousyRescue(hero({ jealous: true }), { ...road, merchantAhead: true })).toBeNull();
    expect(jealousyRescue(hero({ jealous: true }), { ...road, chapter: 2 })).toBeNull();
    expect(jealousyRescue(hero({}), road)).toBeNull();
  });
  it("comes back once the book is affordable, but not after a refusal", () => {
    expect(jealousyRescue(hero({ jealous: true, rescueServed: "short" }), road)).toBeNull();
    expect(jealousyRescue(hero({ jealous: true, rescueServed: "short" }), { ...road, gold: 25 })).toBe("merchant");
    expect(jealousyRescue(hero({ jealous: true, rescueServed: "done" }), { ...road, gold: 99 })).toBeNull();
  });
  it("after the book is delivered the sunglasses are delivered too, unless already bought", () => {
    const flash = { jealous: true, bookDelivered: true, heartMode: true, rescueServed: "done" };
    expect(jealousyRescue(hero(flash), road)).toBe("shades");
    expect(jealousyRescue(hero(flash), { ...road, merchantAhead: true })).toBeNull();
    expect(jealousyRescue(hero(flash, { sunglasses: 1 }), road)).toBeNull();
    expect(jealousyRescue({ ...hero(flash), bought: { sunglasses: true } }, road)).toBeNull();
    expect(jealousyRescue(hero({ ...flash, shadesServed: "done" }), { ...road, gold: 99 })).toBeNull();
    expect(jealousyRescue(hero({ ...flash, shadesServed: "short" }), { ...road, gold: 5, shadesPrice: 20 })).toBeNull();
    expect(jealousyRescue(hero({ ...flash, shadesServed: "short" }), { ...road, gold: 20, shadesPrice: 20 })).toBe("shades");
  });
  it("with the book in the bag the herald flies in once no event is left", () => {
    const bag = { [BOOK_KEY]: 1 };
    expect(jealousyRescue(hero({ jealous: true }, bag), road)).toBe("herald");
    expect(jealousyRescue(hero({ jealous: true }, bag), { ...road, eventAhead: true })).toBeNull();
    expect(jealousyRescue(hero({ jealous: true, heraldStranded: true }, bag), road)).toBeNull();
  });
});

describe("QA #10 傷害預告", () => {
  it("matches the damage the enemy really deals", () => {
    for (const setup of [
      () => {},
      (c) => (c.enemies[0].romanceMultiplier = 2),
      (c) => (c.enemies[0].statuses.confused = 1),
      (c) => (c.enemies[0].heart = true),
      (c) => { c.enemies[0].attackBonus = 0.3; c.enemies[0].flatAttackBonus = 4; c.enemies[0].romanceMultiplier = 2; },
    ]) {
      const c = createCombat(createPlayer("swordsman", [makeSkill("slash", diceResult(3, 4))]), "toad", { chapter: 2 });
      c.player.shield = 0;
      setup(c);
      const { amount } = enemyIntent(c.enemies[0], c);
      const after = useSkill(c, "basic", c.enemies[0].id, diceResult(1, 2));
      expect(c.player.hp - after.player.hp).toBe(amount);
    }
  });
  it("says when an enemy will not attack", () => {
    const c = createCombat(createPlayer("mage", []), "toad", { chapter: 2 });
    c.enemies[0].statuses.frozen = 1;
    expect(enemyIntent(c.enemies[0], c)).toMatchObject({ skip: true, label: "凍結中，跳過行動" });
  });
});

describe("QA #12 凍結與偷學", () => {
  const fight = () => {
    const c = createCombat(createPlayer("swordsman", [makeSkill("slash", diceResult(3, 4))]), "toad", { chapter: 2 });
    c.player.shield = 0;
    return c;
  };
  it("a frozen player loses exactly one action", () => {
    const c = fight();
    c.player.statuses.frozen = 1;
    const once = useSkill(c, "slash", c.enemies[0].id);
    expect(once.enemies[0].hp).toBe(c.enemies[0].hp);
    expect(once.turn).toBe(2);
    expect(useSkill(once, "slash", c.enemies[0].id).enemies[0].hp).toBeLessThan(c.enemies[0].hp);
  });
  it("stolen 魔力護盾 softens the hit and reflects, 鐵壁 reflects, 煙霧 dodges", () => {
    const plain = fight();
    const id = plain.enemies[0].id;
    const base = plain.enemies[0].hp - useSkill(plain, "slash", id).enemies[0].hp;
    const swing = enemyIntent(plain.enemies[0], plain).amount;
    const a = fight();
    a.enemies[0].statuses.magicShield = { reduction: 0.6, reflectRatio: 0.5, remaining: 1 };
    const ra = useSkill(a, "slash", id);
    expect(a.enemies[0].hp - ra.enemies[0].hp).toBe(Math.round(base * 0.4));
    expect(ra.enemies[0].statuses.magicShield).toBeUndefined();
    expect(a.player.hp - ra.player.hp).toBe(swing + Math.round(base * 0.5));
    const b = fight();
    b.enemies[0].statuses.guard = { nextAttackBonus: 5, reflect: 7 };
    const rb = useSkill(b, "slash", id);
    expect(b.player.hp - rb.player.hp).toBe(swing + 5 + 7);
    expect(rb.enemies[0].statuses.guard).toBeUndefined();
    const s = fight();
    s.enemies[0].statuses.smoke = { chance: 1, counterDamage: 6 };
    const rs = useSkill(s, "slash", id);
    expect(rs.enemies[0].hp).toBe(s.enemies[0].hp);
    expect(s.player.hp - rs.player.hp).toBe(swing + 6);
    expect(rs.enemies[0].statuses.smoke).toBeUndefined();
  });
});

describe("QA #14 預約戰鬥與討債刺客", () => {
  const hero = extra => ({ romance: newRomance(), ...extra });
  it("a booking waits for the next normal fight, and an older one is not lost", () => {
    const boss = planFight(hero({ nextEncounter: "revengemonkeys", extraFoe: "debtcollector" }), { type: "boss", encounter: "foxboss", chapter: 2 });
    expect(boss).toMatchObject({ encounter: "foxboss", extra: null, player: { nextEncounter: "revengemonkeys", extraFoe: "debtcollector" } });
    const booked = bookFight(hero({ nextEncounter: "revengemonkeys" }), "oni");
    const now = planFight(booked, { type: "event", chapter: 2 }, "oni");
    expect(now).toMatchObject({ encounter: "oni", player: { nextEncounter: "revengemonkeys" } });
    const next = planFight(now.player, { type: "battle", encounter: "toad", chapter: 2 });
    expect(next.encounter).toBe("revengemonkeys");
    expect(next.player.nextEncounter).toBeUndefined();
  });
  it("only one debt collector stands in a fight and per chapter", () => {
    const angry = { ...newRomance(), affinity: { ...newRomance().affinity, lilith: -5 } };
    const p = planFight({ romance: angry, extraFoe: "debtcollector" }, { type: "battle", encounter: "toad", chapter: 2 });
    expect(p).toMatchObject({ encounter: "toad", extra: "debtcollector", debt: false });
    expect(planFight(p.player, { type: "battle", encounter: "toad", chapter: 2 }).debt).toBe(false);
    const ids = createCombat(createPlayer("mage", []), "debtcollector", { chapter: 2, extra: "debtcollector" }).enemies.map(e => e.id);
    expect(ids).toEqual(["debtcollector"]);
  });
});

describe("QA #15 印堂發黑", () => {
  it("ignores 0+0 printed on a card, counts a live throw", () => {
    const c = createCombat(createPlayer("swordsman", [makeSkill("slash", diceResult(0, 0))]), "toad", { chapter: 2 });
    expect(useSkill(c, "slash", c.enemies[0].id).player.darkCloud).toBeFalsy();
    expect(useSkill(c, "basic", c.enemies[0].id, diceResult(0, 0)).player.darkCloud).toBe(true);
    expect(persuade(c, diceResult(0, 0)).player.darkCloud).toBe(true);
  });
});

describe("QA #18 黑市貨架存檔", () => {
  it("keeps the shelf, sold items and refreshes left", () => {
    const s = memory();
    const shop = { shelf: ["daifuku"], sold: ["daifuku"], refreshesLeft: 0, gifts: [], surcharge: 5 };
    writeSave({ player: createPlayer("mage", []), route: { chapter: 1, at: null, visited: [], seed: 3 }, completed: false, combat: null, gold: 9, shop }, s);
    expect(readSave(s).shop).toEqual(shop);
  });
});

describe("QA #23 九尾狐娘閃避", () => {
  it("never dodges a heal, and a dodged hit leaves no poison", () => {
    const c = createCombat(createPlayer("assassin", [makeSkill("poison", diceResult(3, 4)), makeSkill("heal", diceResult(3, 4))]), "foxboss", { chapter: 2 });
    c.enemies[0].evasion = 1;
    expect(useSkill(c, "heal", "foxboss").log.join()).not.toContain("躲開了");
    const hit = useSkill(c, "poison", "foxboss");
    expect(hit.log.join()).toContain("躲開了");
    expect(hit.enemies[0].statuses.poison).toBeUndefined();
  });
});

describe("QA 文案", () => {
  const p = (extra = {}) => ({ romance: { ...newRomance(), ...(extra.romance ?? {}) }, ...extra });
  const mood = (id, v) => ({ affinity: { ...newRomance().affinity, [id]: v } });
  it("#6/#7/#26 endings follow the run", () => {
    expect(endingLines("B2", p())[2]).not.toContain("推了推");
    expect(endingLines("B2", p({ bought: { sunglasses: true } }))[2]).toContain("推了推");
    expect(endingLines("A", p({ romance: mood("lilith", -4) }))[3]).toContain("退件");
    expect(endingActsFor({ wonByTalk: true })[0].panels[0].narration).not.toContain("最後一擊");
    expect(endingActsFor({})).toBe(ENDING_ACTS);
    expect(JSON.stringify(endingActsFor(p({ romance: mood("lilith", -4) })))).not.toContain("調漲");
    expect(JSON.stringify(endingActsFor(p()))).toContain("調漲");
  });
  it("#8 the share text names the ending", () => {
    expect(shareText({ className: "劍士", player: {}, endingTitle: ENDINGS.C.title })).toContain(ENDINGS.C.title);
  });
  it("#9 the herald only talks about ×2 when 撒旦 is jealous", () => {
    const give = romance => applyRoadEventChoice({ hp: 9, maxHp: 9, items: { loveBook: 1 }, romance: { ...newRomance(), ...romance } }, "herald", "deliver").message;
    expect(give({ jealous: true })).toContain("×2 解除");
    expect(give({})).not.toContain("×2");
    expect(give({})).toContain("4 HP");
  });
  it("#11 every status shows in Chinese, internal keys stay hidden", () => {
    const pills = statusPills({ burn: { damage: 3, remaining: 2 }, confused: 1, resolve: true, copy: { definition: { name: "火球術" } }, undyingNow: true, pendingstrike2: true });
    expect(pills.map(x => x.key)).toEqual(["burn", "confused", "resolve", "copy"]);
    for (const x of pills) expect(x.label).not.toMatch(/undefined|[a-zA-Z]/);
  });
  it("#24/#25/#26 taunts: cake mimic, phase two, 撒旦's mood", () => {
    expect(enemyTaunt({ id: "cakemimic", hp: 9, maxHp: 9 })).toContain("蛋糕");
    expect(enemyTaunt({ id: "chickenboss", hp: 34, maxHp: 100, phase2Done: true })).toContain("燃燒吧");
    const satan = { id: "satanboss", hp: 9, maxHp: 9 };
    expect(enemyTaunt(satan, mood("satan", 12))).toContain("軍師");
    expect(enemyTaunt(satan, mood("satan", 0))).toBe(enemyTaunt(satan));
  });
  it("#17 four shop visits make a 購物狂 walk", () => {
    const walk = n => [...Array(n).fill("merchant"), ...Array(36 - n).fill("camp")];
    expect(routeStyles(walk(4))).toEqual(["merchant"]);
    expect(routeStyles(walk(3))).toEqual([]);
  });
  it("#31 the chocolate softens 撒旦 for the whole fight, on top of 收斂殺氣", () => {
    const c = createCombat({ ...createPlayer("mage", []), satanGift: true, romance: { ...newRomance(), ...mood("satan", 3) } }, "satanboss", { chapter: 3 });
    expect(c.enemies[0].attackBonus).toBeCloseTo(-0.15);
    expect(c.enemies[0].statuses.calm).toBe(1);
  });
});
