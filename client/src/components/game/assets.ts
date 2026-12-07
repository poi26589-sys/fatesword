/**
 * Game artwork from client/public/images (new clean-anime art via `pnpm run art`).
 * BASE_URL so they keep working under the GitHub Pages sub-path (/fatesword/).
 */
const BASE = import.meta.env?.BASE_URL ?? "/";
const image = (file: string) => `${BASE}images/${file}`;

export const ASSETS = {
  castle: image("castle.webp"),
  // New unified clean-anime portraits (pnpm run art → images/portraits/).
  swordsman: image("portraits/swordsman.webp"),
  mage: image("portraits/mage.webp"),
  priest: image("portraits/priest.webp"),
  priestevil: image("priestevil.webp"),
  assassin: image("portraits/assassin.webp"),
  chicken: image("chicken.webp"),
  goddess: image("goddess.webp"),
  /** 命運雙骰魔法陣底座: two glowing rune slots for the shrine dice. */
  diceAltar: image("shrine-dice-altar.png"),
};

export function portraitFor(player: {
  classId: string;
  evil?: boolean;
}): string {
  return player.classId === "priest" && player.evil
    ? ASSETS.priestevil
    : ASSETS[player.classId as keyof typeof ASSETS] || ASSETS.swordsman;
}

/**
 * Story illustrations for the comic panels, by scene id (ComicArt SCENES).
 * `position` keeps the speaker in frame when the panel crops the picture.
 * A missing file (e.g. ending-human-couple not added yet) falls back to the
 * hand-drawn SVG scene.
 */
/** True-ending illustration (kept as the PNG the artist supplied). */
export const ENDING_COUPLE = image("story/ending-human-couple.png");

export const STORY_ART: Record<string, { src: string; position: string; alt: string }> = {
  // 破窗而入登場：月光、玻璃碎片、伸手的猛男魔王，右下角抱貓咪頸枕的國王
  demon: { src: image("story/intro-1a-breakin.png"), position: "12% 0%", alt: "猛男魔王破窗而入，國王抱著貓咪頸枕在床邊等著" },
  carry: { src: image("story/intro-1b-carry.webp"), position: "55% 30%", alt: "魔王公主抱起哭哭的美男子國王" },
  princess: { src: image("story/intro-2a-fakecry.png"), position: "0% 0%", alt: "公主用蕾絲手帕擦假眼淚" },
  scroll: { src: image("story/intro-2b-slam.webp"), position: "56% 50%", alt: "公主把王位放棄契約書拍在桌上" },
  goddess: { src: image("story/goddess-smug.webp"), position: "24% 25%", alt: "腹黑機率女神托腮擲骰偷笑" },
  // True ending 第一幕左格：惡魔角化光消散、魔力解除的瞬間
  purify: { src: image("story/ending-1a-purify.png"), position: "15% 0%", alt: "猛男魔王的惡魔角化作光點消散，魔力解除" },
  // True ending (魔王城) — one 16:9 picture, each panel frames a different part.
  human: { src: ENDING_COUPLE, position: "22% 0%", alt: "變回人類的前魔王爽朗大笑" },
  hug: { src: ENDING_COUPLE, position: "59% 0%", alt: "前魔王緊緊抱住哭著笑的美男子國王" },
  // True ending 第二幕右格：窩在前魔王懷裡、羽毛筆刷刷簽下王位放棄契約書
  // True ending 第三幕左格：御姐公主拿著簽好的契約書加冕登基
  coronation: { src: image("story/ending-3-coronation.png"), position: "42% 0%", alt: "御姐公主手持簽好的王位放棄契約書，頭戴王冠露出計畫通的女王微笑" },
  toss: { src: image("story/ending-2b-sign.png"), position: "50% 0%", alt: "美男子國王窩在前魔王懷裡，用羽毛筆簽下王位放棄契約書" },
};
/** The smug goddess picture used by the goddess-nap pop-in and the lake. */
export const GODDESS_SMUG = image("story/goddess-smug.webp");

