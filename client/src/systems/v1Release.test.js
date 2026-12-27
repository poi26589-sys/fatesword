import { describe, expect, it } from "vitest";
import {
  DEFAULT_HERO_NAME,
  RANDOM_HERO_NAMES,
  cleanHeroName,
  heroNameError,
  nameLength,
  randomHeroName,
  withHero,
} from "../data/cast.js";
import { GIFTS, LOVE_BOOK } from "../data/merchantItems.js";
import { CHAPTER_EVENT_POOLS, ROAD_EVENTS } from "../data/roadEvents.js";
import { diceResult } from "./diceEngine.js";
import { createCombat, createPlayer, makeSkill, useSkill } from "./combatEngine.js";
import {
  AFFINITY_MAX,
  AFFINITY_MIN,
  ROMANCE_RULES,
  affinityStage,
  applyAffinity,
  chapterStartPerks,
  debtCollectorDue,
  deliverBook,
  enemyDamageMultiplier,
  merchantSurcharge,
  newRomance,
} from "./affinity.js";
import { buyItem, chainGoods, giftShelf, openShop, priceFor } from "./blackMarket.js";
import {
  CHAPTERS,
  REQUIRED_ON_EVERY_PATH,
  chapterNodes,
  everyPathHas,
  moveTo,
  nextChoices,
  nodeById,
  startRoute,
  validLayout,
} from "./routeMap.js";
import {
  applyRoadEventChoice,
  buildEventDeck,
  drawChapterEvent,
  roadChoiceAvailability,
} from "./roadEventEngine.js";
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_GROUPS,
  countsAsTrigger,
  isPair,
  unlockAchievements,
} from "./achievements.js";
import {
  determineEnding,
  isUnluckyRepeat,
  qualifiesForHiddenEnding,
  recordClear,
  recordRunRoute,
  takeUnluckyBonus,
  codexCgUnlocked,
  UNLUCKY_BONUS,
} from "./endings.js";

function memoryStore() {
  const map = new Map();
  return {
    map,
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k),
  };
}
const seq = values => {
  let i = 0;
  return () => values[i++ % values.length];
};
function hero(overrides = {}) {
  return {
    ...createPlayer("swordsman", [makeSkill("slash", diceResult(3, 4)), makeSkill("guard", diceResult(3, 3))]),
    romance: newRomance(),
    ...overrides,
  };
}

describe("模組一：冒險者名字 3～6 字", () => {
  it("validates the length and falls back to a default", () => {
    expect(heroNameError("阿財")).toBe("請輸入 3～6 個字（可使用🎲隨機產生）");
    expect(heroNameError("")).toBe("請輸入 3～6 個字（可使用🎲隨機產生）");
    expect(heroNameError("加班小可憐")).toBe("");
    expect(heroNameError("一二三四五六七")).toContain("3～6");
    // v1.1: graphemes (family emoji = 1 字) and collapsed whitespace.
    expect(nameLength("👨‍👩‍👧勇者")).toBe(3);
    expect(nameLength("  阿　　財  ")).toBe(3);
    expect(heroNameError("🇹🇼🇯🇵")).not.toBe("");
    expect(cleanHeroName("  不想當勇者  ")).toBe("不想當勇者");
    expect(cleanHeroName("x")).toBe(DEFAULT_HERO_NAME);
  });

  it("ships the requested 社畜 names, all 3～6 characters", () => {
    for (const n of ["加班小可憐", "不想當勇者", "骰子絕緣體", "領最低時薪", "吃瓜第一名"])
      expect(RANDOM_HERO_NAMES).toContain(n);
    for (const n of RANDOM_HERO_NAMES) expect(heroNameError(n)).toBe("");
    expect(randomHeroName(() => 0, RANDOM_HERO_NAMES[0])).not.toBe(RANDOM_HERO_NAMES[0]);
  });

  it("fills {hero} in story text (契約書見證人)", () => {
    expect(withHero("見證人：{hero}", "吃瓜第一名")).toBe("見證人：吃瓜第一名");
  });
});

