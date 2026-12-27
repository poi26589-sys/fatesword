import { describe, expect, it } from "vitest";
import { FX_ART } from "../components/game/assets";
import { comicFx, flashFx, lastingFx } from "./battleFx.js";
import { createCombat, createPlayer, makeSkill, persuade, useSkill } from "./combatEngine.js";
import { diceResult } from "./diceEngine.js";

const fight = (patch = {}, id = "goblin") => {
  const player = { ...createPlayer("mage", [makeSkill("fireball", diceResult(3, 4))]), ...patch };
  return createCombat(player, id, { chapter: 1 });
};

describe("戰鬥特效圖", () => {
  it("shows a picture for every status that lasts, none on the fallen", () => {
    const statuses = {
      poison: { stacks: 2 }, burn: { damage: 3, remaining: 2 }, frozen: 1, stunned: 1, invulnerable: 1,
      smoke: { chance: 0.5 },
    };
    const kinds = lastingFx({ hp: 10, shield: 5, statuses });
    expect([...kinds].sort()).toEqual(["burn", "freeze", "invincible", "poison", "shield", "smoke", "stun"]);
    for (const kind of kinds) expect(FX_ART[kind]).toContain(`vfx/vfx-${kind}.webp`);
    expect(lastingFx({ hp: 0, shield: 5, statuses })).toEqual([]);
    expect(lastingFx({ hp: 10, shield: 0, statuses: { frozen: 0, stunned: 0 } })).toEqual([]);
    expect(lastingFx({ hp: 10, statuses: { magicShield: { reduction: 0.5 } } })).toEqual(["shield"]);
  });

  it("flashes a one-turn stun and freeze that are used up within the action", () => {
    for (const [status, kind] of [["stunned", "stun"], ["frozen", "freeze"]]) {
      const before = fight({}, "oni");
      before.enemies[0].statuses[status] = 1;
      before.enemies[0].hp = before.enemies[0].maxHp = 999;
      const after = useSkill(before, "basic", before.enemies[0].id, diceResult(3, 4));
      expect(flashFx(before, after)).toContainEqual({ who: before.enemies[0].id, kind });
    }
  });

  it("flashes the sunglasses when they stop a heart laser", () => {
    const before = fight({ items: { sunglasses: 1 } }, "oni");
    before.enemies[0].heart = true;
    before.enemies[0].hp = before.enemies[0].maxHp = 999;
    const after = useSkill(before, "basic", before.enemies[0].id, diceResult(3, 4));
    expect(flashFx(before, after)).toEqual([{ who: "hero", kind: "sunglasses" }]);
  });

  it("gives each joke its own picture beside the comic word", () => {
    const words = {
      "神明偏愛!!": "divine-burst", "手滑大失敗!!": "egg-splat", "💬 嘴遁成功!! 魔物好感度 +1": "persuade-win", "💬 嘴遁失敗!!": "persuade-fail",
      "🥚 水煮蛋肌復活!!": "mask-glow", "🕶️ 墨鏡護送!!": "sunglasses", "💤 機率女神睡著了!! (×2)!!": "goddess-sleep", "不死小強!!": "invincible",
    };
    for (const [text, kind] of Object.entries(words)) {
      expect(comicFx(text), text).toBe(kind);
      expect(FX_ART[kind]).toContain(`vfx-${kind}.webp`);
    }
    expect(comicFx("技能疊加 Lv.2!!")).toBeNull();
  });

  it("a failed 嘴遁 says so; 雙零 keeps its own word", () => {
    expect(persuade(fight(), diceResult(1, 1)).comicEvents).toEqual(["💬 嘴遁失敗!!"]);
    expect(persuade(fight(), diceResult(0, 0)).comicEvents).toEqual(["印堂發黑!!"]);
    expect(persuade(fight(), diceResult(6, 5)).comicEvents).toEqual(["💬 嘴遁成功!! 魔物好感度 +1"]);
  });
});
