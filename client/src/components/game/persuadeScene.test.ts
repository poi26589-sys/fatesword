import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import PersuadeScene from "./PersuadeScene";
import { battleHero, monsterArt } from "./assets";

const note = "魔物(中式)好感度 +1（目前 +1）";
const scene = (result: "win" | "fail" | null, win = true) =>
  renderToStaticMarkup(
    createElement(PersuadeScene, {
      hero: { name: "小測試", src: battleHero({ classId: "mage" }).src },
      foe: { name: "迷路哥布林", src: monsterArt({ id: "goblin" }) },
      result,
      note: win ? note : "",
    })
  );
const pictures = (html: string) => [...html.matchAll(/src="[^"]*\/([^"/]+)"/g)].map(m => m[1]);

describe("💬 嘴遁小劇場", () => {
  it("擲骰期間：玩家在左、魔物在右，兩個對話泡泡，而且不提前洩漏結果", () => {
    const html = scene(null);
    expect(pictures(html)).toEqual(["mage-battle.webp", "goblin.webp", "vfx-persuade-chat.webp", "vfx-persuade-chat.webp"]);
    expect(html).toContain("雞同鴨講中");
    expect(html).not.toMatch(/好感度|persuade-win|persuade-fail/);
  });
  it("成功換成愛心泡泡並顯示好感度；失敗換成冷場泡泡", () => {
    expect(pictures(scene("win"))).toEqual(["mage-battle.webp", "goblin.webp", "vfx-persuade-win.webp"]);
    expect(scene("win")).toContain(note);
    expect(pictures(scene("fail", false))).toEqual(["mage-battle.webp", "goblin.webp", "vfx-persuade-fail.webp"]);
    expect(scene("fail", false)).not.toContain("好感度");
  });
  it("小劇場排在骰子上面", () => {
    const home = readFileSync(path.resolve(__dirname, "../../pages/Home.tsx"), "utf8");
    const at = home.indexOf("<PersuadeScene");
    expect(at).toBeGreaterThan(0);
    expect(home.indexOf('data-testid="persuade-dice"')).toBeGreaterThan(at);
  });
});