describe("模組二：三陣營好感度", () => {
  it("clamps to -12..+12 and reports changes", () => {
    const up = applyAffinity(hero(), { lilith: 19, satan: -19 });
    expect([AFFINITY_MIN, AFFINITY_MAX]).toEqual([-12, 12]);
    expect(up.player.romance.affinity).toEqual({ lilith: 12, beelzebub: 0, satan: -12, goddess: 0 });
    expect(up.changes.map(c => c.id).sort()).toEqual(["lilith", "satan"]);
    expect(applyAffinity(up.player, { lilith: 1 }).changes).toEqual([]);
  });

  it("莉莉絲 MAX pops the tsundere window once and pays every chapter", () => {
    const first = applyAffinity(hero(), { lilith: 12 });
    expect(first.triggers).toEqual(["lilithMax"]);
    expect(first.achievements).toContain("royalLittle");
    expect(applyAffinity(first.player, { lilith: 1 }).triggers).toEqual([]);
    expect(chapterStartPerks(first.player.romance)).toMatchObject({ gold: 8, heal: 10 });
    expect(chapterStartPerks({ affinity: { lilith: 1 } }).gold).toBe(ROMANCE_RULES.lilithAllowance);
    expect(chapterStartPerks({ affinity: { lilith: 0 } }).gold).toBe(0);
  });

  it("莉莉絲 ≤ -3: debt collector once per chapter and +5 gold prices", () => {
    const { player } = applyAffinity(hero(), { lilith: -3 });
    expect(debtCollectorDue(player.romance, 1)).toBe(true);
    expect(debtCollectorDue({ ...player.romance, debtChapter: 1 }, 1)).toBe(false);
    expect(merchantSurcharge(player.romance)).toBe(5);
    expect(priceFor("daifuku", {}, 5)).toBe(25);
  });

  it("吃醋 → 108 → 愛心閃光 chain: ×2 damage, then lifted with heart attacks", () => {
    const jealous = applyAffinity(hero(), { beelzebub: 12 });
    expect(jealous.triggers).toEqual(["jealousy"]);
    expect(jealous.player.romance.jealous).toBe(true);
    expect(enemyDamageMultiplier(jealous.player.romance)).toBe(2);

    // The book is 100% in stock while jealous, the sunglasses once the flashes begin.
    expect(giftShelf()).toHaveLength(3);
    expect(GIFTS.map(g => g.id)).toEqual(expect.arrayContaining(giftShelf()));
    expect(chainGoods(newRomance())).toEqual([]);
    expect(chainGoods(jealous.player.romance)).toEqual(["loveBook"]);

    expect(deliverBook(jealous.player)).toBeNull(); // no book yet
    const withBook = { ...jealous.player, items: { loveBook: 1 } };
    const delivered = deliverBook(withBook);
    expect(delivered.player.romance).toMatchObject({ heartMode: true, bookDelivered: true });
    expect(delivered.player.romance.affinity.satan).toBe(AFFINITY_MAX);
    expect(delivered.player.items.loveBook).toBeUndefined();
    expect(chainGoods(delivered.player.romance)).toEqual(["sunglasses"]);
    expect(chainGoods(delivered.player.romance, { sunglasses: 1 })).toEqual([]);
    expect(enemyDamageMultiplier(delivered.player.romance)).toBe(1);
  });

  it("the jealous monsters really hit twice as hard; the heart laser blinds without sunglasses", () => {
    const base = hero({ hp: 100, maxHp: 100 });
    const lose = p => {
      const c = createCombat(p, "goblin");
      c.enemies[0].hp = 9999; // keep it alive for its turn
      return 100 - useSkill(c, "basic", c.enemies[0].id).player.hp;
    };
    const lostCalm = lose(base);
    const lostRage = lose({ ...base, romance: { ...newRomance(), jealous: true } });
    expect(lostCalm).toBeGreaterThan(0);
    expect(lostRage).toBe(lostCalm * 2);

    const heart = { ...newRomance(), jealous: true, heartMode: true };
    const blind = createCombat({ ...base, romance: heart }, "goblin");
    expect(blind.enemies[0].heart).toBe(true);
    const hit = useSkill(blind, "basic", blind.enemies[0].id);
    expect(hit.log.join("")).toContain("閃瞎");
    const shades = useSkill(createCombat({ ...base, romance: heart, items: { sunglasses: 1 } }, "goblin"), "basic", "goblin");
    expect(shades.log.join("")).toContain("墨鏡完全擋下");
    expect(shades.player.hp).toBeGreaterThan(hit.player.hp);
  });

  it("別西卜 ≥ +1 throws a strawberry candy below 30% HP, once per chapter", () => {
    const romance = { ...newRomance(), affinity: { lilith: 0, beelzebub: 1, satan: 0 } };
    const c = createCombat(hero({ hp: 20, romance }), "goblin", { chapter: 2 });
    const after = useSkill(c, "guard");
    expect(after.log.join("")).toContain("皇家草莓糖");
    expect(after.player.romance.candyChapter).toBe(2);
    const again = useSkill(createCombat({ ...after.player, hp: 20 }, "goblin", { chapter: 2 }), "guard");
    expect(again.log.join("")).not.toContain("皇家草莓糖");
  });

  it("final fight: 撒旦 ≥ +1 holds back turn 1; 別西卜 ≤ -3 throws a slipper", () => {
    const romance = { ...newRomance(), affinity: { lilith: 0, beelzebub: -3, satan: 1 } };
    const c = createCombat(hero({ romance }), "satanboss", { chapter: 3 });
    expect(c.log.join("")).toContain("收斂殺氣");
    expect(c.log.join("")).toContain("拖鞋");
    expect(c.player.skills[0].dice).toEqual([3, 3]);
    const hp = c.player.hp;
    expect(useSkill(c, "guard").player.hp).toBe(hp);
  });

  it("gifts: six royal items with the requested prices and affinities; one per run", () => {
    const byId = Object.fromEntries([...GIFTS, LOVE_BOOK].map(g => [g.id, g]));
    expect(byId.stampSet).toMatchObject({ price: 25, affinity: { lilith: 2, beelzebub: -1 } });
    expect(byId.blackCoffee).toMatchObject({ price: 20, affinity: { lilith: 1 }, heal: 15 });
    expect(byId.catPillow).toMatchObject({ price: 30, affinity: { beelzebub: 2, satan: -1 } });
    expect(byId.macaron).toMatchObject({ price: 25, affinity: { beelzebub: 1, satan: 1 }, heal: 25 });
    expect(byId.cuteAlbum).toMatchObject({ price: 25, affinity: { satan: 2 } });
    expect(byId.loveBook.price).toBe(40);
    const shop = { ...openShop(Math.random, {}, { romance: newRomance() }), gifts: ["catPillow"] };
    const sale = buyItem(shop, "catPillow", 100);
    expect(sale.gold).toBe(70);
    expect(buyItem(sale.shop, "catPillow", 100)).toBeNull();
    expect(buyItem({ ...shop, specials: [] }, "loveBook", 100)).toBeNull(); // not on the shelf
  });

  it("stage titles name every faction", () => {
    expect(affinityStage("beelzebub", 12)).toMatchObject({ max: true });
    expect(affinityStage("lilith", -3).title).toBe("皇家黑名單");
  });
});

