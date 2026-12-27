/** 皇家成就徽章 art, by v7 sheet code. Souvenirs (no code) keep their emoji. */
const BASE = import.meta.env?.BASE_URL ?? "/";
/** Cut from art-source/ACH-*.png by scripts/cut-badges.mjs (256px WebP, no background): ACH-01～44. */
export const BADGE_CODES: readonly string[] = Array.from(
  { length: 44 },
  (_, i) => `ACH-${String(i + 1).padStart(2, "0")}`
);
export function badgeFor(code?: string): string | null {
  return code && BADGE_CODES.includes(code) ? `${BASE}images/icons/badges/${code.toLowerCase()}.webp` : null;
}
