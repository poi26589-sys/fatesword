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
  demon: { src: image("story/intro-1a-breakin.png"), position: "0% 0%", alt: "猛男魔王破窗而入，國王抱著貓咪頸枕在床邊等著" },
  carry: { src: image("story/intro-1b-carry.webp"), position: "55% 30%", alt: "魔王公主抱起哭哭的美男子國王" },
  princess: { src: image("story/intro-2a-fakecry.png"), position: "0% 0%", alt: "公主用蕾絲手帕擦假眼淚" },
  scroll: { src: image("story/intro-2b-slam.webp"), position: "40% 85%", alt: "公主把王位放棄契約書拍在桌上" },
  goddess: { src: image("story/goddess-smug.webp"), position: "50% 25%", alt: "腹黑機率女神托腮擲骰偷笑" },
  // True ending (魔王城) — one 16:9 picture, each panel frames a different part.
  human: { src: ENDING_COUPLE, position: "22% 0%", alt: "變回人類的前魔王爽朗大笑" },
  hug: { src: ENDING_COUPLE, position: "34% 0%", alt: "前魔王緊緊抱住哭著笑的美男子國王" },
  toss: { src: ENDING_COUPLE, position: "76% 30%", alt: "戴著王冠的美男子國王幸福落淚" },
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
export const SKILL_ICONS: Record<string, { src: string; size: string; position: string }> = {
  ...sheet("skills-swordsman.webp", ["slash", "guard", "whirlwind", "resolve"]),
  ...sheet("skills-mage.webp", ["fireball", "frost", "magicshield", "meteor"]),
  ...sheet("skills-cleric.webp", ["smite", "heal", "sanctuary", "shadowlash"]),
  ...sheet("skills-assassin.webp", ["backstab", "poison", "smoke", "clones"]),
  ...Object.fromEntries(
    FUSION_ORDER.map((id, i) => [
      id,
      {
        src: image("skills/skills-fusion.webp"),
        size: "300% 200%",
        position: `${(i % 3) * 50}% ${Math.floor(i / 3) * 100}%`,
      },
    ])
  ),
};
