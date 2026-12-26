import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DICE_ROLL_MS, DiceResult, Die } from "./GameUI";
import { diceResult } from "../../systems/diceEngine.js";
import { rollSoundKind } from "../../systems/soundEngine.js";

const html = (el: any) => renderToStaticMarkup(el);
const altar = (dice: [number, number], rolling = false) =>
  html(createElement(DiceResult, { roll: diceResult(...dice), rolling, altar: true }));

describe("命運祭壇擲骰舞台", () => {
  it("鋪設命運雙骰魔法陣底座，兩顆水晶骰坐在符文槽上", () => {
    const page = altar([2, 4]);
    expect(page).toContain('data-testid="dice-altar"');
    expect(page).toContain("shrine-dice-altar.webp");
    expect(page).toContain("dice-altar-mode");
    expect(page.match(/class="die  large"/g)).toHaveLength(2);
  });
  it("翻滾 450ms，期間灑星塵、不顯示結果光環", () => {
    expect(DICE_ROLL_MS).toBe(450);
    const page = altar([6, 6], true);
    expect(page).toContain("is-rolling");
    expect(page).toContain("altar-stardust");
    expect(page).toContain('data-aura="rolling"');
    expect(page).not.toContain("aura-strong");
  });
  it("弱冒紫煙「噗嘶～」、一般亮天藍光環、強爆金色閃電光柱", () => {
    const weak = altar([1, 2]);
    expect(weak).toContain("aura-weak");
    expect(weak).toContain("噗嘶～");
    const normal = altar([3, 4]);
    expect(normal).toContain("aura-normal");
    expect(normal).not.toContain("aura-bolt");
    const strong = altar([5, 6]);
    expect(strong).toContain("aura-strong");
    expect(strong).toContain("aura-pillar");
    expect(strong).toContain("aura-bolt");
    expect(strong).toContain("aura-star");
  });
  it("0 點刻惡作劇笑臉符文，6 點標記金光面", () => {
    expect(html(createElement(Die, { value: 0, large: true }))).toContain("zero-grin");
    expect(html(createElement(Die, { value: 6, large: true }))).toContain('data-face="6"');
  });
  it("一般擲骰結果（非祭壇）維持原本樣式", () => {
    const plain = html(createElement(DiceResult, { roll: diceResult(2, 4) }));
    expect(plain).not.toContain("dice-altar");
    expect(plain).toContain("dice-plus");
    expect(rollSoundKind(diceResult(6, 6))).toBe("gold");
  });
});
