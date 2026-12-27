import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { EndingCard, EndingReplay } from "./EndingComic";
import { MedalWall } from "./MedalWall";
import { RoyalCodex } from "./RoyalUI";
import { STORY_ART, endingCg } from "./assets";
import { endingShow } from "../../data/story.js";
import { ENDINGS, medalReplay, unlockedEndings, type EndingId } from "../../systems/endings.js";
import { createPlayer } from "../../systems/combatEngine.js";

const noop = () => {};
const IDS = Object.keys(ENDINGS) as EndingId[];
const PUBLIC = path.resolve(__dirname, "../../../public");
const wall = (unlocked: string[]) =>
  renderToStaticMarkup(createElement(MedalWall, { unlocked, endings: unlockedEndings(unlocked), onReplay: noop }));

describe("🎬 重溫結局", () => {
  it("勳章或通關紀錄任一有就算解鎖；沒看過的不會出現", () => {
    expect(unlockedEndings([], [])).toEqual([]);
    expect(unlockedEndings(["endingC", "trueEnding"], [])).toEqual(["A", "C"]);
    expect(unlockedEndings([], [{ classId: "mage", medals: 0, ending: "B2" }])).toEqual(["B2"]);
    expect(unlockedEndings(["endingB"], [])).toEqual(["B1"]);
    expect(unlockedEndings(["endingB", "weddingB3"], [])).toEqual(["B3"]);
  });

  it("每枚結局勳章解鎖後都能點，未解鎖與一般勳章不行", () => {
    for (const id of IDS) {
      expect(medalReplay(ENDINGS[id].medal, [ENDINGS[id].medal], [id])).toBe(id);
      expect(medalReplay(ENDINGS[id].medal, [], [])).toBeNull();
    }
    expect(medalReplay("chapterOne", ["chapterOne"], [])).toBeNull();
    expect(medalReplay("endingB", ["endingB"], ["A", "B2"])).toBe("B2");
    expect(medalReplay("endingB", ["endingB"], ["B1", "B2"])).toBe("gallery");
    const html = wall(["trueEnding", "chapterOne"]);
    expect(html.match(/<button/g)).toHaveLength(1);
    expect(html).toMatch(/<button[^>]*data-medal="trueEnding"/);
    expect(wall([])).not.toContain("<button");
  });

  it("七個結局都播得出來：沒有進行中的冒險也行，不顯示結算戰績", () => {
    for (const id of IDS) {
      const html = renderToStaticMarkup(createElement(EndingReplay, { ending: id, heroName: "小測試", onClose: noop }));
      expect(html).toContain('data-testid="replay-close"');
      expect(html).not.toContain("ending-run-stats");
      expect(html).not.toContain("再玩一局");
      if (id === "A") {
        expect(html).toContain("【魔力打散・變回普通人！】");
        expect(html).toContain("1 / 5");
        expect(html).toContain("跳到總合照");
        expect(html).toContain("true-ending-01-human-satan.webp");
      }
      else {
        const acts = endingShow(id);
        expect(html).toContain(`【${acts[0].title}】`);
        expect(html).toContain(STORY_ART[acts[0].art!].src);
        // Several acts: 「下一幕」 leads on; a single CG offers 「再看一次」 at once.
        expect(html).toContain(acts.length > 1 ? `1 / ${acts.length}` : "🔁 再看一次");
        expect(html.includes("跳到最後一幕")).toBe(acts.length > 1);
      }
    }
  });

  it("重溫播放器不碰存檔、獎勵與通關紀錄", () => {
    const source = readFileSync(path.join(__dirname, "EndingComic.tsx"), "utf8");
    expect(source).not.toMatch(/localStorage|writeSave|clearSave|recordClear|unlockAchievements|bankRunBonus/);
  });

  it("結算畫面有「再看一次結局」", () => {
    const html = renderToStaticMarkup(
      createElement(EndingCard, { player: createPlayer("mage"), gold: 1, fusions: [], onReplay: noop, onClose: noop, onRewatch: noop, ending: "C" })
    );
    expect(html).toContain("🔁 再看一次結局");
    expect(html).toContain("再玩一局");
  });

  it("畫廊只列出解鎖的結局，不洩漏其他結局的名稱", () => {
    const html = renderToStaticMarkup(
      createElement(RoyalCodex, { onClose: noop, cgUnlocked: true, endingsSeen: ["A"], initialTab: "endings", onReplay: noop })
    );
    expect(html).toContain(`重溫結局：${ENDINGS.A.title}`);
    for (const id of IDS.filter(i => i !== "A")) expect(html).not.toContain(ENDINGS[id].title);
  });

  it("結局用到的圖都在，路徑都帶網站的 base", () => {
    const srcs = [...IDS.map(id => endingCg(ENDINGS[id].image!)), ...Object.values(STORY_ART).map(a => a.src)];
    for (const src of srcs) {
      expect(src.startsWith(`${import.meta.env.BASE_URL}images/`)).toBe(true);
      expect(existsSync(path.join(PUBLIC, src.slice(import.meta.env.BASE_URL.length))), src).toBe(true);
    }
    // No image path in the source may skip the base (it would 404 under /fatesword/).
    for (const file of ["components/game/EndingComic.tsx", "components/game/RoyalUI.tsx", "components/game/ComicArt.tsx", "components/game/PrologueComic.tsx"])
      expect(readFileSync(path.resolve(__dirname, "../..", file), "utf8")).not.toMatch(/["'(]\/images\//);
  });
});
