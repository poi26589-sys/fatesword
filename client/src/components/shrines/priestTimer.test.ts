import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import PriestShrine, {
  ALARM_UNDER_SECONDS,
  GODDESS_TAUNT,
  PRIEST_TIME_LIMIT,
  SKELETON_NAG,
  TAUNT_UNDER_SECONDS,
  shuffledOrder,
  timerLabel,
  urgencyFor,
} from "./PriestShrine";
import { PRIEST_TRIAL_SECONDS, SHRINE_TARGETS } from "../../systems/shrineTargets.js";

describe("牧師試煉【湖中女神與社恐骷髏】限時 20 秒", () => {
  it("限時常數是 20 秒，倒數從 20.0s 開始、歸零顯示 0.0s", () => {
    expect(PRIEST_TRIAL_SECONDS).toBe(20);
    expect(PRIEST_TIME_LIMIT).toBe(20);
    expect(timerLabel(PRIEST_TIME_LIMIT)).toBe("20.0s");
    expect(timerLabel(9.94)).toBe("9.9s");
    expect(timerLabel(-3)).toBe("0.0s");
  });

  it("開始畫面與祭壇卡片都寫 20 秒，沒有 60 秒或 1 分鐘", () => {
    const html = renderToStaticMarkup(createElement(PriestShrine, { onComplete: () => {} }));
    expect(html).toContain("20");
    expect(html).toContain("秒內點蛋");
    expect(html).not.toMatch(/60\s*秒|1 分鐘/);
    expect(SHRINE_TARGETS.priest.win).toContain("20 秒內找回白骨頭");
  });

  it("催促分段：10～20 秒骷髏發抖、10 秒以下女神偷笑、5 秒以下紅光警報、0 秒結算", () => {
    expect(urgencyFor(20)).toBe("nag");
    expect(urgencyFor(10)).toBe("nag");
    expect(urgencyFor(9.9)).toBe("taunt");
    expect(urgencyFor(ALARM_UNDER_SECONDS)).toBe("taunt");
    expect(urgencyFor(4.9)).toBe("alarm");
    expect(urgencyFor(0)).toBe("over");
    expect(urgencyFor(-1)).toBe("over");
    expect(TAUNT_UNDER_SECONDS).toBe(10);
    expect(SKELETON_NAG).toBe("快點丟蛋啊！我的骨頭在湖底泡太久要長青苔了！");
    expect(GODDESS_TAUNT).toBe("哎呀～剩不到 10 秒囉，你確定掉的是這根骨頭嗎？嘻嘻～");
  });

  it("選項順序隨機打亂，但永遠是三個選項的完整排列", () => {
    const seen = new Set<string>();
    let seed = 7;
    const rng = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 60; i += 1) {
      const order = shuffledOrder(3, rng);
      expect([...order].sort()).toEqual([0, 1, 2]);
      seen.add(order.join(""));
    }
    expect(seen.size).toBeGreaterThan(3);
  });

  it("專案中牧師試煉相關檔案不再出現 60 秒 / 60_000 / 1 分鐘", () => {
    const root = join(__dirname, "..", "..");
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) {
          if (name !== "ui") walk(path);
        } else if (/\.(tsx?|jsx?)$/.test(name) && !name.endsWith(".test.ts") && name !== "sideQuests.js") files.push(path);
      }
    };
    walk(root);
    const offenders = files.filter(path => /60_000|60\s*秒|1 分鐘|一分鐘/.test(readFileSync(path, "utf8")));
    expect(offenders).toEqual([]);
  });
});
