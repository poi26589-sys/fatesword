import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Home, { DEBUG_TAPS, debugFromUrl, modeAfterPrologue } from "./Home";
import PrologueComic from "../components/game/PrologueComic";

const prologue = () =>
  renderToStaticMarkup(
    createElement(PrologueComic, { onFinish: () => {}, muted: true, onToggleMute: () => {} })
  );

// Node render intentionally has no browser storage or DOM. Effects do not run.
describe("v0.5 一屏首頁整合", () => {
  it("v1.2 打開網站先看到封面首頁：主視覺、主標題與兩個入口", () => {
    const page = renderToStaticMarkup(createElement(Home));
    expect(page).toContain('data-testid="title-screen"');
    expect(page).toContain("title-cover.webp");
    expect(page).toContain("美男子國王別西卜");
    expect(page).toContain("⚔️ 開始新冒險");
    expect(page).toContain("📂 讀取存檔（已解鎖 3/9 格）");
    expect(page).toContain("🎬 重看序章");
    expect(page).not.toContain('data-testid="to-title"');
  });

  it("四職業與開發面板入口可無瀏覽器安全渲染", () => {
    const page = renderToStaticMarkup(createElement(Home, { initialMode: "selection" }));
    expect(page).toContain("AMERIME · v7");
    // v1.2: the old continue button moved into the 存檔庫; 🏠 back to the cover.
    expect(page).not.toContain('data-testid="continue-run"');
    expect(page).toContain('data-testid="to-title"');
    // v1.0: 皇家設定集 entry and the adventurer name field.
    expect(page).toContain('data-testid="open-codex"');
    expect(page).toContain('data-testid="hero-name"');
    expect(page).toContain('data-testid="single-screen"');
    expect(page).toContain('data-layout-region="hud"');
    // Hidden for players; ?debug=1 or 5 title taps unlock it.
    expect(page).not.toContain('aria-label="開發者測試"');
    expect(page).toContain("擲骰，啟程");
    expect(page.match(/class="class-card /g)).toHaveLength(4);
    expect(page).toContain("swordsman");
    expect(page).toContain("priest");
  });

  it("開發者測試只在 ?debug=1 時解鎖，標題連點 5 下也可解鎖", () => {
    expect(debugFromUrl("?debug=1")).toBe(true);
    expect(debugFromUrl("?foo=2&debug=1")).toBe(true);
    expect(debugFromUrl("")).toBe(false);
    expect(debugFromUrl("?debug=0")).toBe(false);
    expect(DEBUG_TAPS).toBe(5);
  });

  it("v1.3 封面不自動播序章：按「開始新冒險」才播，結束後才進選擇冒險者", () => {
    const cover = renderToStaticMarkup(createElement(Home));
    expect(cover).toContain('data-testid="title-screen"');
    expect(cover).not.toContain('data-testid="prologue"');
  });

  it("跳過／看完序章：開始新冒險 → 選角；重看序章 → 回到原本的畫面", () => {
    expect(modeAfterPrologue("start", "title")).toBe("selection");
    expect(modeAfterPrologue("replay", "title")).toBe("title");
    expect(modeAfterPrologue("replay", "selection")).toBe("selection");
  });

  it("三段式漫畫開場（第一幕、下一幕、跳過序章、前往選擇冒險者），舊的四句開場已移除", () => {
    const page = prologue();
    expect(page).toContain('data-testid="prologue"');
    expect(page).toContain("跳過序章");
    expect(page).toContain("月黑風高的王宮寢室");
    expect(page).toContain("1 / 3");
    expect(page).toContain("下一幕");
    expect(page).toContain("跳過");
    expect(page).toContain("嗚嗚…人家好害怕喔…（眼角含淚）");
    expect(page).not.toContain("接著呢？");
  });

  it("開場與選角不再使用系統 Emoji 當角色，改用漫畫插畫；選角移除長段說明", () => {
    const page = renderToStaticMarkup(createElement(Home, { initialMode: "selection" }));
    // 📜 / 🎲 are allowed as v1.0 button icons (皇家設定集, 隨機社畜名), not as characters.
    for (const emoji of ["😈", "🧔", "👸", "👑", "💢", "💧", "💦", "😢"])
      expect(page).not.toContain(emoji);
    const comic = prologue();
    for (const emoji of ["😈", "🧔", "👸", "👑", "💢", "💧", "💦", "😢"])
      expect(comic).not.toContain(emoji);
    expect(comic).toContain("comic-illustrated"); // painted story illustration panel
    expect(comic).toContain("story/intro-1a-breakin.webp");
    expect(comic).toContain("speed-lines");
    expect(comic).toContain("comic-bubble");
    expect(page).toContain('class="hero-dice'); // centre-stage dice
    expect(page).not.toContain("初始兩招技能的強弱，交給骰子決定");
    expect(page).not.toContain("兩顆 0～6 骰子 · 最多 4 招技能");
    expect(page).not.toContain("魔王擄走了國王。國王似乎很開心。");
  });
});
