/**
 * Which status pictures sit on a fighter, and which ones only flash.
 * Pure: the battle screen draws whatever these return (components/game/BattleFx.tsx).
 */
const on = value => (typeof value === "object" && value ? true : Number(value) > 0);

/** Status pictures that stay while the status lasts, back to front. */
export function lastingFx(fighter) {
  if (!fighter || !(fighter.hp > 0)) return [];
  const s = fighter.statuses ?? {};
  return [
    on(s.invulnerable) && "invincible",
    on(s.smoke) && "smoke",
    on(s.poison) && "poison",
    on(s.burn) && "burn",
    (on(s.frozen) || on(s.freeze)) && "freeze",
    (Number(fighter.shield) > 0 || on(s.magicShield) || on(s.guard)) && "shield",
    on(s.stunned) && "stun",
  ].filter(Boolean);
}

/**
 * Statuses that are used up within one action (a 1-turn stun, a dodge, the
 * sunglasses) never show as lasting ones: read them off the new log lines.
 * Returns [{ who: "hero" | enemy id, kind }].
 */
export function flashFx(before, after) {
  const lines = (after?.log ?? []).slice(before?.log?.length ?? 0);
  const flashes = new Map();
  const add = (who, kind) => flashes.set(`${who}:${kind}`, { who, kind });
  for (const line of lines) {
    if (line.includes("墨鏡完全擋下")) add("hero", "sunglasses");
    if (line.includes("閃過攻擊並反擊")) add("hero", "smoke");
    for (const enemy of after?.enemies ?? []) {
      if (line === `${enemy.name} 被暈眩，跳過這次行動。`) add(enemy.id, "stun");
      if (line === `${enemy.name} 因凍結跳過攻擊。`) add(enemy.id, "freeze");
      if (line.startsWith(`💨 ${enemy.name} `)) add(enemy.id, "smoke");
    }
  }
  return [...flashes.values()];
}

/** Picture that pops up with a comic word (ComicImpact), or null. */
const COMIC_FX = [
  ["女神睡著", "goddess-sleep"],
  ["神明偏愛", "divine-burst"],
  ["冷卻歸零", "divine-burst"],
  ["手滑大失敗", "egg-splat"],
  ["嘴遁成功", "persuade-win"],
  ["嘴遁失敗", "persuade-fail"],
  ["水煮蛋肌", "mask-glow"],
  ["墨鏡護送", "sunglasses"],
  ["不死小強", "invincible"],
  ["凍結中", "freeze"],
];
export function comicFx(text) {
  return COMIC_FX.find(([word]) => String(text).includes(word))?.[1] ?? null;
}
