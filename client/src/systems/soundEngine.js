/**
 * Zero-asset sound engine: every effect is synthesised with the Web Audio API,
 * so there are no files to load and no latency on first play.
 *
 * Browsers only allow audio after a user gesture, so nothing is created until
 * `unlockAudio()` runs (installAudioUnlock wires that to the first click/key).
 * Every function is a safe no-op outside a browser (tests run in node).
 */

const STORAGE_KEY = "fatesword-sound-v1";

/** Typewriter voices: base pitch, waveform and loudness per speaker. */
export const VOICES = Object.freeze({
  king: { freq: 150, type: "square", gain: 0.045 }, // low, rumbly uncle
  demon: { freq: 118, type: "sawtooth", gain: 0.035 },
  princess: { freq: 1050, type: "square", gain: 0.03 }, // shrill
  goddess: { freq: 880, type: "triangle", gain: 0.05 },
  swordsman: { freq: 330, type: "square", gain: 0.035 },
  mage: { freq: 520, type: "triangle", gain: 0.04 },
  priest: { freq: 760, type: "triangle", gain: 0.04 },
  assassin: { freq: 620, type: "sine", gain: 0.014 }, // barely audible
  narrator: { freq: 440, type: "triangle", gain: 0.03 },
});

const SPEAKER_VOICES = [
  ["國王", "king"],
  ["別西卜", "king"],
  ["魔王", "demon"],
  ["撒旦", "demon"],
  ["公主", "princess"],
  ["莉莉絲", "princess"],
  ["機率之神", "goddess"],
  ["女神", "goddess"],
  ["劍士", "swordsman"],
  ["法師", "mage"],
  ["牧師", "priest"],
  ["刺客", "assassin"],
];

/** Pick a voice from a voice id, class id or a speaker's display name. */
export function voiceFor(speaker) {
  if (!speaker) return "narrator";
  if (VOICES[speaker]) return speaker;
  const hit = SPEAKER_VOICES.find(([name]) => String(speaker).includes(name));
  return hit ? hit[1] : "narrator";
}

/**
 * Which result sting a roll deserves: 0+0 is the sad trombone, a strong total
 * (11–12, including 6+6) gets the golden chord, everything else stays quiet.
 */
export function rollSoundKind(roll) {
  const dice = roll?.dice;
  if (!Array.isArray(dice)) return "plain";
  if (dice[0] === 0 && dice[1] === 0) return "fail";
  const total = Number(roll.total ?? dice[0] + dice[1]);
  return total >= 11 ? "gold" : "plain";
}

/** Characters that should not make a typewriter blip. */
export function isSilentChar(ch) {
  return !ch || /[\s，。、！？!?…～~「」『』《》（）()·.,:：;；—\-*/]/.test(ch);
}

// ---------------------------------------------------------------------------
// Mute state (persisted) and subscribers
// ---------------------------------------------------------------------------

function storage() {
  try {
    return typeof localStorage !== "undefined" ? localStorage : null;
  } catch {
    return null;
  }
}

let muted = (() => {
  const value = storage()?.getItem(STORAGE_KEY);
  return value === "muted";
})();
const listeners = new Set();

export function isMuted() {
  return muted;
}

export function setMuted(next) {
  muted = Boolean(next);
  try {
    storage()?.setItem(STORAGE_KEY, muted ? "muted" : "on");
  } catch {}
  if (!muted) unlockAudio();
  listeners.forEach(fn => fn(muted));
}

