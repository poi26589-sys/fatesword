/** Comic roasts shown on the defeat screen (princess / goddess heckling). */
export const DEFEAT_ROASTS = Object.freeze([
  { speaker: "御姐公主", line: "哎呀～倒得這麼快？本宮的賞金可不退喔，呵呵呵～" },
  { speaker: "御姐公主", line: "父王的蜜月照片都傳回來了，你還躺在地上？" },
  { speaker: "御姐公主", line: "沒關係，失敗乃成功之母——但你媽好像也放棄了呢。" },
  { speaker: "命運女神", line: "Zzz…啊？你已經死了？我才剛閉眼三秒耶。" },
  { speaker: "命運女神", line: "骰子沒有記憶，但我會記住你這副蠢樣的。" },
  { speaker: "命運女神", line: "機率是公平的，只是剛好不站在你這邊而已～" },
]);

/** Pick a roast; deterministic per node/turn so it doesn't flicker on re-render. */
export function defeatRoast(node = 0, turn = 0) {
  const n = DEFEAT_ROASTS.length;
  const i = (((Number(node) || 0) * 7 + (Number(turn) || 0)) % n + n) % n;
  return DEFEAT_ROASTS[i];
}
