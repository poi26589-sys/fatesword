/**
 * Game artwork from client/public/images (new clean-anime art via `pnpm run art`).
 * BASE_URL so they keep working under the GitHub Pages sub-path (/fatesword/).
 */
const BASE = import.meta.env?.BASE_URL ?? "/";
const image = (file: string) => `${BASE}images/${file}`;

export const ASSETS = {
  castle: image("castle.webp"),
  /** v1.2 封面首頁主視覺 (art-source/title-cover.png → WebP). */
  titleCover: image("title-cover.webp"),
  // Q-style class portraits: square cut-outs (scripts/cut-cutouts.mjs → images/portraits/).
  swordsman: image("portraits/swordsman.webp"),
  mage: image("portraits/mage.webp"),
  priest: image("portraits/priest.webp"),
  priestevil: image("portraits/priestevil.webp"),
  assassin: image("portraits/assassin.webp"),
  chicken: image("chicken.webp"),
  /** 命運雙骰魔法陣底座: two glowing rune slots for the shrine dice. */
  diceAltar: image("shrine-dice-altar.webp"),
};

/** Head-and-shoulders avatars with their own backdrop, for small frames. */
const AVATARS: Record<string, string> = {
  swordsman: image("avatars/swordsman.webp"),
  mage: image("avatars/mage.webp"),
  priest: image("avatars/priest.webp"),
  priestevil: image("avatars/priestevil.webp"),
  assassin: image("avatars/assassin.webp"),
};
/** Small-frame picture (the dark priest has one of its own). */
export function avatarFor(player: { classId: string; evil?: boolean }): string {
  return player.classId === "priest" && player.evil ? AVATARS.priestevil : AVATARS[player.classId] || AVATARS.swordsman;
}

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
 * A missing file falls back to the hand-drawn SVG scene.
 */
/** v7 結局 CG by file name (systems/endings.js `image`). */
export const endingCg = (file: string) => image(`story/${file}`);