/** Subscribe to mute changes; returns an unsubscribe function. */
export function subscribeMuted(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// ---------------------------------------------------------------------------
// Audio context
// ---------------------------------------------------------------------------

let ctx = null;
let master = null;
let noiseBuffer = null;

/** Create/resume the context. Call from a user gesture. */
export function unlockAudio() {
  if (typeof window === "undefined") return null;
  try {
    if (!ctx) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return null;
      ctx = new Context();
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume();
  } catch {
    ctx = null;
  }
  return ctx;
}

/** Unlock on the first pointer or key press. Returns a cleanup function. */
export function installAudioUnlock() {
  if (typeof window === "undefined") return () => {};
  const unlock = () => unlockAudio();
  window.addEventListener("pointerdown", unlock, { capture: true });
  window.addEventListener("keydown", unlock, { capture: true });
  return () => {
    window.removeEventListener("pointerdown", unlock, { capture: true });
    window.removeEventListener("keydown", unlock, { capture: true });
  };
}

/** The live context, or null when muted / not yet unlocked. */
function live() {
  if (muted || !ctx || ctx.state !== "running") return null;
  return ctx;
}

function noise() {
  if (noiseBuffer || !ctx) return noiseBuffer;
  const length = Math.floor(ctx.sampleRate * 0.5);
  noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  return noiseBuffer;
}

/** One oscillator note with a quick attack and exponential release. */
function tone(ac, {
  freq,
  type = "sine",
  at = 0,
  dur = 0.1,
  gain = 0.05,
  slideTo,
  attack = 0.005,
  vibrato = 0,
}) {
  const t = ac.currentTime + at;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  if (vibrato) {
    const lfo = ac.createOscillator();
    const depth = ac.createGain();
    lfo.frequency.value = 6;
    depth.gain.value = vibrato;
    lfo.connect(depth).connect(osc.frequency);
    lfo.start(t);
    lfo.stop(t + dur);
  }
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + attack);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

/** A filtered noise burst (wood knocks, card flips, dice clacks, crashes). */
function burst(ac, {
  at = 0,
  dur = 0.05,
  gain = 0.1,
  freq = 2000,
  q = 1,
  filter = "bandpass",
  sweepTo,
}) {
  const buffer = noise();
  if (!buffer) return;
  const t = ac.currentTime + at;
  const src = ac.createBufferSource();
  const bandpass = ac.createBiquadFilter();
  const amp = ac.createGain();
  src.buffer = buffer;
  bandpass.type = filter;
  bandpass.frequency.setValueAtTime(freq, t);
  if (sweepTo) bandpass.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
  bandpass.Q.value = q;
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(bandpass).connect(amp).connect(master);
  src.start(t, Math.random() * 0.3, dur + 0.02);
}

// ---------------------------------------------------------------------------
// Effects
// ---------------------------------------------------------------------------

const SFX = {
  /** Button hover: a soft wooden knock. */
  hover(ac) {
    tone(ac, { freq: 1250, type: "sine", dur: 0.035, gain: 0.025 });
    burst(ac, { dur: 0.025, gain: 0.04, freq: 2600, q: 4 });
  },
  /** Button click: a crisp playing-card flip. */
  click(ac) {
    burst(ac, { dur: 0.07, gain: 0.14, freq: 1800, sweepTo: 5200, q: 1.4 });
    tone(ac, { freq: 520, type: "triangle", dur: 0.05, gain: 0.04, at: 0.012 });
  },
  /** Dice tumbling across a table: clacks that slow down and soften. */
  dice(ac) {
    let at = 0;
    const gaps = [0.045, 0.05, 0.06, 0.07, 0.085, 0.105, 0.13, 0.16];
    gaps.forEach((gap, i) => {
      const fade = 1 - i / gaps.length;
      burst(ac, {
        at,
        dur: 0.035,
        gain: 0.16 * fade + 0.03,
        freq: 2200 + Math.random() * 1400,
        q: 6,
      });
      tone(ac, {
        at,
        freq: 280 + Math.random() * 220,
        type: "triangle",
        dur: 0.04,
        gain: 0.05 * fade + 0.01,
      });
      at += gap;
    });
  },
  /** Strong roll (11–12): a bright golden major chord with a shimmer. */
  gold(ac) {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) =>
      tone(ac, { freq, type: "triangle", at: i * 0.055, dur: 0.75, gain: 0.07 })
    );
    [2093, 2637, 3136].forEach((freq, i) =>
      tone(ac, { freq, type: "sine", at: 0.22 + i * 0.07, dur: 0.3, gain: 0.025 })
    );
  },
  /** 0+0: the sad trombone, "wah wah wah waaah". */
  fail(ac) {
    const notes = [392, 370, 349.2];
    notes.forEach((freq, i) =>
      tone(ac, { freq, type: "sawtooth", at: i * 0.3, dur: 0.27, gain: 0.05, attack: 0.03 })
    );
    tone(ac, {
      freq: 329.6,
      slideTo: 262,
      type: "sawtooth",
      at: 0.9,
      dur: 0.95,
      gain: 0.055,
      attack: 0.04,
      vibrato: 7,
    });
  },
  /** Comic sound-effect word (嘩啦!!, 拍!!): a thump plus a crash. */
  impact(ac) {
    tone(ac, { freq: 140, slideTo: 42, type: "sine", dur: 0.28, gain: 0.22 });
    burst(ac, { dur: 0.22, gain: 0.18, freq: 900, filter: "lowpass" });
    burst(ac, { at: 0.02, dur: 0.12, gain: 0.08, freq: 4200, q: 0.8 });
  },
  /** Combat hit. */
  hit(ac) {
    tone(ac, { freq: 180, slideTo: 60, type: "square", dur: 0.16, gain: 0.06 });
    burst(ac, { dur: 0.08, gain: 0.1, freq: 1200, q: 0.9 });
  },
  /** Stealth alarm: a low "lub-dub" heartbeat. */
  heartbeat(ac) {
    tone(ac, { freq: 62, slideTo: 44, type: "sine", dur: 0.13, gain: 0.32 });
    tone(ac, { freq: 56, slideTo: 40, type: "sine", at: 0.17, dur: 0.12, gain: 0.22 });
  },
  /** Spotted by a 社牛 at the party: a nervous rising "!?" gulp. */
  gulp(ac) {
    tone(ac, { freq: 520, slideTo: 980, type: "square", dur: 0.09, gain: 0.05 });
    tone(ac, { freq: 1180, type: "triangle", at: 0.1, dur: 0.07, gain: 0.05 });
    tone(ac, { freq: 300, slideTo: 180, type: "sine", at: 0.05, dur: 0.12, gain: 0.08 });
  },
  /** Flyers thrown: a paper whoosh and a cheesy "ding-dong" ad jingle. */
  flyer(ac) {
    burst(ac, { dur: 0.25, gain: 0.12, freq: 1400, sweepTo: 5200, q: 0.7 });
    [784, 659.25].forEach((freq, i) =>
      tone(ac, { freq, type: "triangle", at: 0.2 + i * 0.16, dur: 0.24, gain: 0.06 })
    );
  },
  /** 咚！Crystal dice slamming onto the shrine's magic circle: low thump + clack. */
  thud(ac) {
    tone(ac, { freq: 150, type: "sine", dur: 0.22, gain: 0.22, slideTo: 48 });
    burst(ac, { dur: 0.06, gain: 0.2, freq: 900, q: 0.8, filter: "lowpass" });
    burst(ac, { at: 0.012, dur: 0.03, gain: 0.12, freq: 3600, q: 5 });
    burst(ac, { at: 0.07, dur: 0.025, gain: 0.07, freq: 4200, q: 6 });
  },
  /** Priest trial, last 5 s: a sharp clock "tick-tock". */
  tick(ac) {
    tone(ac, { freq: 1760, type: "square", dur: 0.035, gain: 0.07 });
    burst(ac, { dur: 0.03, gain: 0.08, freq: 5200, q: 1.2 });
    tone(ac, { freq: 1320, type: "square", at: 0.16, dur: 0.03, gain: 0.05 });
  },
  /** Grade S (11–12): a full fanfare — brass stab, rising major arpeggio, sparkle tail. */
  gradeS(ac) {
    tone(ac, { freq: 130.8, slideTo: 65.4, type: "sine", dur: 0.4, gain: 0.2 });
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) =>
      tone(ac, { freq, type: "sawtooth", at: 0.04 + i * 0.06, dur: 0.5, gain: 0.03, attack: 0.01 })
    );
    [1046.5, 1318.5, 1568].forEach(freq =>
      tone(ac, { freq, type: "triangle", at: 0.36, dur: 0.9, gain: 0.05, vibrato: 4 })
    );
    [3136, 3520, 4186, 4699].forEach((freq, i) =>
      tone(ac, { freq, type: "sine", at: 0.42 + i * 0.06, dur: 0.22, gain: 0.02 })
    );
  },
  /** Grade A (9–10): a bright two-step "ding-ding!" with a little bounce. */
  gradeA(ac) {
    [659.25, 987.77].forEach((freq, i) =>
      tone(ac, { freq, type: "triangle", at: i * 0.09, dur: 0.32, gain: 0.07 })
    );
    tone(ac, { freq: 1318.5, type: "sine", at: 0.2, dur: 0.35, gain: 0.035 });
  },
  /** Grade F (0–2): a descending "bwomp" with a detuned wobble and a dull thud. */
  gradeF(ac) {
    tone(ac, { freq: 220, slideTo: 82, type: "sawtooth", dur: 0.55, gain: 0.05, attack: 0.02, vibrato: 9 });
    tone(ac, { freq: 226, slideTo: 84, type: "square", dur: 0.55, gain: 0.025, attack: 0.02 });
    burst(ac, { at: 0.05, dur: 0.18, gain: 0.12, freq: 380, filter: "lowpass" });
  },
  /** Victory / success sting. */
  win(ac) {
    [392, 523.25, 659.25, 783.99].forEach((freq, i) =>
      tone(ac, { freq, type: "square", at: i * 0.09, dur: 0.2, gain: 0.035 })
    );
  },
};

