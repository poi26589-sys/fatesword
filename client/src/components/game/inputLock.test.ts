import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { InputGate, useInputLock } from "./InputLock";

const read = (p: string) => readFileSync(resolve(__dirname, p), "utf8");
const flow = read("ShrineFlow.tsx");

function Probe({ onLock, busy = false }: { onLock?: (l: any) => void; busy?: boolean }) {
  const lock = useInputLock("dice", busy);
  onLock?.(lock);
  return createElement(InputGate, { lock, children: createElement("button", null, "擲出") });
}

describe("祭壇與試煉的滑鼠鎖", () => {
  it("新畫面剛出現時整區都是真的 disabled", () => {
    const html = renderToStaticMarkup(createElement(Probe));
    expect(html).toMatch(/<fieldset[^>]*disabled=""[^>]*data-input-lock="settle"/);
    expect(renderToStaticMarkup(createElement(Probe, { busy: true }))).toContain('data-input-lock="busy"');
  });

  it("鎖定時事件在到達任何按鈕前就被攔下", () => {
    let lock: any;
    renderToStaticMarkup(createElement(Probe, { onLock: l => (lock = l) }));
    for (const guard of Object.values<any>(lock.guard)) {
      const event = { preventDefault: vi.fn(), stopPropagation: vi.fn() };
      guard(event);
      expect(event.preventDefault).toHaveBeenCalled();
      expect(event.stopPropagation).toHaveBeenCalled();
    }
  });

  it("四個試煉和祭壇都套上輸入鎖", () => {
    for (const f of ["Sword", "Mage", "Priest", "Assassin"])
      expect(read(`../shrines/${f}Shrine.tsx`), f).toContain("<InputGate lock={lock}>");
    expect(flow).toContain("<InputGate lock={lock}>");
    expect(flow).toContain("rolling || tumbling || covered || kickAsk");
  });

  it("第 11 次要先確認，連點不會直接被踢出去", () => {
    const roll = flow.slice(flow.indexOf("function roll()"), flow.indexOf("setRolling(true)"));
    expect(roll).toContain("setKickAsk(true)");
    expect(roll).not.toContain('setStage("closed")');
  });

  it("停用的按鈕不收滑鼠事件，也不會選到文字", () => {
    const css = read("inputLock.css");
    expect(css).toMatch(/\.shrine-stage button:disabled[^}]*pointer-events: none/);
    expect(css).toMatch(/\.shrine-stage \{\s*user-select: none/);
  });
});