/** 2×2 skill icon sheets: top-left, top-right, bottom-left, bottom-right. */
const SHEET_2X2 = ["0% 0%", "100% 0%", "0% 100%", "100% 100%"];
function sheet(file: string, ids: string[]) {
  return Object.fromEntries(
    ids.map((id, i) => [id, { src: image(`skills/${file}`), size: "200% 200%", position: SHEET_2X2[i] }])
  );
}
/** 3×2 fusion sheet, in FUSIONS order. */
const FUSION_ORDER = ["flameblade", "templecross", "iaisatsujin", "chaoscannon", "poisonelementalarray", "shadowrequiem"];
/**
 * The fusion tiles are not on an exact 1/3 grid: measured from the 1536×1024
 * original, columns span x 14–507 / 524–1011 / 1029–1521 and rows y 13–501 /
 * 518–997, with dark gutters between them. Each icon crops a FUSION_CROP-px
 * square centred on its own tile (just inside the tile's glowing frame), so no
 * gutter or neighbouring tile shows and every icon sits dead centre.
 */
const FUSION_SHEET = { w: 1536, h: 1024 };
const FUSION_COLS = [(14 + 507) / 2, (524 + 1011) / 2, (1029 + 1521) / 2];
const FUSION_ROWS = [(13 + 501) / 2, (518 + 997) / 2];
const FUSION_CROP = 468;
const pct = (n: number) => `${+n.toFixed(2)}%`;
export function fusionCrop(i: number) {
  const { w, h } = FUSION_SHEET;
  const x = FUSION_COLS[i % 3] - FUSION_CROP / 2;
  const y = FUSION_ROWS[Math.floor(i / 3)] - FUSION_CROP / 2;
  return {
    size: `${pct((w / FUSION_CROP) * 100)} ${pct((h / FUSION_CROP) * 100)}`,
    position: `${pct((x / (w - FUSION_CROP)) * 100)} ${pct((y / (h - FUSION_CROP)) * 100)}`,
  };
}
export const SKILL_ICONS: Record<string, { src: string; size: string; position: string }> = {
  ...sheet("skills-swordsman.webp", ["slash", "guard", "whirlwind", "resolve"]),
  ...sheet("skills-mage.webp", ["fireball", "frost", "magicshield", "meteor"]),
  ...sheet("skills-cleric.webp", ["smite", "heal", "sanctuary", "shadowlash"]),
  ...sheet("skills-assassin.webp", ["backstab", "poison", "smoke", "clones"]),
  ...Object.fromEntries(
    FUSION_ORDER.map((id, i) => [
      id,
      { src: image("skills/skills-fusion.webp"), ...fusionCrop(i) },
    ])
  ),
};

/**
 * 3×3 monster sheet (left→right, top→bottom): 0 迷路哥布林, 1 史萊姆, 2 骷髏兵,
 * 3 暗影魔狼, 4 空手道公雞, 5 幽靈怨靈, 6 石像鬼, 7 城門重裝騎士, 8 魔王城最後守衛.
 */
export const MONSTER_SHEET = image("monsters-sheet.webp");
const MONSTER_TILE_BY_ID: Record<string, number> = {
  goblin: 0,
  slime: 1,
  skeleton: 2,
  bat: 3,
  wraith: 5,
  cultist: 4,
  "imp-a": 6,
  "imp-b": 6,
  elite: 7,
  kingguard: 8,
  kingnapper: 8,
};
const MONSTER_TILE_BY_TYPE: Record<string, number> = {
  slime: 1,
  beast: 3,
  undead: 2,
  demon: 6,
  human: 4,
};
/** Which tile of the monster sheet an enemy uses (by id, then by type). */
export function monsterTile(enemy: { id?: string; type?: string }): number {
  const id = String(enemy?.id ?? "");
  if (id in MONSTER_TILE_BY_ID) return MONSTER_TILE_BY_ID[id];
  return MONSTER_TILE_BY_TYPE[String(enemy?.type ?? "")] ?? 0;
}
/** background-size / background-position for a 3×3 tile. */
export function monsterSprite(tile: number) {
  const col = ((tile % 3) + 3) % 3;
  const row = Math.max(0, Math.min(2, Math.floor(tile / 3)));
  return { size: "300% 300%", position: `${col * 50}% ${row * 50}%` };
}
