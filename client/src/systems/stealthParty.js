/**
 * 超社恐派對 (assassin trial) as a pure simulation: sight cones, social-fear
 * stress, the key pickup, the escape and the 「買一送一出國旅行」 flyer lure.
 *
 * Coordinates are in a fixed 200 × 100 arena (rendered by an SVG viewBox),
 * so cone geometry on screen matches the maths exactly. Time is in seconds.
 * `stepParty` never mutates its input; randomness comes from `rng`.
 */

export const ARENA = Object.freeze({ w: 200, h: 100 });
/** Entrance / escape door (bottom-left); the assassin starts here. */
export const DOOR = Object.freeze({ x: 10, y: 88 });

export const PARTY = Object.freeze({
  coneLength: 30,
  /** Half of the cone's opening angle, in radians (≈ 32°). */
  coneHalfAngle: (32 * Math.PI) / 180,
  /** % per second while inside one cone; each extra cone adds 35%. */
  stressRise: 42,
  extraConeRise: 0.35,
  /** % per second while hidden. */
  stressFall: 11,
  playerSpeed: 34,
  /** Keyboard walking speed (arrows / WASD), a touch quicker for dodging. */
  keySpeed: 40,
  npcSpeed: 7,
  pickupRadius: 8,
  doorRadius: 9,
  flyerCooldown: 3,
  lureSeconds: 4,
  /** NPCs this close to a landed flyer join the crowd around it. */
  lureRadius: 62,
  /** Ring the excited crowd forms around the flyer. */
  crowdRadius: 7,
  /** Keep the opening fair: nobody spawns this close to the door. */
  doorClearance: 34,
});

export const SMALL_TALK = Object.freeze([
  "週末要幹嘛？",
  "最近交男女朋友沒？",
  "來自拍一張嘛！",
  "你是做什麼的呀？",
  "加個 LINE 吧！",
  "我們是不是見過？",
  "等下續攤喔！",
  "你怎麼都不說話？",
]);
export const HYPE = Object.freeze([
  "買一送一?! 走啊揪團了!!",
  "我要去日本泡溫泉!!",
  "算我一個!!",
  "機加酒耶!!",
]);

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** Smallest signed difference between two angles. */
function angleDiff(a, b) {
  return Math.atan2(Math.sin(a - b), Math.cos(a - b));
}

/** Is `point` inside the sight cone of an NPC at (x, y) facing `heading`? */
export function inCone(npc, point, length, halfAngle = PARTY.coneHalfAngle) {
  const d = dist(npc, point);
  if (d > length || d < 0.001) return d < 0.001;
  const toPoint = Math.atan2(point.y - npc.y, point.x - npc.x);
  return Math.abs(angleDiff(toPoint, npc.heading)) <= halfAngle;
}

function spawnPoint(rng, near, spread) {
  for (let i = 0; i < 40; i++) {
    const p = near
      ? {
          x: clamp(near.x + (rng() - 0.5) * spread, 8, ARENA.w - 8),
          y: clamp(near.y + (rng() - 0.5) * spread, 8, ARENA.h - 8),
        }
      : { x: 14 + rng() * (ARENA.w - 28), y: 10 + rng() * (ARENA.h - 20) };
    if (dist(p, DOOR) >= PARTY.doorClearance) return p;
  }
  return { x: ARENA.w * 0.6, y: ARENA.h * 0.4 };
}

/**
 * New party. The key holder lingers in the far top-right half; two 大 E 人
 * hover next to it and one loiters between the door and the room.
 */
export function createParty({ npcTotal = 10, flyers = 2, coneScale = 1 } = {}, rng = Math.random) {
  const keyAt = { x: ARENA.w * (0.72 + rng() * 0.2), y: 14 + rng() * 30 };
  const npcs = [];
  for (let id = 0; id < npcTotal; id++) {
    const isKey = id === 0;
    const point = isKey
      ? keyAt
      : id <= 2
        ? spawnPoint(rng, keyAt, 30)
        : id === 3
          ? spawnPoint(rng, { x: ARENA.w * 0.3, y: 70 }, 16)
          : spawnPoint(rng, null, 0);
    npcs.push({
      id,
      ...point,
      heading: rng() * Math.PI * 2,
      turnIn: 0.8 + rng() * 2.2,
      speed: isKey ? 0 : PARTY.npcSpeed * (0.6 + rng() * 0.6),
      phrase: SMALL_TALK[id % SMALL_TALK.length],
      lured: false,
      isKey,
    });
  }
  return {
    time: 0,
    npcs,
    player: { ...DOOR },
    target: null,
    hasKey: false,
    stress: 0,
    seenBy: [],
    flyersLeft: flyers,
    cooldownUntil: 0,
    lure: null,
    coneLength: PARTY.coneLength * coneScale,
    status: "playing",
  };
}

