import { describe, expect, it } from "vitest";
import { MONSTER_SHEET, monsterSprite, monsterTile } from "./assets";
import { ENEMY_TAUNTS, enemyTaunt } from "../../data/enemyTaunts.js";

describe("monster sheet mapping", () => {
  it("uses the 3x3 monster sheet", () => {
    expect(MONSTER_SHEET).toMatch(/monsters-sheet\.webp$/);
  });

  it("maps sheet order by enemy id", () => {
    expect(monsterTile({ id: "goblin" })).toBe(0);
    expect(monsterTile({ id: "slime" })).toBe(1);
    expect(monsterTile({ id: "skeleton" })).toBe(2);
    expect(monsterTile({ id: "bat" })).toBe(3);
    expect(monsterTile({ id: "wraith" })).toBe(5);
    expect(monsterTile({ id: "elite" })).toBe(7);
    expect(monsterTile({ id: "kingguard" })).toBe(8);
  });

  it("falls back by type and covers every map enemy", () => {
    expect(monsterTile({ id: "???", type: "undead" })).toBe(2);
    for (const id of Object.keys(ENEMY_TAUNTS)) {
      const tile = monsterTile({ id });
      expect(tile).toBeGreaterThanOrEqual(0);
      expect(tile).toBeLessThanOrEqual(8);
    }
  });

  it("zooms each 3×3 tile 1.18× so the painted card frame is cropped away", () => {
    expect(monsterSprite(0)).toEqual({ size: "354% 354%", position: "3.54% 3.54%" });
    expect(monsterSprite(4)).toEqual({ size: "354% 354%", position: "50.00% 50.00%" });
    expect(monsterSprite(8)).toEqual({ size: "354% 354%", position: "96.46% 96.46%" });
  });
});

describe("enemy taunts", () => {
  it("final guard switches lines with HP", () => {
    expect(enemyTaunt({ id: "kingguard", hp: 150, maxHp: 150 })).toBe(
      "裡面的撒旦跟別西卜正在簽重要文件，閒雜人等禁止打擾！",
    );
    expect(enemyTaunt({ id: "kingguard", hp: 30, maxHp: 150 })).toBe("可惡，加班費根本沒給這麼多啊！");
  });

  it("has a fallback for unknown enemies", () => {
    expect(enemyTaunt({ id: "nobody", hp: 1, maxHp: 1 })).toBeTruthy();
  });
});