describe("模組三：動態隨機路線", () => {
  it("a seed rebuilds the same chapter, other seeds reshuffle it", () => {
    const a = chapterNodes(1, 12345).map(n => `${n.id}:${n.type}`);
    expect(chapterNodes(1, 12345).map(n => `${n.id}:${n.type}`)).toEqual(a);
    const layouts = new Set([1, 2, 3, 4, 5, 6, 7, 8].map(s => chapterNodes(1, s).map(n => n.type).join()));
    expect(layouts.size).toBeGreaterThan(3);
  });

  it("keeps the entrance battle, the 第 8 步精英 gate and the boss", () => {
    for (const seed of [11, 222, 3333]) {
      for (const ch of [1, 2, 3]) {
        const nodes = chapterNodes(ch, seed);
        expect(nodes.filter(n => n.layer === 1).map(n => n.type)).toEqual(["battle"]);
        expect(nodes.filter(n => n.layer === 8).every(n => n.type === "elite")).toBe(true);
        expect(nodes.filter(n => n.layer === 12).map(n => n.type)).toEqual(["boss"]);
      }
    }
  });

  it("every path of every seeded map has a 祭壇 and can still turn to the 營火 before the Boss; 奇遇/黑市 stay reachable (防呆)", () => {
    expect(REQUIRED_ON_EVERY_PATH).toEqual(["shrine"]);
    for (let seed = 1; seed <= 60; seed++)
      for (const ch of [1, 2, 3]) {
        const nodes = chapterNodes(ch, seed);
        expect(validLayout(nodes)).toBe(true);
        for (const kind of REQUIRED_ON_EVERY_PATH) expect(everyPathHas(nodes, kind)).toBe(true);
        const camp = nodes.find(n => n.layer === 11 && n.type === "camp");
        for (const n of nodes.filter(m => m.layer === 10)) expect(n.links).toContain(camp.id);
      }
  });

  it("walking a seeded route resolves the seeded nodes", () => {
    let route = startRoute(1, 777);
    const first = nextChoices(route)[0];
    route = moveTo(route, first.id);
    expect(route.seed).toBe(777);
    expect(nodeById(route, route.at)).toEqual(first);
    expect(CHAPTERS.map(c => c.monsterSheet)).toEqual([
      "monsters-sheet.webp",
      "monsters-ch2-sheet.webp",
      "monsters-ch3-sheet.webp",
    ]);
  });

  it("也太倒楣了吧 QAQ: identical routes or the same trap twice bank +25 gold", () => {
    const store = memoryStore();
    const run = { path: ["battle", "event", "shrine", "camp", "battle"], traps: [] };
    expect(recordRunRoute(run, store)).toBe(false);
    expect(recordRunRoute(run, store)).toBe(true);
    expect(takeUnluckyBonus(store)).toBe(UNLUCKY_BONUS);
    expect(takeUnluckyBonus(store)).toBe(0);
    expect(isUnluckyRepeat({ path: ["battle"], traps: ["1-4:cardsharp"] }, { path: ["camp"], traps: ["1-4:cardsharp"] })).toBe(true);
    expect(isUnluckyRepeat({ path: ["battle", "camp"] }, { path: ["battle", "camp"] })).toBe(false); // too short
  });
});