/** Can a flyer be thrown right now? */
export function canThrowFlyer(state) {
  return (
    state.status === "playing" &&
    state.flyersLeft > 0 &&
    state.time >= state.cooldownUntil
  );
}

/**
 * Throw flyers at `point`: a 4 s golden lure; every 大 E 人 in range rushes
 * over and stares at it (the key holder only turns to look).
 */
export function throwFlyer(state, point, rng = Math.random) {
  if (!canThrowFlyer(state)) return state;
  const at = {
    x: clamp(point.x, 6, ARENA.w - 6),
    y: clamp(point.y, 6, ARENA.h - 6),
  };
  return {
    ...state,
    flyersLeft: state.flyersLeft - 1,
    cooldownUntil: state.time + PARTY.flyerCooldown,
    lure: { ...at, until: state.time + PARTY.lureSeconds },
    npcs: state.npcs.map((npc, i) =>
      dist(npc, at) <= PARTY.lureRadius
        ? {
            ...npc,
            lured: true,
            phrase: HYPE[Math.floor(rng() * HYPE.length)] ?? HYPE[i % HYPE.length],
          }
        : npc
    ),
  };
}

function moveNpc(npc, state, dt, rng) {
  const lure = state.lure;
  if (npc.lured && lure) {
    const heading = Math.atan2(lure.y - npc.y, lure.x - npc.x);
    if (npc.isKey) return { ...npc, heading };
    // Each NPC takes its own seat on a ring around the flyer.
    const seat = (npc.id / state.npcs.length) * Math.PI * 2;
    const spot = {
      x: lure.x + Math.cos(seat) * PARTY.crowdRadius,
      y: lure.y + Math.sin(seat) * PARTY.crowdRadius,
    };
    const d = dist(npc, spot);
    const step = Math.min(d, PARTY.npcSpeed * 4 * dt);
    const dir = Math.atan2(spot.y - npc.y, spot.x - npc.x);
    const x = npc.x + Math.cos(dir) * step;
    const y = npc.y + Math.sin(dir) * step;
    // Stare at the flyer from where it now stands.
    return { ...npc, x, y, heading: Math.atan2(lure.y - y, lure.x - x) };
  }
  let { heading, turnIn } = npc;
  turnIn -= dt;
  if (turnIn <= 0) {
    // Turn around to chat with someone else.
    heading += (rng() - 0.5) * Math.PI * 1.6;
    turnIn = 1 + rng() * 2.4;
  }
  let x = npc.x + Math.cos(heading) * npc.speed * dt;
  let y = npc.y + Math.sin(heading) * npc.speed * dt;
  if (x < 8 || x > ARENA.w - 8) heading = Math.PI - heading;
  if (y < 8 || y > ARENA.h - 8) heading = -heading;
  x = clamp(x, 8, ARENA.w - 8);
  y = clamp(y, 8, ARENA.h - 8);
  return { ...npc, x, y, heading, turnIn };
}

/** Advance the party by `dt` seconds. */
export function stepParty(state, dt, rng = Math.random) {
  if (state.status !== "playing") return state;
  const time = state.time + dt;

  // Lure expires: the crowd drifts back to small talk.
  let lure = state.lure && time < state.lure.until ? state.lure : null;
  let npcs = state.npcs;
  if (state.lure && !lure)
    npcs = npcs.map(npc =>
      npc.lured
        ? { ...npc, lured: false, phrase: SMALL_TALK[npc.id % SMALL_TALK.length] }
        : npc
    );
  npcs = npcs.map(npc => moveNpc(npc, { ...state, lure, npcs }, dt, rng));

  // The assassin glides toward the pointer target.
  let player = state.player;
  if (state.target) {
    const d = dist(player, state.target);
    const step = Math.min(d, PARTY.playerSpeed * dt);
    if (d > 0.01) {
      const dir = Math.atan2(state.target.y - player.y, state.target.x - player.x);
      player = {
        x: clamp(player.x + Math.cos(dir) * step, 3, ARENA.w - 3),
        y: clamp(player.y + Math.sin(dir) * step, 3, ARENA.h - 3),
      };
    }
  }

  const seenBy = npcs
    .filter(npc => inCone(npc, player, state.coneLength))
    .map(npc => npc.id);
  const stress = clamp(
    state.stress +
      (seenBy.length
        ? PARTY.stressRise * (1 + PARTY.extraConeRise * (seenBy.length - 1)) * dt
        : -PARTY.stressFall * dt),
    0,
    100
  );

  const keyNpc = npcs.find(npc => npc.isKey);
  const hasKey =
    state.hasKey || Boolean(keyNpc && dist(player, keyNpc) <= PARTY.pickupRadius);
  const status =
    stress >= 100
      ? "lost"
      : hasKey && dist(player, DOOR) <= PARTY.doorRadius
        ? "won"
        : "playing";

  return { ...state, time, npcs, lure, player, seenBy, stress, hasKey, status };
}

