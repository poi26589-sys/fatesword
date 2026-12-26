/** What unlocked medals change in a new run (「後果與獎勵」 of the v7 sheet). */
import { applyAffinity } from "./affinity.js";

export const TITLES = Object.freeze({
  sampleSpaceGod: "《機率之劍與魔法》大滿貫製作人",
  deathAll: "全 Boss 認證沙包",
  bothPaths: "光暗雙修大主教",
  death12: "輪迴老熟人",
  deathSatan: "拆 CP 失敗者",
  deathFox: "溫泉常客",
  darkPriest: "腹黑惡女",
  holySaint: "聖光大聖女",
  sunglassesKing: "墨鏡之王",
  leek: "皇家認證大盤子",
  saveTycoon: "S/L 時間管理大師",
});

/** Perk flags stored on `player.perks`. */
export function perksFrom(medals = [], { undying = true } = {}) {
  const has = id => medals.includes(id);
  return {
    pairPower: has("pairGod"),
    saint: has("holySaint"),
    duality: has("bothPaths"),
    chickenGrudge: has("deathChicken"),
    onsenRegular: has("deathFox"),
    undying: has("death30") && undying,
    farSight: has("explorer"),
  };
}

/** Apply the perks to a fresh character. */
export function withRunPerks(player, medals = [], opts = {}) {
  const next = { ...player, perks: perksFrom(medals, opts) };
  return medals.includes("death12") ? applyAffinity(next, { goddess: 1 }).player : next;
}

/** Best title earned so far ("" when none). */
export function bestTitle(medals = []) {
  const id = Object.keys(TITLES).find(key => medals.includes(key));
  return id ? TITLES[id] : "";
}