describe("模組三：39 則奇遇支線抽卡池", () => {
  it("each chapter deals 5～6 distinct events from its own pool", () => {
    for (let i = 0; i < 30; i++) {
      const deck = buildEventDeck(Math.random);
      const rare = Object.values(deck).flat().filter(id => id === "bobaGoddess");
      expect(rare.length).toBeLessThanOrEqual(1);
      for (const ch of [1, 2, 3]) {
        expect(deck[ch].length).toBeGreaterThanOrEqual(5);
        expect(deck[ch].length).toBeLessThanOrEqual(7);
        expect(new Set(deck[ch]).size).toBe(deck[ch].length);
        for (const id of deck[ch].filter(id => id !== "bobaGoddess")) expect(CHAPTER_EVENT_POOLS[ch]).toContain(id);
      }
    }
    expect(ROAD_EVENTS).toHaveLength(39);
  });

  it("deals the wedding first, then the deck in order without repeats", () => {
    let player = { ...hero(), eventDeck: { 1: ["witchPot", "cardsharp", "vending"] }, eventsSeen: [] };
    const got = [];
    for (let i = 0; i < 4; i++) {
      const draw = drawChapterEvent(player, 1, () => 0.5);
      got.push(draw.eventId);
      player = draw.player;
    }
    expect(got).toEqual(["wedding1", "witchPot", "cardsharp", "vending"]);
    const extra = drawChapterEvent(player, 1, () => 0);
    expect(got).not.toContain(extra.eventId);
  });

  it("撒旦傳令官: only once the book is in the bag, right after the wedding", () => {
    const base = { ...hero(), eventDeck: { 2: ["ledger"], 3: ["seating"] }, eventsSeen: ["wedding2", "wedding3"] };
    expect(drawChapterEvent(base, 2, () => 0).eventId).toBe("ledger");
    const withBook = { ...base, items: { loveBook: 1 } };
    expect(drawChapterEvent(withBook, 2, () => 0.99).eventId).toBe("herald");
    expect(drawChapterEvent(withBook, 3, () => 0.99).eventId).toBe("herald");
    expect(drawChapterEvent({ ...withBook, eventsSeen: [] }, 3, () => 0.99).eventId).toBe("wedding3");
  });

  it("the herald takes the book and fires the heart pop-up", () => {
    const jealous = { ...hero(), romance: { ...newRomance(), jealous: true } };
    expect(roadChoiceAvailability(jealous, "herald", "deliver").ok).toBe(false);
    const out = applyRoadEventChoice({ ...jealous, items: { loveBook: 1 } }, "herald", "deliver");
    expect(out.triggers).toContain("heart");
    expect(out.achievements).toContain("bookSeller");
    expect(out.player.romance.heartMode).toBe(true);
  });

  it("classic events shift affinity too", () => {
    const out = applyRoadEventChoice(hero(), "pigeonExpress", "b");
    expect(out.affinity).toEqual([{ id: "lilith", from: 0, to: 2, delta: 2 }]);
  });
});

