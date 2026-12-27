import type { FxKind } from "../../systems/battleFx.js";

/**
 * Game artwork from client/public/images (new clean-anime art via `pnpm run art`).
 * BASE_URL so they keep working under the GitHub Pages sub-path (/fatesword/).
 */
const BASE = import.meta.env?.BASE_URL ?? "/";
const image = (file: string) => `${BASE}images/${file}`;

export const ASSETS = {
  castle: image("backgrounds/castle.webp"),
  /** v1.2 封面首頁主視覺 (art-source/title-cover.png → WebP). */
  titleCover: image("backgrounds/title-cover.webp"),
  // Q-style class portraits: square cut-outs (scripts/cut-cutouts.mjs → images/characters/portraits/).
  swordsman: image("characters/portraits/swordsman.webp"),
  mage: image("characters/portraits/mage.webp"),
  priest: image("characters/portraits/priest.webp"),
  priestevil: image("characters/portraits/priestevil.webp"),
  assassin: image("characters/portraits/assassin.webp"),
  chicken: image("characters/chicken.webp"),
  /** 命運雙骰魔法陣底座: two glowing rune slots for the shrine dice. */
  diceAltar: image("backgrounds/shrine-dice-altar.webp"),
};

/** Head-and-shoulders avatars with their own backdrop, for small frames. */
const AVATARS: Record<string, string> = {
  swordsman: image("characters/avatars/swordsman.webp"),
  mage: image("characters/avatars/mage.webp"),
  priest: image("characters/avatars/priest.webp"),
  priestevil: image("characters/avatars/priestevil.webp"),
  assassin: image("characters/avatars/assassin.webp"),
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
  dicerules: { src: image("backgrounds/shrine-dice-altar.webp"), position: "50% 40%", alt: "命運祭壇上兩個發光的骰槽，旁邊散落水晶骰子" },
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
      id ? [[id, { src: image(`icons/skills/${file}`), size: "200% 200%", position: SHEET_2X2[i] }]] : []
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
      { src: image("icons/skills/skills-fusion.webp"), ...fusionCrop(i) },
    ])
  ),
};

/**
 * One picture per monster, facing left (foes stand on the right of the battle
 * stage), cut from the 3×3 sheets in art-source/ by scripts/split-monsters.mjs.
 */
const monster = (file: string) => image(`monsters/${file}`);
const MONSTERS_BY_ID: Record<string, string> = {
  // 第一章
  goblin: monster("goblin.webp"),
  slime: monster("slime.webp"),
  skeleton: monster("skeleton.webp"),
  wolf: monster("wolf.webp"),
  wolfking: monster("wolf.webp"),
  bat: monster("wolf.webp"),
  cultist: monster("rooster.webp"),
  chickenboss: monster("chickenboss.webp"),
  wraith: monster("wraith.webp"),
  wraithlord: monster("wraith.webp"),
  onsenboss: monster("wraith.webp"),
  imp: monster("gargoyle.webp"),
  gargoyle: monster("gargoyle.webp"),
  elite: monster("knight.webp"),
  kingguard: monster("kingguard.webp"),
  kingnapper: monster("kingguard.webp"),
  // 第二章
  duckslime: monster("duckslime.webp"),
  monkey: monster("monkey.webp"),
  toad: monster("toad.webp"),
  eggslime: monster("eggslime.webp"),
  oni: monster("oni.webp"),
  deer: monster("deer.webp"),
  tanuki: monster("tanuki.webp"),
  duckking: monster("duckking.webp"),
  foxboss: monster("foxboss.webp"),
  // 第三章
  maid: monster("maid.webp"),
  letterbat: monster("letterbat.webp"),
  cakemimic: monster("cakemimic.webp"),
  heartknight: monster("heartknight.webp"),
  pillowghost: monster("pillowghost.webp"),
  cerberus: monster("cerberus.webp"),
  secretary: monster("secretary.webp"),
  planner: monster("secretary.webp"),
  debtcollector: monster("secretary.webp"),
  general: monster("general.webp"),
  satanboss: monster("satanboss.webp"),
};
const MONSTERS_BY_TYPE: Record<string, string> = {
  slime: MONSTERS_BY_ID.slime,
  beast: MONSTERS_BY_ID.wolf,
  undead: MONSTERS_BY_ID.skeleton,
  demon: MONSTERS_BY_ID.gargoyle,
  human: MONSTERS_BY_ID.cultist,
};
/** A foe's picture: by id (pairs like "wolf-a" share one), then by type. */
export function monsterArt(enemy: { id?: string; type?: string }): string {
  const id = String(enemy?.id ?? "").replace(/-[ab]$/, "");
  return MONSTERS_BY_ID[id] ?? MONSTERS_BY_TYPE[String(enemy?.type ?? "")] ?? MONSTERS_BY_ID.goblin;
}
/** Heart halo (top) and heart laser (bottom) for the 愛心閃光攻擊 mode. */
export const VFX_HEART_ATTACK = image("vfx/vfx-heart-attack.webp");
/** 雙六「歐洲人光環」 and 雙零「印堂發黑」, worn over the hero in battle. */
export const VFX_EUROPE_HALO = image("vfx/vfx-europe-halo.webp");
export const VFX_AFRICA_CLOUD = image("vfx/vfx-africa-cloud.webp");
/** 《禁忌的跨職秘笈》's 白瓷盤子, balanced on the hero's head in battle. */
export const VFX_WHITE_PLATE = image("vfx/vfx-white-plate.webp");
/** 「…」 bubble of the 嘴遁小劇場 (PersuadeScene.tsx); its tail points down-left. */
export const VFX_PERSUADE_CHAT = image("vfx/vfx-persuade-chat.webp");
/** Battle status and event pictures by kind (systems/battleFx.js). */
export const FX_ART: Record<FxKind, string> = {
  shield: image("vfx/vfx-shield.webp"),
  poison: image("vfx/vfx-poison.webp"),
  stun: image("vfx/vfx-stun.webp"),
  freeze: image("vfx/vfx-freeze.webp"),
  burn: image("vfx/vfx-burn.webp"),
  smoke: image("vfx/vfx-smoke.webp"),
  invincible: image("vfx/vfx-invincible.webp"),
  sunglasses: image("vfx/vfx-sunglasses.webp"),
  "goddess-sleep": image("vfx/vfx-goddess-sleep.webp"),
  "divine-burst": image("vfx/vfx-divine-burst.webp"),
  "egg-splat": image("vfx/vfx-egg-splat.webp"),
  "persuade-win": image("vfx/vfx-persuade-win.webp"),
  "persuade-fail": image("vfx/vfx-persuade-fail.webp"),
  "mask-glow": image("vfx/vfx-mask-glow.webp"),
};
/** v7 章節開場 CG (CG-CH1～3.png → WebP). */
export const CHAPTER_CG: Record<number, string> = {
  1: image("story/cg-ch1.webp"),
  2: image("story/cg-ch2.webp"),
  3: image("story/cg-ch3.webp"),
};
/** 皇家設定集 banner and the 婚後特典 CG. */
export const CODEX_CHARACTERS = image("characters/codex-characters.webp");
export const CODEX_HONEYMOON_CG = image("story/codex-honeymoon-cg.webp");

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
/** 黑市商人・阿財 portrait (the SVG goblin is the fallback). */
export const MERCHANT_PORTRAIT = image("characters/merchant-goblin.webp");

export const CHAPTER_MAP_BG: Record<number, string | null> = {
  1: image("backgrounds/map-ch1-forest.webp"),
  2: image("backgrounds/map-ch2-onsen.webp"),
  3: image("backgrounds/castle.webp"),
};
