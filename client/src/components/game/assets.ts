/**
 * Original Amerime artwork from client/public/images. Paths go through Vite's
 * BASE_URL so they keep working under the GitHub Pages sub-path (/fatesword/).
 */
const BASE = import.meta.env?.BASE_URL ?? "/";
const image = (file: string) => `${BASE}images/${file}`;

export const ASSETS = {
  castle: image("castle.webp"),
  swordsman: image("swordsman.webp"),
  mage: image("mage.webp"),
  priest: image("priest.webp"),
  priestevil: image("priestevil.webp"),
  assassin: image("assassin.webp"),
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