describe("模組四：44 枚皇家成就", () => {
  it("has 44 royal medals (ACH-01～44), hidden riddles included", () => {
    const codes = ACHIEVEMENTS.filter(a => a.code).map(a => a.code).sort();
    expect(codes).toEqual(Array.from({ length: 44 }, (_, i) => `ACH-${String(i + 1).padStart(2, "0")}`));
    expect(new Set(ACHIEVEMENTS.map(a => a.id)).size).toBe(ACHIEVEMENTS.length);
    const groups = new Set(ACHIEVEMENT_GROUPS.map(g => g.id));
    for (const a of ACHIEVEMENTS) expect(groups.has(a.group)).toBe(true);
    for (const a of ACHIEVEMENTS.filter(a => a.hidden)) expect(a.riddle).toBeTruthy();
    const titles = ACHIEVEMENTS.map(a => a.title);
    for (const t of ["樣本空間的寵兒", "零機率的奇蹟", "條件機率大師", "對子之神附體", "魔王的醋罈子打翻了", "專業戀愛教科書推銷員", "墨鏡一戴，誰都不愛", "全王國公認的電燈泡", "貓咪頸枕的真正主人", "純白救世大聖女", "黑化才是牧師的本體", "牧師の雙面人生", "全職業制霸・社畜榮譽員工", "珍奶賄賂神明", "也太倒楣了吧 QAQ", "1% 意難平・認真上班的國王"])
      expect(titles).toContain(t);
  });

  it("derives 命運之書全收藏 once every ending is seen", () => {
    const store = memoryStore();
    unlockAchievements(["trueEnding", "weddingB1", "weddingB2", "weddingB3", "endingC", "endingD"], store);
    expect(unlockAchievements(["endingE"], store)).toEqual(["endingE", "allEndings"]);
  });

  it("story medals never count against 全程零成就; pairs are detected", () => {
    expect(countsAsTrigger("chapterOne")).toBe(false);
    expect(countsAsTrigger("trueEnding")).toBe(false);
    expect(countsAsTrigger("naturalGod")).toBe(true);
    expect(isPair(diceResult(4, 4))).toBe(true);
    expect(isPair(diceResult(4, 5))).toBe(false);
  });
});