/** Play a named effect: hover, click, dice, thud, gulp, gold, fail, impact, hit, win, heartbeat, flyer, tick. */
export function playSfx(kind) {
  const ac = live();
  if (!ac || !SFX[kind]) return;
  try {
    SFX[kind](ac);
  } catch {}
}

/** Play the RollEngine grade sting: S fanfare, A ding, F bwomp; B/C stay quiet. */
export function playGradeSting(grade) {
  if (grade === "S") playSfx("gradeS");
  else if (grade === "A") playSfx("gradeA");
  else if (grade === "F") playSfx("gradeF");
}

/** Play the result sting for a finished roll (gold chord / sad trombone). */
export function playRollResult(roll) {
  const kind = rollSoundKind(roll);
  if (kind !== "plain") playSfx(kind);
}

/** One retro RPG typewriter blip in the given voice. */
export function playBlip(voice = "narrator") {
  const ac = live();
  if (!ac) return;
  const v = VOICES[voiceFor(voice)] || VOICES.narrator;
  try {
    tone(ac, {
      freq: v.freq * (0.94 + Math.random() * 0.12),
      type: v.type,
      dur: 0.045,
      gain: v.gain,
      attack: 0.003,
    });
  } catch {}
}

/**
 * Global UI sounds: a knock when the pointer enters an enabled button and a
 * card flip on click. One listener pair covers every button in the app.
 */
export function installUiSounds(root = typeof document !== "undefined" ? document : null) {
  if (!root) return () => {};
  let lastHovered = null;
  let lastHoverAt = 0;
  const target = event =>
    event.target instanceof Element
      ? event.target.closest("button:not(:disabled), [role='button']")
      : null;
  const over = event => {
    const button = target(event);
    if (!button || button === lastHovered) return;
    lastHovered = button;
    const now = Date.now();
    if (now - lastHoverAt < 60) return;
    lastHoverAt = now;
    playSfx("hover");
  };
  const out = event => {
    if (target(event) === lastHovered) lastHovered = null;
  };
  const click = event => {
    if (target(event)) playSfx("click");
  };
  root.addEventListener("pointerover", over);
  root.addEventListener("pointerout", out);
  root.addEventListener("click", click, true);
  return () => {
    root.removeEventListener("pointerover", over);
    root.removeEventListener("pointerout", out);
    root.removeEventListener("click", click, true);
  };
}