export const STORY_ART: Record<string, { src: string; position: string; alt: string }> = {
  // 破窗而入登場：月光、玻璃碎片、伸手的撒旦，兩旁嚇跑的衛兵
  demon: { src: image("story/intro-1a-breakin.webp"), position: "52% 0%", alt: "撒旦踢破彩繪玻璃窗登場，兩旁的衛兵嚇得拔腿就跑" },
  carry: { src: image("story/intro-1b-carry.webp"), position: "47% 8%", alt: "撒旦公主抱起穿睡衣、抱著貓咪頸枕的別西卜" },
  princess: { src: image("story/intro-2a-fakecry.webp"), position: "58% 0%", alt: "莉莉絲用蕾絲手帕擦假眼淚" },
  scroll: { src: image("story/intro-2b-slam.webp"), position: "56% 50%", alt: "莉莉絲把王位放棄契約書拍在桌上" },
  goddess: { src: image("story/goddess-smug.webp"), position: "49% 15%", alt: "腹黑機率女神叉腰得意地笑，身旁飄著兩顆巨大骰子" },
  // 序章第三幕：命運雙骰規則說明（祭壇上的兩個骰槽）
  dicerules: { src: image("shrine-dice-altar.webp"), position: "50% 40%", alt: "命運祭壇上兩個發光的骰槽，旁邊散落水晶骰子" },
  // 真結局五幕：四張前置分鏡，最後是結局 A 的總合照（完整顯示，不裁切）。
  "ending-human": { src: image("story/true-ending-01-human-satan.webp"), position: "50% 50%", alt: "惡魔角化成光點消散，撒旦變回普通人害羞地摸著頭，別西卜感動落淚，莉莉絲在一旁插腰" },
  "ending-coronation": { src: image("story/true-ending-02-queen-coronation.webp"), position: "50% 50%", alt: "莉莉絲戴上王冠、高舉權杖登上王位，別西卜捧著簽好的契約書，全員歡呼" },
  "ending-packing": { src: image("story/true-ending-03-vacation-prep.webp"), position: "50% 50%", alt: "全員換上花襯衫拖著行李，莉莉絲戴墨鏡秀出船票，港邊停著豪華郵輪" },
  "ending-boarding": { src: image("story/true-ending-04-cruise-boarding.webp"), position: "50% 50%", alt: "莉莉絲在郵輪甲板的紅毯上張開雙臂迎賓，撒旦與別西卜端著飲料" },
  "ending-photo": { src: endingCg("cg-end-a.webp"), position: "50% 50%", alt: "豪華郵輪甲板上的全員總合照" },
  // 其他結局：兩張前置分鏡，最後是該結局的大 CG（data/story.js endingShow）。
  "end-b1-01": { src: endingCg("end-b1-01-parade.webp"), position: "50% 50%", alt: "史萊姆和小羊抬著大花轎，別西卜與撒旦穿著紅色喜服撒紅包，莉莉絲拿著算盤兩眼發光" },
  "end-b1-02": { src: endingCg("end-b1-02-ceremony.webp"), position: "50% 50%", alt: "別西卜與撒旦牽著紅綵球互相鞠躬，四大職業在兩旁敲鑼打鼓" },
  "end-b2-01": { src: endingCg("end-b2-01-aisle.webp"), position: "50% 50%", alt: "別西卜與撒旦穿著禮服牽手走過教堂紅毯，長翅膀的史萊姆撒花瓣，莉莉絲拿手帕拭淚" },
  "end-b2-02": { src: endingCg("end-b2-02-bouquet.webp"), position: "50% 50%", alt: "捧花飛過空中，四大職業與莉莉絲伸長了手往前衝" },
  "end-b3-01": { src: endingCg("end-b3-01-omikuji.webp"), position: "50% 50%", alt: "神社前抽籤，撒旦抽到大凶頭頂烏雲，別西卜舉著發光的大吉" },
  "end-b3-02": { src: endingCg("end-b3-02-sake.webp"), position: "50% 50%", alt: "櫻花樹下別西卜與撒旦舉杯對飲，莉莉絲舉杯，史萊姆與九尾小狐狸打太鼓" },
  "end-c-01": { src: endingCg("end-c-01-audit.webp"), position: "50% 50%", alt: "莉莉絲用紅筆查帳，旁邊是比人高的帳單，撒旦與別西卜被紅緞帶綁著發抖" },
  "end-c-02": { src: endingCg("end-c-02-corporate.webp"), position: "50% 50%", alt: "魔王城變成辦公室，撒旦穿西裝倒咖啡，莉莉絲拿著兩張獎金券" },
  "end-e-01": { src: endingCg("end-e-01-chaos.webp"), position: "50% 50%", alt: "巨大的彩虹骰子砸進大廳，機率女神坐在雲上喝珍奶，所有人嚇得張大嘴" },
  "end-e-02": { src: endingCg("end-e-02-party.webp"), position: "50% 50%", alt: "全員圍著圓桌舉杯，史萊姆、小羊與空手道雞在前面跳舞" },
  "cg-B1": { src: endingCg("cg-end-b1.webp"), position: "50% 50%", alt: "中式婚禮的喜堂上，眾人搶紅包與花球" },
  "cg-B2": { src: endingCg("cg-end-b2.webp"), position: "50% 50%", alt: "哥德教堂裡兩人深情對望，捧花飛向戴墨鏡的冒險者" },
  "cg-B3": { src: endingCg("cg-end-b3.webp"), position: "50% 50%", alt: "鳥居與溫泉前的和服婚禮，冒險者高舉大吉" },
  "cg-C": { src: endingCg("cg-end-c.webp"), position: "50% 50%", alt: "深夜的王宮裡，眾人埋在公文堆中加班" },
  "cg-D": { src: endingCg("cg-end-d.webp"), position: "50% 50%", alt: "別西卜獨自在王座前批公文，撒旦在門口回頭" },
  "cg-E": { src: endingCg("cg-end-e.webp"), position: "50% 50%", alt: "鳥居、燈籠與教堂混在一起的婚禮，眾人舉杯歡呼" },
};
/** The smug goddess picture used by the goddess-nap pop-in and the lake. */
export const GODDESS_SMUG = image("story/goddess-smug.webp");

