import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { monsterArt } from "./assets";
import { ENEMY_TAUNTS, enemyTaunt } from "../../data/enemyTaunts.js";

const file = (enemy: { id?: string; type?: string }) => monsterArt(enemy).split("/").pop();
const DIR = path.resolve(__dirname, "../../../public/images/monsters");

describe("魔物圖：一隻一張、面向左", () => {
  it("maps enemies by id, pairs share a picture, unknown ones go by type", () => {
    expect(file({ id: "goblin" })).toBe("goblin.webp");
    expect(file({ id: "bat" })).toBe("wolf.webp");
    expect(file({ id: "wolf-b" })).toBe("wolf.webp");
    expect(file({ id: "imp-a" })).toBe("gargoyle.webp");
    expect(file({ id: "elite" })).toBe("knight.webp");
    expect(file({ id: "satanboss" })).toBe("satanboss.webp");
    expect(file({ id: "???", type: "undead" })).toBe("skeleton.webp");
    expect(file({ id: "???" })).toBe("goblin.webp");
  });

  it("27 張切圖加公雞宗師都在，每個敵人都有檔案，路徑帶網站的 base", () => {
    expect(readdirSync(DIR)).toHaveLength(28);
    for (const id of Object.keys(ENEMY_TAUNTS)) {
      expect(monsterArt({ id }).startsWith(`${import.meta.env.BASE_URL}images/monsters/`)).toBe(true);
      expect(readdirSync(DIR)).toContain(file({ id }));
    }
  });

  it("圖檔本身已面向左，樣式不再翻面", () => {
    const css = readFileSync(path.resolve(__dirname, "../../singleScreen.css"), "utf8");
    expect(css).not.toMatch(/\.enemy-art[^}]*(scale: -1|scaleX\(-1\))/);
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
