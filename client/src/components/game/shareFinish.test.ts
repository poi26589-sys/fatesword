import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createCombat, createPlayer, makeSkill, useSkill } from "../../systems/combatEngine.js";
import { runSummary, shareText } from "../../data/shareStats.js";
import { DEFEAT_ROASTS, defeatRoast } from "../../data/defeatRoasts.js";

const home = readFileSync(resolve(__dirname, "../../pages/Home.tsx"), "utf8");
const ending = readFileSync(resolve(__dirname, "EndingComic.tsx"), "utf8");

describe("通關戰績統計", () => {
  it("每次出手累計回合，施放融合技另計次數", () => {
    const player = createPlayer("swordsman", [makeSkill("slash", 6), makeSkill("fireball", 6)]);
    let state = createCombat(player, 1);
    state = useSkill(state, "slash", state.enemies[0].id, null);
    state = useSkill(state, "flameblade", state.enemies[0].id, null);
    expect(state.player.combatStats).toEqual({ turns: 2, fusions: 1 });
    expect(state.player.runStats).toBeUndefined();
  });

  it("分享文字含職業、總回合、最終等級、融合技次數與網址", () => {
    const player = {
      skills: [{ level: 2 }, { level: 4 }],
      combatStats: { turns: 37, fusions: 5 },
    };
    expect(runSummary(player)).toEqual({ turns: 37, fusions: 5, level: 4 });
    const text = shareText({ className: "劍士", evil: true, player, url: "https://x/fatesword/" });
    expect(text).toContain("通關職業：劍士（暗黑覺醒）");
    expect(text).toContain("總回合數：37 回合");
    expect(text).toContain("最終等級：Lv.4");
    expect(text).toContain("融合技施放：5 次");
    expect(text).toContain("https://x/fatesword/");
  });

  it("結算卡有複製按鈕與「已複製」提示", () => {
    expect(ending).toContain("📋 複製通關戰績");
    expect(ending).toContain("已複製！快貼給朋友炫耀");
  });
});

describe("戰敗畫面與重看序章", () => {
  it("吐槽台詞固定挑選、來自公主或女神", () => {
    expect(defeatRoast(3, 2)).toBe(defeatRoast(3, 2));
    for (const r of DEFEAT_ROASTS) expect(["莉莉絲", "機率女神"]).toContain(r.speaker);
  });

  it("戰敗提供同職業再戰與返回選角；序章按鈕在導覽列", () => {
    const defeat = readFileSync(resolve(__dirname, "DefeatDialog.tsx"), "utf8");
    for (const text of ["⚔️ 重新開始", "📂 讀取存檔", "返回選擇冒險者"]) expect(defeat).toContain(text);
    expect(home).toContain("🎬 重看序章");
    expect(home).not.toContain("hero-replay");
  });
});