/** 2×2 skill icon sheets: top-left, top-right, bottom-left, bottom-right. */
const SHEET_2X2 = ["0% 0%", "100% 0%", "0% 100%", "100% 100%"];
/** null leaves a cell unused. */
function sheet(file: string, ids: (string | null)[]) {
  return Object.fromEntries(
    ids.flatMap((id, i) =>
      id ? [[id, { src: image(`skills/${file}`), size: "200% 200%", position: SHEET_2X2[i] }]] : []
    )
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
  // Advanced cleric sheet: 靈魂虹吸 / 墮落血腥斬 (evil 聖殿十字斬) / 腹黑詛咒 (no card yet) / 神聖審判.
  ...sheet("skills-cleric-adv.webp", ["siphon", "fallenbloodyslash", null, "holyjudgment"]),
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
  wolf: 3,
  wolfking: 3,
  gargoyle: 6,
  wraithlord: 5,
  chickenboss: 4,
  onsenboss: 5,
};
const MONSTER_TILE_BY_TYPE: Record<string, number> = {
  slime: 1,
  beast: 3,
  undead: 2,
  demon: 6,
  human: 4,
};
/**
 * v1.0 chapter sheets (3×3, same frame as monsters-sheet):
 * 第二章 monsters-ch2-sheet — 0 泡泡鴨鴨史萊姆, 1 溫泉饅頭猴, 2 石蛙地藏, 3 溫泉蛋火球,
 *   4 搓澡赤鬼, 5 竹筒水鹿, 6 偷拍狸貓狗仔, 7 鴨鴨國王浴車, 8 九尾狐娘.
 * 第三章 monsters-ch3-sheet — 0 骷髏女僕長, 1 情書蝙蝠, 2 婚禮蛋糕寶箱怪, 3 愛心重裝騎士,
 *   4 抱枕幽靈, 5 三頭戀愛犬, 6 魔王秘書官, 7 烈焰魔將, 8 戀愛腦完全體撒旦.
 */
export const MONSTER_SHEET_CH2 = image("monsters-ch2-sheet.webp");
export const MONSTER_SHEET_CH3 = image("monsters-ch3-sheet.webp");
const CHAPTER_MONSTERS: Record<string, { src: string; tile: number }> = {
  duckslime: { src: MONSTER_SHEET_CH2, tile: 0 },
  monkey: { src: MONSTER_SHEET_CH2, tile: 1 },
  toad: { src: MONSTER_SHEET_CH2, tile: 2 },
  eggslime: { src: MONSTER_SHEET_CH2, tile: 3 },
  oni: { src: MONSTER_SHEET_CH2, tile: 4 },
  deer: { src: MONSTER_SHEET_CH2, tile: 5 },
  tanuki: { src: MONSTER_SHEET_CH2, tile: 6 },
  duckking: { src: MONSTER_SHEET_CH2, tile: 7 },
  foxboss: { src: MONSTER_SHEET_CH2, tile: 8 },
  maid: { src: MONSTER_SHEET_CH3, tile: 0 },
  letterbat: { src: MONSTER_SHEET_CH3, tile: 1 },
  cakemimic: { src: MONSTER_SHEET_CH3, tile: 2 },
  heartknight: { src: MONSTER_SHEET_CH3, tile: 3 },
  pillowghost: { src: MONSTER_SHEET_CH3, tile: 4 },
  cerberus: { src: MONSTER_SHEET_CH3, tile: 5 },
  secretary: { src: MONSTER_SHEET_CH3, tile: 6 },
  planner: { src: MONSTER_SHEET_CH3, tile: 6 },
  debtcollector: { src: MONSTER_SHEET_CH3, tile: 6 },
  general: { src: MONSTER_SHEET_CH3, tile: 7 },
  satanboss: { src: MONSTER_SHEET_CH3, tile: 8 },
};
/** Tile number of a foe with a picture of its own (a transparent cutout). */
export const SOLO_TILE = -1;
const SOLO_MONSTERS: Record<string, string> = { chickenboss: ASSETS.chicken };
/** Own picture first, then the chapter sheets, then monsters-sheet. */
export function monsterArt(enemy: { id?: string; type?: string }): { src: string; tile: number } {
  const id = String(enemy?.id ?? "").replace(/-[ab]$/, "");
  if (SOLO_MONSTERS[id]) return { src: SOLO_MONSTERS[id], tile: SOLO_TILE };
  return CHAPTER_MONSTERS[id] ?? { src: MONSTER_SHEET, tile: monsterTile(enemy) };
}
/** Heart halo (top) and heart laser (bottom) for the 愛心閃光攻擊 mode. */
export const VFX_HEART_ATTACK = image("vfx-heart-attack.webp");
/** 雙六「歐洲人光環」 and 雙零「印堂發黑」, worn over the hero in battle. */
export const VFX_EUROPE_HALO = image("vfx-europe-halo.webp");
export const VFX_AFRICA_CLOUD = image("vfx-africa-cloud.webp");
/** 《禁忌的跨職秘笈》's 白瓷盤子, balanced on the hero's head in battle. */
export const VFX_WHITE_PLATE = image("vfx-white-plate.webp");
/** v7 章節開場 CG (CG-CH1～3.png → WebP). */
export const CHAPTER_CG: Record<number, string> = {
  1: image("cg-ch1.webp"),
  2: image("cg-ch2.webp"),
  3: image("cg-ch3.webp"),
};
/** 皇家設定集 banner and the 婚後特典 CG. */
export const CODEX_CHARACTERS = image("codex-characters.webp");
export const CODEX_HONEYMOON_CG = image("codex-honeymoon-cg.webp");

/** Which tile of the monster sheet an enemy uses (by id, then by type). */
export function monsterTile(enemy: { id?: string; type?: string }): number {
  const raw = String(enemy?.id ?? "");
  if (raw in MONSTER_TILE_BY_ID) return MONSTER_TILE_BY_ID[raw];
  // Pairs like "wolf-a" / "slime-b" share their base monster tile.
  const id = raw.replace(/-[ab]$/, "");
  if (id in MONSTER_TILE_BY_ID) return MONSTER_TILE_BY_ID[id];
  return MONSTER_TILE_BY_TYPE[String(enemy?.type ?? "")] ?? 0;
}
/**
 * Battle sprites: full-body cut-outs facing right, feet on the bottom edge.
 * `head` is where the crown of the head sits (% of the square picture), so the
 * halo, plate and rain cloud land on each fighter's own head.
 */
const BATTLE_HEROES = {
  swordsman: { src: image("battle/swordsman-battle.webp"), head: { x: 33, y: 13 } },
  mage: { src: image("battle/mage-battle.webp"), head: { x: 41, y: 9 } },
  priest: { src: image("battle/priest-battle.webp"), head: { x: 43, y: 8 } },
  priestevil: { src: image("battle/priest-evil-battle.webp"), head: { x: 50, y: 8 } },
  assassin: { src: image("battle/assassin-battle.webp"), head: { x: 58, y: 9 } },
};
export function battleHero(player: { classId: string; evil?: boolean }) {
  const id = player.classId === "priest" && player.evil ? "priestevil" : player.classId;
  return BATTLE_HEROES[id as keyof typeof BATTLE_HEROES] ?? BATTLE_HEROES.swordsman;
}
/**
 * background-size / -position for tile (col,row) of an n×n sheet, zoomed in
 * by `zoom` so the gold frame painted around every tile is cropped away.
 */
function croppedTile(col: number, row: number, n: number, zoom: number) {
  const at = (i: number) => ((i * zoom + (zoom - 1) / 2) / (n * zoom - 1)) * 100;
  const size = `${n * zoom * 100}% ${n * zoom * 100}%`;
  return { size, position: `${at(col).toFixed(2)}% ${at(row).toFixed(2)}%` };
}
/** How much the monster tiles are zoomed to hide their painted frames. */
export const MONSTER_TILE_ZOOM = 1.18;
/** 黑市商人・阿財 portrait (the SVG goblin is the fallback). */
export const MERCHANT_PORTRAIT = image("merchant-goblin.webp");

export const CHAPTER_MAP_BG: Record<number, string | null> = {
  1: image("map-ch1-forest.webp"),
  2: image("map-ch2-onsen.webp"),
  3: image("castle.webp"),
};

/** background-size / background-position for a 3×3 tile (frame cropped). */
export function monsterSprite(tile: number) {
  if (tile === SOLO_TILE) return { size: "94% auto", position: "50% 40%" };
  const col = ((tile % 3) + 3) % 3;
  const row = Math.max(0, Math.min(2, Math.floor(tile / 3)));
  return croppedTile(col, row, 3, MONSTER_TILE_ZOOM);
}