/** Set where the assassin is walking to (pointer / keyboard). */
export function steerTo(state, point) {
  return {
    ...state,
    target: {
      x: clamp(point.x, 3, ARENA.w - 3),
      y: clamp(point.y, 3, ARENA.h - 3),
    },
  };
}

/** SVG path of a sight cone, for rendering. */
export function conePath(npc, length, halfAngle = PARTY.coneHalfAngle) {
  const a = npc.heading - halfAngle;
  const b = npc.heading + halfAngle;
  const p1 = { x: npc.x + Math.cos(a) * length, y: npc.y + Math.sin(a) * length };
  const p2 = { x: npc.x + Math.cos(b) * length, y: npc.y + Math.sin(b) * length };
  const f = n => n.toFixed(2);
  return `M${f(npc.x)} ${f(npc.y)} L${f(p1.x)} ${f(p1.y)} A${f(length)} ${f(length)} 0 0 1 ${f(p2.x)} ${f(p2.y)} Z`;
}

/**
 * Keyboard controls: arrows + WASD by physical key (`event.code`), so Caps
 * Lock, Shift or a non-English layout never break movement.
 */
export const MOVE_KEYS = Object.freeze({
  ArrowUp: { x: 0, y: -1 },
  KeyW: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  KeyS: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  KeyA: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  KeyD: { x: 1, y: 0 },
});

/** Physical key code for a keyboard event (falls back to `key` for old browsers). */
export function moveCode(event) {
  if (event.code && MOVE_KEYS[event.code]) return event.code;
  const k = String(event.key || "").toLowerCase();
  const byKey = { w: "KeyW", a: "KeyA", s: "KeyS", d: "KeyD" }[k];
  return byKey || (MOVE_KEYS[event.key] ? event.key : null);
}

/** Sum the held keys into one direction; opposite keys cancel out. */
export function keyDirection(held) {
  let x = 0;
  let y = 0;
  for (const code of held) {
    const d = MOVE_KEYS[code];
    if (!d) continue;
    x += d.x;
    y += d.y;
  }
  return { x: Math.sign(x), y: Math.sign(y) };
}

/**
 * Move the assassin directly by a keyboard direction for `dt` seconds.
 * Diagonals are normalised (same speed as straight), each axis is clamped on
 * its own so the assassin slides along walls instead of sticking in corners,
 * and any pointer target is dropped so keys take over instantly.
 */
export function moveBy(state, dir, dt) {
  const len = Math.hypot(dir.x, dir.y);
  if (!len || state.status !== "playing") return state;
  const step = (PARTY.keySpeed * dt) / len;
  return {
    ...state,
    target: null,
    player: {
      x: clamp(state.player.x + dir.x * step, 3, ARENA.w - 3),
      y: clamp(state.player.y + dir.y * step, 3, ARENA.h - 3),
    },
  };
}

/**
 * Where Space throws the flyer when the mouse is not being used: just past the
 * nearest 大 E 人 on the far side from the assassin, so the crowd is pulled
 * away from you instead of onto your path.
 */
export function flyerSpotFor(state) {
  const p = state.player;
  const npcs = state.npcs.filter(n => !n.lured);
  const pool = npcs.length ? npcs : state.npcs;
  if (!pool.length) return { x: ARENA.w / 2, y: ARENA.h / 2 };
  const near = pool.reduce((a, b) => (dist(a, p) <= dist(b, p) ? a : b));
  const d = dist(near, p) || 1;
  return {
    x: clamp(near.x + ((near.x - p.x) / d) * 22, 6, ARENA.w - 6),
    y: clamp(near.y + ((near.y - p.y) / d) * 22, 6, ARENA.h - 6),
  };
}
