/**
 * Bookkeeping for one ending. Internal only: nothing here may be shown,
 * hinted at, logged or listed anywhere in the UI (see hiddenEnding.test.js).
 */
export const HIDDEN_D_GOAL = 5;

/** `${eventId}/${choiceId}` or `buy/${itemId}` → points, both directions. */
const LEDGER = Object.freeze({
  "peepBarrier/b": 3,
  "videoCall/a": 2,
  "hrOwl/a": 1,
  "ledger/a": 2,
  "picnicMenu/b": 2,
  "spyBee/a": 1,
  "kingWatch/b": 2,
  "buy/timecard": 3,
  "buy/stampSet": 1,
  "sell/royalPillow": 1,
  "kingWatch/a": -1,
  "staffTrip/a": -1,
  "runawayPillow/a": -1,
  "videoCall/b": -1,
  "picnicMenu/a": -1,
  "macaron/b": -1,
  "spyBee/b": -1,
  "petalCrisis/a": -1,
  "wedding1/a": -1,
  "wedding2/a": -1,
  "wedding3/a": -1,
  "herald/deliver": -3,
  "buy/loveBook": -2,
  "buy/macaron": -1,
  "buy/cuteAlbum": -1,
  "buy/catPillow": -1,
});

export function noteHiddenChoice(player, key) {
  const points = LEDGER[key];
  if (!points || !player) return player;
  return { ...player, hidden_d_score: (Number(player.hidden_d_score) || 0) + points };
}

export function hiddenGoalReached(player) {
  return (Number(player?.hidden_d_score) || 0) >= HIDDEN_D_GOAL;
}
