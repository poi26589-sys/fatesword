import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import ShrineFlow from "./ShrineFlow";
import {
  CHICKEN_SPEED,
  HIT_LINE,
  MOVE_PHASE_MS,
  POSE_MS,
  TAUNTS,
  chickenPhase,
} from "../shrines/MageShrine";

const source = readFileSync(resolve(__dirname, "ShrineFlow.tsx"), "utf8");

const props = {
  classId: "swordsman",
  forced: null,
  player: {
    hp: 120,
    skills: [],
    evil: false,
  },
  onDamage: () => undefined,
  onCorrupt: () => undefined,
  onLearn: () => undefined,
  onFinish: () => undefined,
};

describe("ShrineFlow 單一舞台契約", () => {
  it("先選目標職業：本職可精進，卡片標示對應試煉與可解鎖組合技", () => {
    const markup = renderToStaticMarkup(
      createElement(ShrineFlow, {
        ...props,
        player: { ...props.player, skills: [{ id: "fireball" }] },
      })
    );
    expect(markup).toContain('data-shrine-stage="pick"');
    expect(markup).toContain("你想偷學哪個職業的禁忌絕學？");
    expect(markup).toContain("選擇後必須通過該職業的荒謬考驗！");
    expect(markup.match(/class="shrine-target-card /g)).toHaveLength(4);
    expect(markup).not.toContain("偷學劍士");
    expect(markup).toContain("精進本職・劍士");
    expect(markup).toContain("全黑環境打空手道雞");
    // Fireball + a priest/dark skill → 光暗混沌炮.
    expect(markup).toContain("可解鎖【光暗混沌炮】");
  });

  it("初始試煉直接渲染在 shrine-stage，不建立全頁 Modal", () => {
    const markup = renderToStaticMarkup(
      createElement(ShrineFlow, { ...props, classId: "mage", initialTarget: "swordsman" })
    );

    expect(markup).toContain('class="shrine-stage"');
    expect(markup).toContain('data-shrine-stage="trial"');
    expect(markup).toContain("數學題迷宮");
    expect(markup).not.toContain("modal-backdrop");
    expect(markup).not.toContain("game-modal");
  });

  it("保留十次上限、作弊分區、隨機三候選結算與黑化替換流程", () => {
    expect(source).toContain("rolls.length >= 10");
    // Candidates are drawn once, on 收手結算, and held in state for the screen.
    expect(source).toContain("drawSettlementCandidates(rolls.length)");
    expect(source).toContain("setCandidates(drawn)");
    expect(source.match(/drawSettlementCandidates\(/g)).toHaveLength(1);
    expect(source).not.toContain("eligibleRolls");
    expect(source).toContain("className=\"shrine-cheat-zone\"");
    expect(source).toContain("className=\"shrine-settlement-results\"");
    expect(source).toContain("onCorrupt(darkRolls)");
    expect(source).toContain("player.pendingSkills?.length > 0");
    expect(source).toContain('setStage("darkReplace")');
  });

  it("職業分頁每次只取四張，但 pool 仍以完整資料切片而不丟選項", () => {
    expect(source).toContain("const skillTabs = useMemo");
    expect(source).toContain("slice(");
    expect(source).toContain("activeSkillPage * 4");
    expect(source).toContain("activeSkillPage * 4 + 4");
    expect(source).toContain("每頁最多 4 張");
    expect(source).toContain("pool.some");
    expect(source).toContain("pool.filter");
    expect(source).toContain("compact");
    expect(source).toContain('"學習" : "跨職機緣不足"');
  });
  it("法師試煉的空手道雞：慢 45%、移動 1.2 秒後擺 Pose 0.8 秒、揮空嘲諷", () => {
    expect(CHICKEN_SPEED).toBeCloseTo(0.55);
    expect(MOVE_PHASE_MS).toBe(1200);
    expect(POSE_MS).toBe(800);
    expect(chickenPhase(0)).toBe("move");
    expect(chickenPhase(1199)).toBe("move");
    expect(chickenPhase(1200)).toBe("pose");
    expect(chickenPhase(1999)).toBe("pose");
    expect(chickenPhase(2000)).toBe("move");
    expect(TAUNTS).toContain("太慢了弱雞!!");
    expect(TAUNTS).toHaveLength(4);
    expect(HIT_LINE).toBe("咕哇!! 居然打中了?!");
  });
});