describe("模組四：四大分支結局", () => {
  const mood = affinity => ({ ...newRomance(), affinity: { ...newRomance().affinity, ...affinity } });
  const chaos = { weddings: { 1: "A", 2: "A", 3: "A" }, romance: mood({ lilith: 6, beelzebub: 6, satan: 6 }) };
  const styled = { bought: { loveBook: true, sunglasses: true }, weddingStyle: "B2" };
  const cold = { hidden_d_score: 5 };

  it("A by default", () => {
    expect(determineEnding(hero())).toBe("A");
    expect(determineEnding(hero({ romance: mood({ lilith: 12 }) }))).toBe("A"); // no 強硬討伐
  });
  it("C needs 莉莉絲 ≥ 9 and the hard line", () => {
    expect(determineEnding(hero({ romance: mood({ lilith: 9 }), hardline: true }))).toBe("C");
    expect(determineEnding(hero({ romance: mood({ lilith: 8 }), hardline: true }))).toBe("A");
  });
  it("E needs all three weddings wrecked and everyone at 6+", () => {
    expect(determineEnding(hero(chaos))).toBe("E");
    expect(determineEnding(hero({ ...chaos, weddings: { 1: "A", 2: "A", 3: "B" } }))).not.toBe("E");
    expect(determineEnding(hero({ ...chaos, romance: mood({ lilith: 6, beelzebub: 6, satan: 5 }) }))).toBe("A");
  });
  it("B1/B2/B3: book and sunglasses, or two proper weddings plus either; the style decides", () => {
    for (const id of ["B1", "B2", "B3"]) expect(determineEnding(hero({ ...styled, weddingStyle: id }))).toBe(id);
    expect(determineEnding(hero({ bought: { loveBook: true } }))).toBe("A");
    const proper = { weddings: { 1: "B", 2: "B" }, weddingStyle: "B1" };
    expect(determineEnding(hero({ ...proper, bought: { sunglasses: true } }))).toBe("B1");
    expect(determineEnding(hero(proper))).toBe("A");
  });
  it("priority is C > E > B > D > A when several conditions hold", () => {
    const all = { ...chaos, ...styled, ...cold, hardline: true, romance: mood({ lilith: 9, beelzebub: 6, satan: 6 }) };
    expect(determineEnding(hero(all))).toBe("C");
    expect(determineEnding(hero({ ...all, hardline: false }))).toBe("E");
    expect(determineEnding(hero({ ...all, hardline: false, weddings: {} }))).toBe("B2");
    expect(determineEnding(hero(cold))).toBe("D");
    expect(determineEnding(hero({ hidden_d_score: 4 }))).toBe("A");
  });

  it("D: four different classes cleared in the last four runs with zero medals", () => {
    const history = [
      { classId: "mage", medals: 0 },
      { classId: "priest", medals: 0 },
      { classId: "assassin", medals: 0 },
    ];
    expect(determineEnding(hero(), { history, medals: 0 })).toBe("D");
    expect(determineEnding(hero(), { history, medals: 1 })).toBe("A");
    expect(qualifiesForHiddenEnding([...history, { classId: "mage", medals: 0 }])).toBe(false);
    expect(qualifiesForHiddenEnding(history)).toBe(false);
  });

  it("records clears and awards 全職業制霸 once all four classes cleared", () => {
    const store = memoryStore();
    for (const classId of ["swordsman", "mage", "priest"])
      expect(recordClear({ classId }, { ending: "A" }, store).medals).toEqual(["trueEnding"]);
    expect(recordClear({ classId: "assassin" }, { ending: "B1" }, store).medals).toEqual(["weddingB1", "endingB", "allClasses"]);
  });

  it("皇家設定集 CG unlocks after any ending, 3 medals, or dev mode", () => {
    expect(codexCgUnlocked({})).toBe(false);
    expect(codexCgUnlocked({ medals: 3 })).toBe(true);
    expect(codexCgUnlocked({ dev: true })).toBe(true);
    expect(codexCgUnlocked({ history: [{ classId: "mage" }] })).toBe(true);
  });
});

describe("章節魔物", () => {
  it("chapter 2 and 3 have their own foes and bosses", () => {
    expect(createCombat(hero(), "foxboss", { chapter: 2 }).enemies[0].name).toBe("溫泉鄉大女將・九尾狐娘");
    expect(createCombat(hero(), "satanboss", { chapter: 3 }).enemies[0].name).toBe("戀愛腦完全體・猛男大魔王撒旦");
    expect(createCombat(hero(), "chickenboss", { chapter: 1 }).enemies[0].name).toBe("空手道公雞宗師");
    const rng = seq([0.1, 0.9]);
    expect(typeof rng()).toBe("number");
  });
});
