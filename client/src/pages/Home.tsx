import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  Coins,
  Crown,
  Dice5,
  DoorOpen,
  Flame,
  Gift,
  Heart,
  Mail,
  Map,
  Moon,
  RotateCcw,
  Settings2,
  Shield,
  Skull,
  Sparkles,
  Sword,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { CLASSES, SKILLS, FUSIONS } from "../data/skills.js";
import {
  LIFT_LABEL,
  diceResult,
  ensureStarterRoll,
  rollDice,
} from "../systems/diceEngine.js";
import {
  createCombat,
  createPlayer,
  corruptPriest,
  getAvailableFusions,
  makeSkill,
  useSkill,
} from "../systems/combatEngine.js";
import {
  ASSETS,
  DiceResult,
  Die,
  Modal,
  QUALITY,
  Rules,
  SkillCard,
  SkillIcon,
  portraitFor,
} from "../components/game/GameUI";
import ShrineFlow from "../components/game/ShrineFlow";
import { MONSTER_SHEET, monsterSprite, monsterTile } from "../components/game/assets";
import { enemyTaunt } from "../data/enemyTaunts.js";
import { SkillArt } from "../components/game/SkillArt";
import SkillVfx, { SupportAura } from "../components/game/SkillVfx";
import { VFX_TIMING, planVfx, type VfxPlan } from "../systems/skillVfx.js";
import { PRIEST_TRIAL_SECONDS } from "../systems/shrineTargets.js";
import {
  clearSave,
  readSave,
  saveSummary,
  writeSave,
  type SaveData,
} from "../systems/saveGame.js";
import {
  FLOOR_LINE,
  GODDESS_LINE,
  GROWTH_FLOOR,
  formatStack,
  goddessNap,
  faceFromRoll,
  learnInto,
  withPower,
} from "../systems/skillStacking.js";
import {
  addItem,
  blindBoxSkill,
  buyItem,
  daifukuGossip,
  itemCount,
  loadedDieRoll,
  meetsMerchant,
  openShop,
  refreshShop,
  useItem as consumeItem,
  type Shop,
} from "../systems/blackMarket.js";
import {
  MERCHANT,
  MERCHANT_RULES,
  STASH_BADGES,
} from "../data/merchantItems.js";
import MerchantShop, { MerchantPrompt } from "../components/game/MerchantShop";
import {
  MAX_PITY_LAYERS,
  readPity,
  restorePity,
  recordTrialOutcome,
  resetPity,
} from "../systems/shrinePity.js";
import ComicImpact, { emitComicImpact } from "../components/game/ComicImpact";
import PrologueComic from "../components/game/PrologueComic";

const PROLOGUE_SEEN_KEY = "fatesword.prologueSeen";
import EndingComic from "../components/game/EndingComic";
import { CLASS_QUIPS } from "../data/story.js";
import { ROAD_EVENTS_BY_ID, type RoadEvent } from "../data/roadEvents.js";
import {
  applyRoadEventChoice,
  pickRoadEvent,
  roadChoiceAvailability,
  type RoadEventOutcome,
} from "../systems/roadEventEngine.js";
import {
  installAudioUnlock,
  installUiSounds,
  isMuted,
  playRollResult,
  playSfx,
  setMuted as setSoundMuted,
  subscribeMuted,
} from "../systems/soundEngine.js";
import { MangaMark, markFor } from "../components/game/ComicArt";
import TypeText from "../components/game/TypeText";
import { defeatRoast } from "../data/defeatRoasts.js";
import "../singleScreen.css";
import "../selection.css";
import "../components/game/fx.css";
import "../components/game/skillDock.css";
import "../components/game/merchant.css";
import "../desktopType.css";

const EVENT_ICONS = { book: BookOpen, bag: Gift, mail: Mail, dice: Dice5 };
const DEV_EVENT_LABELS: Record<string, string> = {
  diary: "日記",
  goblins: "伴手禮",
  pigeon: "信鴿",
  vending: "販賣機",
};
/** The 開發者測試 button is hidden for players: add ?debug=1 or tap the title 5×. */
export const DEBUG_TAPS = 5;
const DEBUG_TAP_WINDOW_MS = 1500;
export function debugFromUrl(search = typeof window === "undefined" ? "" : window.location.search) {
  return new URLSearchParams(search).get("debug") === "1";
}

const EVENTS_SEEN_KEY ="fatesword-road-events-seen-v1";
/** Draw a road event that has not appeared in the current cycle (persisted). */
function drawRoadEvent(): RoadEvent {
  let seen: string[] = [];
  try {
    seen = JSON.parse(localStorage.getItem(EVENTS_SEEN_KEY) || "[]");
  } catch {}
  const next = pickRoadEvent(seen);
  try {
    localStorage.setItem(EVENTS_SEEN_KEY, JSON.stringify(next.seen));
  } catch {}
  return next.event;
}
const CLASS_EXTRA: Record<
  string,
  { en: string; role: string; quote: string; glyph: string; stats: string }
> = {
  swordsman: {
    en: "THE SWORDSMAN",
    role: "堅韌前排",
    quote: "「答案可以猜，劍不能鈍。」",
    glyph: "♠",
    stats: "高血量 · 攻守兼備",
  },
  mage: {
    en: "THE MAGE",
    role: "元素爆發",
    quote: "「我會火球，但我怕那隻雞。」",
    glyph: "♦",
    stats: "高爆發 · 群體控制",
  },
  priest: {
    en: "THE PRIEST",
    role: "神聖續戰",
    quote: "「救贖，或許還有另一種方式。」",
    glyph: "♥",
    stats: "治癒 · 神聖傷害",
  },
  assassin: {
    en: "THE ASSASSIN",
    role: "敏捷致命",
    quote: "「能殺魔王，不能跟人聊天。」",
    glyph: "♣",
    stats: "劇毒 · 閃避反擊",
  },
};
const NODES = [
  { name: "王宮", type: "start", subtitle: "委託的開始" },
  { name: "迷霧森林", type: "battle", subtitle: "哥布林攔路打劫" },
  { name: "古老祭壇", type: "shrine", subtitle: "第一場荒謬試煉" },
  { name: "骸骨小徑", type: "battle", subtitle: "不死系加班中" },
  { name: "奇怪旅人", type: "event", subtitle: "一份不太正經的機遇" },
  { name: "月影祭壇", type: "shrine", subtitle: "命運再一次眨眼" },
  { name: "惡魔前哨", type: "battle", subtitle: "魔王城員工宿舍" },
  { name: "城門守衛", type: "elite", subtitle: "守門精英：不准打擾蜜月" },
  { name: "魔王城", type: "boss", subtitle: "拯救，還是打擾？" },
];
const FUSION_PAIRS = [
  ["slash", "fireball"],
  ["slash", "smite"],
  ["whirlwind", "backstab"],
  ["fireball", "judgment"],
  ["frost", "poison"],
  ["smite", "clones"],
];
/** Same order as the 3x2 sheet skills-fusion (row 1 left→right, then row 2). */
const FUSION_ICON_ORDER = [
  "flameblade",
  "templecross",
  "iaisatsujin",
  "chaoscannon",
  "poisonelementalarray",
  "shadowrequiem",
];
const FUSION_NAMES = [
  "烈焰魔劍",
  "聖殿十字斬",
  "居合・瞬獄殺",
  "光暗混沌炮",
  "毒爆元素陣",
  "暗影安魂曲",
];
export default function Home() {
  const [selected, setSelected] = useState("swordsman");
  const [mode, setMode] = useState<"selection" | "adventure">("selection");
  // The prologue plays on a first visit only; after it is finished or skipped
  // once, reloads go straight to the title (it can be replayed from there).
  const [prologue, setPrologue] = useState(() => {
    try {
      return globalThis.localStorage?.getItem(PROLOGUE_SEEN_KEY) !== "1";
    } catch {
      return true;
    }
  });
  const [hoveredClass, setHoveredClass] = useState<string | null>(null);
  const [quipClass, setQuipClass] = useState<string | null>(null);
  const [heroRoll, setHeroRoll] = useState(() => ({
    roll: diceResult(6, 0),
    rolling: false,
    tries: 0,
  }));
  const [rules, setRules] = useState(false);
  const [dev, setDev] = useState(false);
  const [devUnlocked, setDevUnlocked] = useState(debugFromUrl);
  const titleTaps = useRef({ count: 0, at: 0 });
  const tapTitle = () => {
    const now = Date.now();
    const taps = titleTaps.current;
    taps.count = now - taps.at < DEBUG_TAP_WINDOW_MS ? taps.count + 1 : 1;
    taps.at = now;
    if (taps.count >= DEBUG_TAPS) {
      taps.count = 0;
      setDevUnlocked(true);
    }
  };
  const [muted, setMuted] = useState(isMuted);
  const [forced, setForced] = useState<0 | 6 | 12 | null>(null);
  const [player, setPlayer] = useState<any>(null);
  const [node, setNode] = useState(0);
  const [completed, setCompleted] = useState(true);
  const [combat, setCombat] = useState<any>(null);
  const [gold, setGold] = useState(0);
  const [target, setTarget] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [impact, setImpact] = useState(false);
  // Battle VFX: the plan for the current cast, which enemy cards shake,
  // the fusion quake, and the heal / shield aura on the player card.
  const [vfx, setVfx] = useState<(VfxPlan & { key: number }) | null>(null);
  const [hitIds, setHitIds] = useState<string[]>([]);
  const [frosted, setFrosted] = useState<string[]>([]);
  const [quake, setQuake] = useState(false);
  const [aura, setAura] = useState<{ kind: "heal" | "shield"; amount: number; key: number } | null>(null);
  const arenaRef = useRef<HTMLElement | null>(null);
  const [init, setInit] = useState<{
    step: number;
    roll: any;
    skills: any[];
  } | null>(null);
  const [diceBusy, setDiceBusy] = useState(false);
  const [shrine, setShrine] = useState<string | null>(null);
  // Developer shortcut: open the shrine straight on one class's trial.
  const [shrineTarget, setShrineTarget] = useState<string | null>(null);
  const [shrineVisit, setShrineVisit] = useState(0);
  const [reward, setReward] = useState(false);
  const [rewardId, setRewardId] = useState<string | null>(null);
  const [rewardRoll, setRewardRoll] = useState<any>(null);
  const [pendingSkill, setPendingSkill] = useState<any>(null);
  // Road event on the "?" node: which event, and the result once chosen.
  const [eventId, setEventId] = useState<string | null>(null);
  const [eventOpen, setEventOpen] = useState(false);
  const [eventOutcome, setEventOutcome] = useState<RoadEventOutcome | null>(
    null
  );
  // 【黑市哥布林・阿財】: roadside prompt, the open shop and its sub-steps.
  const [merchantPrompt, setMerchantPrompt] = useState(false);
  const [shop, setShop] = useState<Shop | null>(null);
  const [merchantNote, setMerchantNote] = useState("");
  const [merchantPicking, setMerchantPicking] = useState(false);
  const [merchantPending, setMerchantPending] = useState<any>(null);
  // 魔王城 true ending comic (after the boss falls).
  const [ending, setEnding] = useState(false);
  const [fusionBook, setFusionBook] = useState(false);
  const [skillDetail, setSkillDetail] = useState<any>(null);
  const [resetConfirm, setResetConfirm] = useState(false);
  const [toast, setToast] = useState("");
  const [savedRun, setSavedRun] = useState<SaveData | null>(() => readSave());
  const [pity, setPity] = useState(() => readPity());
  // Real trial runs also change the counts; re-read whenever the panel opens.
  useEffect(() => {
    if (dev) setPity(readPity());
  }, [dev]);
  const actionRef = useRef<(id: string) => void>(() => {});
  const playerRef = useRef<any>(null);
  playerRef.current = player;
  const modalOpen = !!(
    init ||
    shrine ||
    reward ||
    rules ||
    eventOpen ||
    merchantPrompt ||
    shop ||
    ending ||
    (prologue && mode === "selection") ||
    fusionBook ||
    skillDetail ||
    resetConfirm
  );
  const spotlightClass = hoveredClass ?? quipClass;
  const heroRollTone =
    heroRoll.tries === 0 || heroRoll.rolling
      ? ""
      : heroRoll.roll.total >= 11
        ? "is-gold"
        : heroRoll.roll.dice[0] + heroRoll.roll.dice[1] === 0
          ? "is-fail"
          : "";
  const character =
    CLASSES.find((c: any) => c.id === (player?.classId || selected)) ||
    CLASSES[0];
  const fusions = player ? getAvailableFusions(player) : [];
  const active = NODES[node];

  useEffect(() => {
    if (mode !== "adventure" || !player) return;
    // Auto-save on every change; a dead or finished run clears itself.
    const kept = writeSave({
      player,
      node,
      completed,
      combat,
      gold,
      eventId,
      pity: readPity(),
    });
    setSavedRun(kept ? readSave() : null);
  }, [player, node, completed, combat, gold, eventId, mode]);
  // The 魔王城 true ending closes the run for good.
  useEffect(() => {
    if (!ending) return;
    clearSave();
    setSavedRun(null);
  }, [ending]);
  // Web Audio: unlock on the first gesture, global button hover/click sounds,
  // and keep the header toggle in sync with the engine's (persisted) mute flag.
  useEffect(() => {
    const cleanups = [
      installAudioUnlock(),
      installUiSounds(),
      subscribeMuted(setMuted),
    ];
    return () => cleanups.forEach(fn => fn());
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3400);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if (modalOpen || busy || e.target instanceof HTMLInputElement) return;
      const n = Number(e.key) - 1;
      if (n >= 0 && n < 4 && player?.skills[n])
        actionRef.current(player.skills[n].id);
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [modalOpen, dev, busy, player]);
  /** Button clicks/hovers are global (installUiSounds); this is for game events. */
  function play(kind: "click" | "dice" | "hit" | "win" = "click") {
    if (kind !== "click") playSfx(kind);
  }
  function toggleMute() {
    setSoundMuted(!muted);
  }
  /** The class-select hero dice: a free roll for fun, with full sound + FX. */
  function rollHeroDice() {
    if (heroRoll.rolling) return;
    play("dice");
    const roll = rollDice(forced);
    setHeroRoll(h => ({ ...h, rolling: true }));
    window.setTimeout(() => {
      setHeroRoll(h => ({ roll, rolling: false, tries: h.tries + 1 }));
      if (roll.dice[0] === 0 && roll.dice[1] === 0) emitComicImpact("手滑大失敗!!");
      else if (roll.dice[0] === 6 && roll.dice[1] === 6) emitComicImpact("神明偏愛!!");
      else playRollResult(roll);
    }, 760);
  }
  function begin() {
    play();
    setInit({ step: 0, roll: null, skills: [] });
  }
  function rollInitial() {
    if (!init || diceBusy) return;
    play("dice");
    setDiceBusy(true);
    // 開局保底: if the first starter came out weak, this one is at least normal.
    const r = ensureStarterRoll(
      init.skills.map((sk: any) => sk.quality),
      rollDice(forced)
    );
    setInit({ ...init, roll: r });
    if (r.lifted)
      setTimeout(() => {
        emitComicImpact(`✨ ${LIFT_LABEL}!!`);
        setToast(`✨ ${LIFT_LABEL}：第二招保底升到 6 點「一般」！`);
      }, 850);
    setTimeout(() => setDiceBusy(false), 850);
  }
  function acceptInitial() {
    if (!init?.roll || diceBusy) return;
    const cls = CLASSES.find((c: any) => c.id === selected)!;
    const skills = [
      ...init.skills,
      makeSkill(cls.skills[init.step], init.roll),
    ];
    if (init.step === 0) setInit({ step: 1, roll: null, skills });
    else {
      // 開始新冒險: the old run's save goes away.
      clearSave();
      setSavedRun(null);
      const p = createPlayer(selected, skills);
      setPlayer(p);
      setCombat(null);
      setNode(0);
      setCompleted(true);
      setGold(0);
      setInit(null);
      setMode("adventure");
      setToast("冒險開始。命運不保證售後服務。");
    }
  }
  function resume() {
    const s = readSave();
    if (!s) {
      setSavedRun(null);
      return;
    }
    if (s.pity) setPity(restorePity(s.pity));
    setPrologue(false);
    setPlayer(s.player);
    setSelected(s.player.classId);
    setNode(s.node);
    setCompleted(s.completed);
    setCombat(s.combat);
    setGold(s.gold);
    setMode("adventure");
    setEventId(s.eventId ?? null);
    if (!s.completed && NODES[s.node].type === "shrine") {
      setShrineTarget(null);
      setShrine(s.player.classId);
    }
    if (!s.completed && NODES[s.node].type === "event")
      openRoadEvent(
        s.eventId && ROAD_EVENTS_BY_ID[s.eventId] ? s.eventId : drawRoadEvent().id
      );
  }
  function openRoadEvent(id: string) {
    setEventId(id);
    setEventOutcome(null);
    setEventOpen(true);
  }
  function chooseRoadEvent(choiceId: string) {
    if (!eventId || eventOutcome || !player) return;
    // 【灌鉛的幸運六面骰】: the event's double roll comes up 11 or 12.
    let leadDieUsed = false;
    const leadDie = itemCount(player.items, "loadedDie") > 0;
    const outcome = applyRoadEventChoice(player, eventId, choiceId, {
      roll: () => {
        if (leadDie && !leadDieUsed) {
          leadDieUsed = true;
          return loadedDieRoll();
        }
        return rollDice(forced);
      },
    });
    if (outcome.disabled) {
      setToast(outcome.message);
      return;
    }
    play(outcome.roll ? "dice" : "click");
    if (leadDieUsed) {
      outcome.player = {
        ...outcome.player,
        items: consumeItem(outcome.player.items ?? player.items, "loadedDie"),
      };
      emitComicImpact("🎲 灌鉛骰子發威!!");
    }
    if (outcome.floored) {
      emitComicImpact(`保底 +${GROWTH_FLOOR} 威力!!`);
      setToast(`🛡️ ${FLOOR_LINE}`);
    }
    setPlayer(outcome.player);
    setEventOutcome(outcome);
    // The node is done as soon as a choice lands, so a reload can't re-pick.
    setCompleted(true);
  }
  function replaceFromEvent(index: number | null) {
    if (index != null && eventOutcome?.newSkill) {
      learn({ ...eventOutcome.newSkill, replaceIndex: index });
      setToast(`「${SKILLS[eventOutcome.newSkill.id]?.name}」已裝備。`);
    } else if (eventOutcome?.newSkill) {
      setToast(`放棄了「${SKILLS[eventOutcome.newSkill.id]?.name}」。`);
    }
    // The choice is made; the outcome text ("技能欄已滿…") would be stale.
    closeRoadEvent();
  }
  function closeRoadEvent() {
    setEventOpen(false);
    setEventOutcome(null);
    // The 「奇怪旅人」 node always has the merchant waiting after its event.
    if (eventOpen && NODES[node]?.name === "奇怪旅人") setTimeout(openMerchant, 250);
  }

  // ---------------- 【黑市哥布林・阿財】 ----------------
  function openMerchant() {
    setMerchantPrompt(false);
    setMerchantNote("");
    setMerchantPicking(false);
    setMerchantPending(null);
    setShop(openShop());
    playSfx("gold");
  }
  function leaveMerchant() {
    // Once you walk away the goblin vanishes with his backpack.
    setShop(null);
    setMerchantPrompt(false);
    setMerchantPicking(false);
    setMerchantPending(null);
    setToast(MERCHANT.byeLine);
  }
  function refreshMerchant() {
    if (!shop) return;
    const next = refreshShop(shop, gold);
    if (next.shop === shop) return;
    setShop(next.shop);
    setGold(next.gold);
    setMerchantNote("新貨上架！這批是剛從魔王城後門搬出來的。");
    play("dice");
  }
  /** Use up a held item: trial perks spend every stack, others one. */
  function useHeldItem(key: string) {
    const all = key === "flyerBonus" || key === "bananaPeel";
    setPlayer((p: any) => {
      let items = p.items || {};
      do items = consumeItem(items, key);
      while (all && itemCount(items, key) > 0);
      return { ...p, items };
    });
  }
  function buyMerchant(id: string) {
    if (!shop) return;
    // The copy scroll is paid once a skill is picked.
    if (id === "copyScroll") {
      if (buyItem(shop, id, gold)) setMerchantPicking(true);
      return;
    }
    const sale = buyItem(shop, id, gold);
    if (!sale) return;
    setShop(sale.shop);
    setGold(sale.gold);
    playSfx("gold");
    const item = sale.item;
    if (item.kind === "stash" && item.stashKey) {
      const key = item.stashKey;
      setPlayer((p: any) => ({ ...p, items: addItem(p.items, key) }));
      playerRef.current = {
        ...playerRef.current,
        items: addItem(playerRef.current.items, key),
      };
      setMerchantNote(`【${item.name}】收進背包了。噓～用的時候自然會生效。`);
      return;
    }
    if (id === "daifuku") {
      const gossip = daifukuGossip();
      setPlayer((p: any) => ({
        ...p,
        hp: Math.min(p.maxHp, p.hp + MERCHANT_RULES.daifukuHeal),
      }));
      setMerchantNote(`🍓 回復 ${MERCHANT_RULES.daifukuHeal} HP！八卦：「${gossip}」`);
      emitComicImpact("草莓大福好好吃!!");
      return;
    }
    if (id === "blindBox") {
      const box = blindBoxSkill(playerRef.current);
      const skill = makeSkill(box.id, box.roll, 1);
      const name = SKILLS[box.id]?.name;
      const line = box.fusionName
        ? `🎁 開出【${name}】！湊齊了，解鎖融合技【${box.fusionName}】！`
        : `🎁 融合技都解鎖了，改送強效【${name}】！`;
      setMerchantNote(line);
      const owned = playerRef.current.skills.some((s: any) => s.id === box.id);
      if (!owned && playerRef.current.skills.length >= 4) {
        setMerchantPending(skill);
        return;
      }
      learn(skill);
      emitComicImpact(box.fusionName ? "融合解鎖!!" : "強效到手!!");
    }
  }
  function pickCopyScroll(index: number) {
    if (!shop) return;
    const sale = buyItem(shop, "copyScroll", gold);
    const target = playerRef.current.skills[index];
    if (!sale || !target) return;
    setShop(sale.shop);
    setGold(sale.gold);
    setMerchantPicking(false);
    // A copy of the same skill with a fresh roll, stacked right away.
    const copy = makeSkill(target.id, rollDice(forced), target.permanentMultiplier || 1);
    const result = learn({ ...copy, replaceIndex: index });
    if (result)
      setMerchantNote(
        `📜 【${SKILLS[target.id]?.name}】複製成功！Lv.${result.skill.level}${result.nap ? `（💤×${result.nap}）` : ""}`
      );
  }
  function replaceFromMerchant(index: number) {
    if (!merchantPending) return;
    learn({ ...merchantPending, replaceIndex: index });
    setMerchantPending(null);
  }
  function advance() {
    if (!completed || node >= 8 || player.hp <= 0) return;
    play();
    const next = node + 1;
    setNode(next);
    setCompleted(false);
    setCombat(null);
    const type = NODES[next].type;
    if (["battle", "elite", "boss"].includes(type)) {
      const c = createCombat(player, next);
      setCombat(c);
      setPlayer(c.player);
      setTarget(c.enemies[0]?.id);
    } else if (type === "shrine") {
      setShrineTarget(null);
      setShrine(player.classId);
    } else {
      openRoadEvent(drawRoadEvent().id);
    }
  }
  function act(id: string) {
    if (!combat || combat.phase !== "player" || busy || modalOpen) return;
    const skill = player.skills.find((s: any) => s.id === id);
    if (
      skill?.cooldownLeft > 0 ||
      (player.evil && SKILLS[id]?.tags?.includes("神聖"))
    )
      return;
    setBusy(true);
    const aim = target || combat.enemies.find((e: any) => e.hp > 0)?.id;
    const next = useSkill(combat, id, aim, forced ?? undefined);
    // VFX: projectile / beam → hit (shake + comic word) → state lands.
    const plan = planVfx(combat, next, id, aim);
    const key = Date.now();
    const fusionCast = !!plan.fusion;
    const hitAt = fusionCast ? VFX_TIMING.fusionHitAt : VFX_TIMING.hitAt;
    const done = fusionCast ? VFX_TIMING.fusionDone : VFX_TIMING.done;
    setVfx({ ...plan, key });
    play(fusionCast ? "hit" : "click");
    if (!fusionCast) setImpact(true);
    if (plan.support)
      setAura({
        kind: plan.support,
        amount: plan.support === "heal" ? plan.heal : plan.shield,
        key,
      });
    setTimeout(() => {
      if (plan.hits.length) play("hit");
      setHitIds(plan.hits.map(h => h.id));
      if (plan.kind === "ice") setFrosted(plan.hits.map(h => h.id));
      if (fusionCast) setQuake(true);
    }, hitAt);
    setTimeout(() => {
      setHitIds([]);
      setQuake(false);
    }, hitAt + VFX_TIMING.shake + 120);
    setTimeout(() => setFrosted([]), hitAt + 900);
    setTimeout(() => {
      setVfx(v => (v?.key === key ? null : v));
      setAura(a => (a?.key === key ? null : a));
    }, hitAt + 1100);
    setTimeout(() => {
      setCombat(next);
      setPlayer(next.player);
      setImpact(false);
      setBusy(false);
      if (next.phase === "won") play("win");
      if (next.phase === "won" && node === 8) setTimeout(() => setEnding(true), 900);
      (next.comicEvents || []).forEach((text: string) => emitComicImpact(text));
    }, done);
  }
  actionRef.current = act;
  function openReward() {
    setReward(true);
    setRewardId(null);
    setRewardRoll(null);
  }
  function rollReward(id: string) {
    setRewardId(id);
    setDiceBusy(true);
    setRewardRoll(rollDice(forced));
    play("dice");
    setTimeout(() => setDiceBusy(false), 850);
  }
  /**
   * Put a skill into the bar. A copy of a skill already carried stacks onto it
   * (Lv+1, values add up); the goddess may doze off and multiply instead.
   * Rolled here, outside the state updater, so StrictMode can't roll twice.
   */
  function learn(skill: any, forceNap: 2 | 3 | null = null) {
    const current = playerRef.current;
    const stacking =
      !!current?.skills?.some((s: any) => s.id === skill.id) &&
      (skill.replaceIndex == null ||
        current.skills[skill.replaceIndex]?.id === skill.id);
    const pill = itemCount(current?.items, "sleepPill") > 0;
    const nap =
      forceNap ?? (stacking || pill ? goddessNap(Math.random, { forced: pill }) : null);
    const { skills, result } = learnInto(current.skills, skill, nap);
    const next = {
      ...current,
      skills,
      items: nap && pill ? consumeItem(current.items, "sleepPill") : current.items,
      pendingSkills: (current.pendingSkills || []).filter(
        (gift: any) => gift.id !== skill.id
      ),
    };
    playerRef.current = next;
    setPlayer(next);
    if (nap && result) {
      // ComicImpact plays the gold chord for 女神睡著 lines.
      setTimeout(() => emitComicImpact(`💤 ${GODDESS_LINE(nap)}`), 120);
      setToast(
        `💤 機率女神睡著了！【${SKILLS[skill.id]?.name}】${formatStack(skill.id, result.before)} ➔ ${formatStack(skill.id, result.after)}（×${nap}）`
      );
    } else if (result?.floored) {
      emitComicImpact(`保底 +${GROWTH_FLOOR} 威力!!`);
      setToast(
        `🛡️ ${FLOOR_LINE}【${SKILLS[skill.id]?.name}】Lv.${result.skill.level}：${formatStack(skill.id, result.before)} ➔ ${formatStack(skill.id, result.after)}`
      );
    } else if (result) {
      emitComicImpact(`技能疊加 Lv.${result.skill.level}!!`);
      setToast(
        `⬆️ 【${SKILLS[skill.id]?.name}】疊加強化 Lv.${result.skill.level}：${formatStack(skill.id, result.before)} ➔ ${formatStack(skill.id, result.after)}`
      );
    }
    return result;
  }
  function finishReward() {
    setPlayer((p: any) => ({ ...p, hp: Math.min(p.maxHp, p.hp + 15) }));
    setGold(g => g + (node === 7 ? 60 : 30));
    setReward(false);
    setPendingSkill(null);
    setCompleted(true);
    setToast("戰利品已收下，恢復 15 HP。");
    // 35% after a normal / elite win (never after the boss).
    if (["battle", "elite"].includes(NODES[node]?.type) && meetsMerchant())
      setTimeout(() => setMerchantPrompt(true), 350);
  }
  function takeReward() {
    const old = player.skills.find((s: any) => s.id === rewardId);
    const skill = makeSkill(
      rewardId!,
      rewardRoll,
      old?.permanentMultiplier || 1
    );
    if (!old && player.skills.length >= 4) {
      setPendingSkill(skill);
      return;
    }
    learn(skill);
    finishReward();
  }
  function finishShrine() {
    setShrine(null);
    setCompleted(true);
  }
  function damagePlayer(n: number) {
    setPlayer((p: any) => ({ ...p, hp: Math.max(0, p.hp - n) }));
  }
  function blacken(rolls: any[]) {
    setPlayer((p: any) => corruptPriest(p, rolls));
    setToast("邪惡力量入體：神聖的工作證已被停用。");
  }
  /** Developer panel: open the shrine (optionally straight on one class's trial). */
  function devShrine(target: string | null) {
    let p = player;
    if (!p) {
      const c = CLASSES.find((c: any) => c.id === selected)!;
      p = createPlayer(
        selected,
        c.skills.slice(0, 2).map((s: string) => makeSkill(s, rollDice(forced)))
      );
      setPlayer(p);
    }
    setMode("adventure");
    setPrologue(false);
    setCombat(null);
    setCompleted(true);
    setReward(false);
    closeRoadEvent();
    setShrineTarget(target);
    setShrineVisit(v => v + 1);
    setShrine(p.classId);
    setDev(false);
  }
  /** Developer panel: jump to the "?" node with a given (or random) event. */
  function triggerRoadEvent(id?: string) {
    let p = player;
    if (!p) {
      const c = CLASSES.find((c: any) => c.id === selected)!;
      p = createPlayer(
        selected,
        c.skills.slice(0, 2).map((s: string) => makeSkill(s, rollDice(forced)))
      );
      setPlayer(p);
    }
    const eventNode = NODES.findIndex(n => n.type === "event");
    setMode("adventure");
    setPrologue(false);
    setCombat(null);
    setShrine(null);
    setReward(false);
    setNode(eventNode);
    setCompleted(false);
    setDev(false);
    openRoadEvent(id ?? drawRoadEvent().id);
  }
  function switchClass(id: string, teleport = false) {
    setSelected(id);
    if (mode === "adventure" || teleport) {
      const c = CLASSES.find((c: any) => c.id === id)!;
      const p = createPlayer(
        id,
        c.skills.slice(0, 2).map((s: string) => makeSkill(s, rollDice(forced)))
      );
      setPlayer(p);
      setMode("adventure");
      setCombat(null);
      setCompleted(true);
      setReward(false);
      closeRoadEvent();
      if (teleport) setShrine(id);
      else setShrine(null);
    }
    setToast(`測試職業：${CLASSES.find((c: any) => c.id === id)?.name}`);
  }
  function forcePair(value: 0 | 6 | 12) {
    setForced(value);
    if (player) {
      const next = {
        ...player,
        // Dev: force the faces, but keep Lv / bonus / goddess marks.
        skills: player.skills.map((s: any) =>
          withPower({ ...s, ...faceFromRoll(s.id, rollDice(value), s) })
        ),
      };
      setPlayer(next);
      if (combat) setCombat({ ...combat, player: next });
    }
    setToast(
      `強制對子 ${value / 2}-${value / 2}${player ? "，已套用至裝備技能" : "，下次擲骰生效"}`
    );
  }
  function forceSkills(pair: string[]) {
    const p = player || createPlayer(selected, []);
    const next = {
      ...p,
      skills: pair.map(id => makeSkill(id, rollDice(forced))),
    };
    setPlayer(next);
    setMode("adventure");
    setCombat(createCombat(next, 1));
    setNode(1);
    setCompleted(false);
    setDev(false);
  }
  /** Dev: jump straight into a battle node (e.g. 6 小惡魔, 7 精英, 8 魔王城). */
  function devBattle(at: number) {
    const base = playerRef.current ?? createPlayer(selected || "swordsman");
    const c = createCombat(base, at);
    setPlayer(c.player);
    setCombat(c);
    setMode("adventure");
    setNode(at);
    setCompleted(false);
    setShrine(null);
    setReward(false);
    setShop(null);
    setMerchantPrompt(false);
    setEventOpen(false);
    setDev(false);
  }
  /** Dev: jump to 魔王城 with the boss already beaten and play the ending. */
  function devEnding() {
    const base = playerRef.current ?? createPlayer(selected || "swordsman");
    const c = createCombat(base, 8);
    setPlayer(c.player);
    setCombat({
      ...c,
      phase: "won",
      enemies: c.enemies.map((e: any) => ({ ...e, hp: 0 })),
    });
    setMode("adventure");
    setNode(8);
    setCompleted(true);
    setShrine(null);
    setReward(false);
    setShop(null);
    setMerchantPrompt(false);
    setEventOpen(false);
    setDev(false);
    setEnding(true);
  }
  function reset() {
    setMode("selection");
    setPlayer(null);
    setCombat(null);
    setNode(0);
    setCompleted(true);
    setGold(0);
    setShrine(null);
    setReward(false);
    closeRoadEvent();
    setResetConfirm(false);
    setEnding(false);
    clearSave();
    setSavedRun(null);
  }
  /** Defeat: start over with the same class (re-roll its two starter skills). */
  function retrySameClass() {
    const cls = player?.classId ?? selected;
    reset();
    setSelected(cls);
    begin();
  }
  const isLocked = (s: any) =>
    player?.evil && SKILLS[s.id]?.tags?.some((t: string) => t.includes("神聖"));

  return (
    <div
      className={`fate-app single-screen ${mode}`}
      data-testid="single-screen"
    >
      <header className="topbar" data-layout-region="hud">
        <a
          className="brand"
          href="#"
          onClick={e => {
            e.preventDefault();
            tapTitle();
            if (mode === "adventure") setResetConfirm(true);
          }}
        >
          <span className="brand-mark">
            <Sword size={23} />
            <Dice5 size={14} />
          </span>
          <span>
            機率之劍與魔法<small>SWORD, SORCERY & A LITTLE BAD LUCK</small>
          </span>
        </a>

        {player && mode === "adventure" && (
          <section className="player-status" aria-label="角色即時狀態">
            {aura && <SupportAura key={aura.key} kind={aura.kind} amount={aura.amount} />}
            <img src={portraitFor(player)} alt={player.name} />
            <div className="status-name">
              <small>冒險者</small>
              <h3>{player.name}</h3>
              {player.evil && <span className="evil-tag">暗黑覺醒</span>}
            </div>
            <div className="health-area">
              <div>
                <span>
                  <Heart size={13} /> HP
                </span>
                <b data-testid="hud-hp">
                  {player.hp}/{player.maxHp}
                </b>
              </div>
              <div
                className="health-track"
                role="progressbar"
                aria-label="生命值"
                aria-valuenow={player.hp}
                aria-valuemin={0}
                aria-valuemax={player.maxHp}
              >
                <i style={{ width: `${(player.hp / player.maxHp) * 100}%` }} />
              </div>
            </div>
            <div className="shield-stat">
              <Shield size={17} />
              <strong>{player.shield || 0}</strong>
              <small>護盾</small>
            </div>
            <div className="attack-stat">
              <Sword size={16} />
              <strong>
                +
                {Math.round(
                  ((player.attackBonus || 0) +
                    (player.battleAttackBonus || 0)) *
                    100
                )}
                %
                {player.flatAttackBonus > 0 &&
                  ` / +${Math.round(player.flatAttackBonus)}`}
              </strong>
              <small>攻擊加成</small>
            </div>
            <div className="progress-stat">
              <Map size={16} />
              <strong>{node + 1}/9</strong>
              <small>{active.name}</small>
            </div>
            <div className="gold-stat">
              <Coins size={16} />
              <strong>{gold}</strong>
              <small>金幣</small>
            </div>
            {STASH_BADGES.some(b => itemCount(player.items, b.key) > 0) && (
              <div className="item-badges" aria-label="持有的黑市道具">
                {STASH_BADGES.filter(b => itemCount(player.items, b.key) > 0).map(b => (
                  <span
                    key={b.key}
                    className="item-badge"
                    data-item-badge={b.key}
                    title={`【${b.name}】×${itemCount(player.items, b.key)}`}
                  >
                    {b.icon}
                    {itemCount(player.items, b.key) > 1 && (
                      <small>×{itemCount(player.items, b.key)}</small>
                    )}
                  </span>
                ))}
              </div>
            )}
          </section>
        )}
        <nav>
          <span className="version-tag">AMERIME · v0.3</span>
          <button className="nav-button" onClick={() => setRules(true)}>
            <BookOpen size={16} />
            <span>冒險指南</span>
          </button>
          {mode === "selection" && !player && (
            <button
              className="nav-button replay-prologue"
              onClick={() => setPrologue(true)}
              data-testid="replay-prologue"
            >
              <span>🎬 重看序章</span>
            </button>
          )}
          <button
            className="icon-button"
            onClick={toggleMute}
            aria-label={muted ? "開啟音效" : "關閉音效"}
            title={muted ? "開啟音效" : "關閉音效"}
          >
            {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
          </button>
          {devUnlocked && (
            <button
              className={`test-button ${dev ? "active" : ""}`}
              onClick={() => setDev(!dev)}
              aria-label="開發者測試"
              aria-expanded={dev}
              aria-controls="developer-drawer"
            >
              <Settings2 size={14} />
              <span>開發者測試</span>
            </button>
          )}
          {player && (
            <button
              className="icon-button"
              onClick={() => setResetConfirm(true)}
              aria-label="重新冒險"
              title="重新冒險"
            >
              <RotateCcw size={16} />
            </button>
          )}
        </nav>
      </header>
      {dev && (
        <aside
          className="developer-panel"
          id="developer-drawer"
          aria-label="開發者測試面板"
        >
          <div className="panel-title">
            <span>開發者測試面板</span>
            <button
              className="icon-button"
              onClick={() => setDev(false)}
              aria-label="收合測試面板"
            >
              <X size={16} />
            </button>
          </div>
          <label>切換職業</label>
          <div className="dev-buttons">
            {CLASSES.map((c: any) => (
              <button key={c.id} onClick={() => switchClass(c.id)}>
                {c.name}
              </button>
            ))}
          </div>
          <label>直接進入祭壇</label>
          <div className="dev-buttons">
            {CLASSES.map((c: any) => (
              <button
                key={c.id}
                onClick={() => devShrine(c.id)}
              >
                {c.name}試煉{c.id === "priest" ? `（${PRIEST_TRIAL_SECONDS} 秒）` : ""}
              </button>
            ))}
            <button onClick={() => devShrine(null)}>祭壇：選擇偷學職業</button>
          </div>
          <label>
            試煉保底（法師 {Math.min(MAX_PITY_LAYERS, pity.mageShrineFailCount)}{" "}
            層 · 刺客{" "}
            {Math.min(MAX_PITY_LAYERS, pity.assassinShrineFailCount)} 層，上限{" "}
            {MAX_PITY_LAYERS}）
          </label>
          <div className="dev-buttons">
            <button
              onClick={() => {
                const next = recordTrialOutcome("mage", false);
                setPity(next);
                setToast(
                  `模擬法師試煉失敗 1 次：保底 ${Math.min(MAX_PITY_LAYERS, next.mageShrineFailCount)} 層（下次開始試煉時生效）`
                );
              }}
            >
              模擬法師失敗 +1
            </button>
            <button
              onClick={() => {
                const next = recordTrialOutcome("assassin", false);
                setPity(next);
                setToast(
                  `模擬刺客試煉失敗 1 次：保底 ${Math.min(MAX_PITY_LAYERS, next.assassinShrineFailCount)} 層（下次開始試煉時生效）`
                );
              }}
            >
              模擬刺客失敗 +1
            </button>
            <button
              onClick={() => {
                setPity(resetPity());
                setToast("試煉保底已歸零");
              }}
            >
              保底歸零
            </button>
          </div>
          <label>技能疊加與黑市</label>
          <div className="dev-buttons">
            <button
              onClick={() => {
                const first = playerRef.current?.skills?.[0];
                if (!first) return;
                const copy = makeSkill(first.id, rollDice(forced), first.permanentMultiplier || 1);
                learn({ ...copy, replaceIndex: 0 }, 2);
              }}
            >
              💤 模擬疊加並觸發女神睡著乘法 (×2)
            </button>
            <button
              onClick={() => {
                setDev(false);
                openMerchant();
              }}
            >
              💰 立即召喚旅行商人
            </button>
            <button onClick={() => setGold(g => g + 100)}>金幣 +100</button>
            <button
              data-testid="dev-add-blood-die"
              onClick={() => {
                setPlayer((p: any) => (p ? { ...p, items: addItem(p.items, "bloodDie") } : p));
                if (playerRef.current)
                  playerRef.current = {
                    ...playerRef.current,
                    items: addItem(playerRef.current.items, "bloodDie"),
                  };
              }}
            >
              🩸 +1 黑市灌鉛骰
            </button>
          </div>
          <label>結局</label>
          <div className="dev-buttons">
            <button onClick={devEnding}>👑 直接跳轉魔王城結局測試</button>
            <button onClick={() => devBattle(6)}>😈 雙小惡魔戰</button>
            <button onClick={() => devBattle(7)}>🛡 城門精英戰</button>
            <button onClick={() => devBattle(8)}>⚔ 魔王城守衛戰</button>
            <button
              onClick={() => {
                const base = playerRef.current ?? createPlayer(selected || "swordsman");
                const c = createCombat(base, 3);
                const dead = { ...c.player, hp: 0 };
                setPlayer(dead);
                setCombat({ ...c, player: dead, phase: "lost" });
                setMode("adventure");
                setNode(3);
                setCompleted(false);
                setDev(false);
              }}
            >
              💀 模擬戰敗
            </button>
          </div>
          <label>路邊搞笑事件（跳到「?」節點）</label>
          <div className="dev-buttons">
            <button onClick={() => triggerRoadEvent()}>隨機事件</button>
            {Object.values(ROAD_EVENTS_BY_ID).map(ev => (
              <button
                key={ev.id}
                title={ev.title}
                onClick={() => triggerRoadEvent(ev.id)}
              >
                {DEV_EVENT_LABELS[ev.id] ?? ev.id}
              </button>
            ))}
          </div>
          <label>強制對子（持續生效，立即更新裝備技能）</label>
          <div className="dev-buttons">
            <button
              className={forced === null ? "active" : ""}
              onClick={() => setForced(null)}
            >
              正常隨機
            </button>
            <button
              className={forced === 0 ? "active" : ""}
              onClick={() => forcePair(0)}
            >
              0-0 · 丟生雞蛋
            </button>
            <button
              className={forced === 6 ? "active" : ""}
              onClick={() => forcePair(6)}
            >
              3-3 · 雙倍施法
            </button>
            <button
              className={forced === 12 ? "active" : ""}
              onClick={() => forcePair(12)}
            >
              6-6 · 神明偏愛
            </button>
          </div>
          {player && (
            <button
              className="dev-wide"
              onClick={() => {
                const next = {
                  ...player,
                  skills: player.skills.map((s: any) =>
                    withPower({ ...s, ...faceFromRoll(s.id, rollDice(forced), s) })
                  ),
                };
                setPlayer(next);
                if (combat) setCombat({ ...combat, player: next });
                setToast("已重擲所有技能品質");
              }}
            >
              重擲已裝備技能
            </button>
          )}
          <label>融合技測試場景</label>
          <div className="dev-buttons">
            {FUSION_PAIRS.map((p, i) => (
              <button key={i} onClick={() => forceSkills(p)}>
                {FUSION_NAMES[i]}
              </button>
            ))}
          </div>
          <p>測試會覆蓋目前冒險。第 11 次祭壇擲骰仍會強制退出。</p>
        </aside>
      )}
      {mode === "selection" ? (
        <main className="selection-page">
          <section
            className="hero"
            style={{ backgroundImage: `url(${ASSETS.castle})` }}
          >
            <div className="hero-shade" />
            <div className="hero-content">
              <h1 onClick={tapTitle}>
                機率之劍<span>與魔法</span>
              </h1>
              <h2>
                拯救<span className="aside-title">（或搶回？）</span>美男子國王
              </h2>
            </div>
            {/* Centre-stage dice: click to tempt fate (pure fun, no effect). */}
            <button
              type="button"
              className={`hero-dice ${heroRoll.rolling ? "is-rolling" : ""} ${heroRollTone}`}
              onClick={rollHeroDice}
              aria-label="擲一次試試手氣"
              title="擲一次試試手氣"
            >
              <span className="hero-dice-pair">
                <Die value={heroRoll.roll.dice[0]} rolling={heroRoll.rolling} large />
                <Die value={heroRoll.roll.dice[1]} rolling={heroRoll.rolling} large />
              </span>
              <span className="hero-dice-caption">
                {heroRoll.rolling
                  ? "命運計算中…"
                  : heroRoll.tries === 0
                    ? "LET FATE DECIDE"
                    : `總和 ${heroRoll.roll.total}`}
              </span>
            </button>
          </section>
          <section className="class-section">
            <div className="section-heading">
              <h2>
                <span className="heading-diamond">◇</span> 選擇你的冒險者
              </h2>
            </div>
            <div
              className={`class-grid ${spotlightClass ? "has-spotlight" : ""}`}
            >
              {CLASSES.map((c: any) => {
                const e = CLASS_EXTRA[c.id];
                const quip = CLASS_QUIPS[c.id];
                const spotlit = spotlightClass === c.id;
                const mark = markFor(quip?.mood);
                return (
                  <button
                    className={`class-card ${c.id} ${selected === c.id ? "selected" : ""} ${spotlit ? "is-spotlit" : ""}`}
                    key={c.id}
                    onClick={() => {
                      setSelected(c.id);
                      setQuipClass(c.id);
                    }}
                    onMouseEnter={() => setHoveredClass(c.id)}
                    onMouseLeave={() => setHoveredClass(null)}
                    onFocus={() => setHoveredClass(c.id)}
                    onBlur={() => setHoveredClass(null)}
                    aria-pressed={selected === c.id}
                  >
                    {/* Card-level overlay: the portrait strip can be only
                        ~60px tall on short windows, too small for the text. */}
                    {spotlit && quip && (
                      <span
                        className="class-quip"
                        role="status"
                        key={`quip-${c.id}`}
                      >
                        <b>
                          {mark && <MangaMark kind={mark} label={quip.mood} />}{" "}
                          {quip.tone}
                        </b>
                        <TypeText text={quip.line} voice={c.id} speed={26} />
                      </span>
                    )}
                    <div className="class-art">
                      <img
                        src={ASSETS[c.id as keyof typeof ASSETS]}
                        alt={`${c.name}角色插畫`}
                      />
                      {spotlit && mark && (
                        <MangaMark kind={mark} className="class-mood-mark" />
                      )}
                      <span className="card-suit">{e.glyph}</span>
                      <span className="class-role">{e.role}</span>
                      <span className="selection-check">
                        {selected === c.id ? <Check size={14} /> : null}
                      </span>
                    </div>
                    <div className="class-info">
                      <div className="class-title">
                        <h3>{c.name}</h3>
                        <span className="hp-label">
                          <Heart size={12} fill="currentColor" />
                          {c.hp}
                          <small> HP</small>
                        </span>
                      </div>
                      <div className="starter-skills">
                        {c.skills.slice(0, 2).map((id: string) => (
                          <span key={id}>
                            <SkillIcon name={SKILLS[id]?.icon} size={13} />
                            {SKILLS[id]?.name}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="class-select-label">
                      {selected === c.id ? "已選擇冒險者" : "選擇此職業"}
                      <ChevronRight size={13} />
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="embark-bar">
              <div className="embark-actions">
                {savedRun && (
                  <button
                    className="secondary-button continue-run"
                    onClick={resume}
                    data-testid="continue-run"
                  >
                    📂 繼續上次冒險（{saveSummary(savedRun)}）
                  </button>
                )}
                <button className="primary-button embark" onClick={begin}>
                  擲骰，啟程 <ArrowRight size={18} />
                </button>
              </div>
            </div>
          </section>
        </main>
      ) : (
        <main className="adventure-page" data-layout-region="game-body">
          <section className="map-panel">
            <div className="map-heading">
              <span>
                <Map size={15} />
                冒險路線
              </span>
              <small>第 {node + 1} / 9 個節點</small>
            </div>
            <div className="node-map">
              {NODES.map((n, i) => {
                const Icon =
                  n.type === "start"
                    ? Crown
                    : n.type === "shrine"
                      ? Sparkles
                      : n.type === "event"
                        ? BookOpen
                        : n.type === "boss"
                          ? Skull
                          : n.type === "elite"
                            ? Shield
                            : Swords;
                return (
                  <div
                    className={`map-node ${i === node ? "current" : ""} ${i < node || (i === node && completed) ? "done" : ""}`}
                    key={i}
                  >
                    <span className="node-circle">
                      {i < node ? <Check size={17} /> : <Icon size={18} />}
                    </span>
                    <span>{n.name}</span>
                    <small>
                      {i === node
                        ? "目前位置"
                        : i < node
                          ? "已完成"
                          : String(i + 1).padStart(2, "0")}
                    </small>
                  </div>
                );
              })}
            </div>
          </section>
          <div
            className={`game-columns ${shrine ? "has-shrine" : ""}`}
            data-layout-region="stage"
          >
            {shrine ? (
              <ShrineFlow
                key={`${shrine}-${node}-${shrineVisit}`}
                classId={shrine}
                initialTarget={shrineTarget}
                player={player}
                forced={forced}
                onDamage={damagePlayer}
                onCorrupt={blacken}
                onLearn={learn}
                onFinish={finishShrine}
                onUseItem={useHeldItem}
              />
            ) : (
              <section
                ref={arenaRef}
                className={`arena-panel ${impact ? "impact" : ""} ${quake ? "fx-quake" : ""}`}
              >
                {vfx && combat && <SkillVfx key={vfx.key} plan={vfx} arenaRef={arenaRef} />}
                <div className="arena-title">
                  <span className="eyebrow">
                    {active.type === "boss"
                      ? "THE FINAL INTERRUPTION"
                      : active.type === "elite"
                        ? "ELITE ENCOUNTER"
                        : combat
                          ? "BATTLE ENCOUNTER"
                          : "ADVENTURE"}
                  </span>
                  <h2>{active.name}</h2>
                  <p>{active.subtitle}</p>
                  {combat && (
                    <span className="turn-badge">回合 {combat.turn}</span>
                  )}
                </div>
                <div
                  className="arena-bg"
                  style={{ backgroundImage: `url(${ASSETS.castle})` }}
                />
                {combat ? (
                  <>
                    <div className="enemy-line">
                      {combat.enemies.map((e: any, ei: number) => {
                        const rank = e.id === "kingguard" || e.id === "kingnapper" ? "boss" : e.id === "elite" ? "elite" : "";
                        const sprite = monsterSprite(monsterTile(e));
                        const tauntSide = combat.enemies.length > 1 && ei === 0 ? "left" : "right";
                        return (
                        <button
                          key={e.id}
                          onClick={() => setTarget(e.id)}
                          disabled={e.hp <= 0 || busy}
                          data-enemy-id={e.id}
                          className={`enemy-card ${rank ? `is-${rank}` : ""} ${target === e.id ? "targeted" : ""} ${e.hp <= 0 ? "dead" : ""} ${hitIds.includes(e.id) ? "fx-hit" : ""} ${frosted.includes(e.id) ? "fx-frost" : ""}`}
                        >
                          <span className="enemy-type">
                            {e.type === "undead"
                              ? "不死系"
                              : e.type === "demon"
                                ? "惡魔系"
                                : "魔物"}
                          </span>
                          {rank === "boss" && (
                            <span className="enemy-rank-badge boss">👑 FINAL GUARD · 護主狂魔</span>
                          )}
                          {rank === "elite" && (
                            <span className="enemy-rank-badge elite">🛡 ELITE · 城門重裝騎士</span>
                          )}
                          {e.hp > 0 && (
                            <span className={`enemy-taunt side-${tauntSide}`} role="note" data-testid="enemy-taunt">
                              {enemyTaunt(e)}
                            </span>
                          )}
                          <div className="enemy-portrait">
                            <span
                              className={`enemy-art ${e.id === "imp-b" ? "is-mirrored" : ""}`}
                              data-monster-tile={monsterTile(e)}
                              style={{
                                backgroundImage: `url(${MONSTER_SHEET})`,
                                backgroundSize: sprite.size,
                                backgroundPosition: sprite.position,
                                animationDelay: `${-ei * 0.9}s`,
                              }}
                              role="img"
                              aria-label={e.name}
                            />
                          </div>
                          <h3>{e.name}</h3>
                          <div className="enemy-health">
                            <i
                              style={{
                                width: `${(Math.max(0, e.hp) / e.maxHp) * 100}%`,
                              }}
                            />
                          </div>
                          <span className="enemy-hp">
                            {Math.max(0, e.hp)} / {e.maxHp} HP{" "}
                            {e.shield > 0 && ` · 盾 ${e.shield}`}
                          </span>
                          <div className="status-pills">
                            {Object.entries(e.statuses || {})
                              .filter(
                                ([, v]: any) =>
                                  v &&
                                  ((typeof v === "number" && v > 0) ||
                                    typeof v === "object")
                              )
                              .map(([k, v]: any) => (
                                <span key={k}>
                                  {k === "burn"
                                    ? "燃燒"
                                    : k === "poison"
                                      ? "劇毒"
                                      : k === "freeze"
                                        ? "凍結"
                                        : k === "stun" || k === "stunned"
                                          ? "腳滑暈眩"
                                          : k}{" "}
                                  {typeof v === "number"
                                    ? v
                                    : v.turns || v.stacks || ""}
                                </span>
                              ))}
                          </div>
                          <span className="enemy-intent">
                            <Sword size={12} /> 下次攻擊 {e.attack}
                          </span>
                        </button>
                        );
                      })}
                    </div>
                    {combat.phase === "won" ? (
                      <div className="arena-outcome">
                        <Trophy size={25} />
                        <div>
                          <h3>
                            {node === 8
                              ? "魔王倒下了。國王：「你們先出去一下。」"
                              : "戰鬥勝利"}
                          </h3>
                          <p>
                            {node === 8
                              ? "公主收到父王的平安信，和一份全新的王位繼承權切結書。"
                              : "拾取戰利品，獲得或升級一招技能並恢復 15 HP。"}
                          </p>
                        </div>
                        {node === 8 ? (
                          <span className="arena-outcome-actions">
                            <button
                              className="secondary-button"
                              onClick={() => setEnding(true)}
                            >
                              觀看結局
                            </button>
                            <button
                              className="primary-button"
                              onClick={() => setResetConfirm(true)}
                            >
                              再冒險一次
                            </button>
                          </span>
                        ) : !completed ? (
                          <button
                            className="primary-button"
                            onClick={openReward}
                          >
                            收下戰利品 <ArrowRight size={16} />
                          </button>
                        ) : (
                          <button className="primary-button" onClick={advance}>
                            繼續前進 <ArrowRight size={16} />
                          </button>
                        )}
                      </div>
                    ) : combat.phase === "lost" || player.hp <= 0 ? (
                      <div className="arena-outcome lost" data-testid="defeat-panel">
                        <Skull size={27} />
                        <div className="defeat-copy">
                          <h3>你倒下了，但蜜月還在繼續。</h3>
                          {(() => {
                            const roast = defeatRoast(node, combat.turn);
                            return (
                              <p className="defeat-roast">
                                <b>{roast.speaker}：</b>「{roast.line}」
                              </p>
                            );
                          })()}
                        </div>
                        <span className="arena-outcome-actions">
                          <button
                            className="primary-button"
                            onClick={retrySameClass}
                            data-testid="retry-same-class"
                          >
                            ⚔️ 同職業再戰一局
                          </button>
                          <button
                            className="secondary-button"
                            onClick={reset}
                            data-testid="back-to-select"
                          >
                            🏠 返回選擇冒險者
                          </button>
                        </span>
                      </div>
                    ) : (
                      <div className="combat-hint">
                        <span>
                          <span className="pulse-dot" />{" "}
                          {busy
                            ? "敵人回合結算中…"
                            : "你的回合 · 選擇目標並使用技能"}
                        </span>
                        <button
                          className="secondary-button compact"
                          onClick={() => act("basic")}
                          disabled={busy}
                        >
                          普通攻擊 <Sword size={14} />
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="rest-scene">
                    <span className="rest-symbol">
                      {active.type === "start" ? (
                        <Crown size={58} />
                      ) : active.type === "shrine" ? (
                        <Sparkles size={58} />
                      ) : (
                        <Moon size={58} />
                      )}
                    </span>
                    <h3>
                      {node === 0
                        ? "公主的委託，正式生效。"
                        : "這一站，命運已結算。"}
                    </h3>
                    <p>
                      {node === 0
                        ? "賞金還沒入帳，危險倒是先來了。前方是迷霧森林。"
                        : "整頓一下技能，繼續往魔王城前進。"}
                    </p>
                    {player.hp <= 0 ? (
                      <button
                        className="primary-button"
                        onClick={() => setResetConfirm(true)}
                      >
                        重新冒險
                      </button>
                    ) : (
                      <button
                        className="primary-button"
                        disabled={!completed || node >= 8}
                        onClick={advance}
                      >
                        前往 {NODES[node + 1]?.name || "結局"}{" "}
                        <ArrowRight size={17} />
                      </button>
                    )}
                  </div>
                )}
                <div
                  className="battle-ticker"
                  title={combat?.log?.join("\n") || "命運不保證售後服務。"}
                >
                  {combat?.log?.at(-1) || "命運不保證售後服務。"}
                </div>
              </section>
            )}
            {!shrine && (
              <aside className="journal-panel">
                <div className="journal-title">
                  <BookOpen size={17} />
                  <h3>冒險紀錄</h3>
                  <span>LIVE</span>
                </div>
                <div className="journal-log">
                  {combat?.log?.length ? (
                    combat.log.slice(-12).map((l: string, i: number) => (
                      <p key={`${i}-${l}`}>
                        <span>›</span>
                        {l}
                      </p>
                    ))
                  ) : (
                    <>
                      <p>
                        <span>›</span>公主向你展示了「賞金」的概念。
                      </p>
                      <p>
                        <span>›</span>你獲得兩招技能，強弱由命運決定。
                      </p>
                      <p>
                        <span>›</span>
                        {node === 0
                          ? "國王的位置：魔王城的豪華套房。"
                          : "跨職技能可能解鎖額外融合技。"}
                      </p>
                    </>
                  )}
                </div>
                <div className="journal-note">
                  <Dice5 size={22} />
                  <p>
                    「只要骰子夠大，
                    <br />
                    計畫就不重要。」<small>— 一位已故冒險者</small>
                  </p>
                </div>
              </aside>
            )}
          </div>
          <section
            className="loadout-section"
            data-layout-region="dock"
            style={{ "--card-count": 4 + fusions.length } as CSSProperties}
          >
            <div className="loadout-heading">
              <h2>
                <Swords size={16} /> 技能操作區{" "}
                <span>
                  {player.skills.length}/4
                  {fusions.length > 0 && ` · 融合 ${fusions.length}`}
                </span>
              </h2>
              <span className="dock-instruction">選擇敵人 → 施放技能</span>
              <button
                className="nav-button"
                onClick={() => setFusionBook(true)}
              >
                <Sparkles size={13} />
                融合圖鑑
              </button>
            </div>
            <div className="loadout-grid">
              {player.skills.map((s: any, i: number) => (
                <SkillCard
                  key={s.id}
                  skill={s}
                  index={i}
                  compact
                  player={player}
                  target={combat?.enemies?.find((e: any) => e.id === target)}
                  locked={isLocked(s)}
                  disabled={
                    !combat ||
                    combat.phase !== "player" ||
                    busy ||
                    s.cooldownLeft > 0 ||
                    completed ||
                    modalOpen
                  }
                  actionLabel={
                    !combat
                      ? "尚未開戰"
                      : busy
                        ? "結算中"
                        : modalOpen
                          ? "試煉／對話中"
                          : completed
                            ? "戰鬥結束"
                            : "施放"
                  }
                  onClick={() => act(s.id)}
                  onInspect={() => setSkillDetail(s)}
                  fusionHint
                />
              ))}
              {Array.from({ length: 4 - player.skills.length }, (_, i) => (
                <div className="empty-skill" key={`empty-${i}`}>
                  <Sparkles size={18} />
                  <span>空技能槽</span>
                  <small>祭壇取得新力量</small>
                </div>
              ))}
              {fusions.map((f: any) => {
                const preview =
                  forced === null
                    ? { ...f, quality: "normal", multiplier: 1 }
                    : { ...f, ...diceResult(forced / 2, forced / 2) };
                return (
                  <SkillCard
                    key={f.id}
                    skill={preview}
                    compact
                    player={player}
                    target={combat?.enemies?.find((e: any) => e.id === target)}
                    disabled={
                      !combat ||
                      combat.phase !== "player" ||
                      busy ||
                      completed ||
                      modalOpen ||
                      (f.cooldownLeft || 0) > 0
                    }
                    actionLabel={
                      !combat
                        ? "尚未開戰"
                        : busy
                          ? "結算中"
                          : modalOpen
                            ? "試煉／對話中"
                            : completed
                              ? "戰鬥結束"
                              : "施放終極技"
                    }
                    onClick={() => act(f.id)}
                    onInspect={() => setSkillDetail(preview)}
                  />
                );
              })}
            </div>
          </section>
          <footer className="game-footer">
            <span>♠ ♦ ♥ ♣</span>
            <small>進度自動儲存在此瀏覽器 · 回合制 Roguelike 原型</small>
            <span>LET FATE DECIDE</span>
          </footer>
        </main>
      )}
      {forced !== null && (
        <div className="forced-indicator">
          <Dice5 size={13} />
          測試模式：強制對子 {forced / 2}-{forced / 2}
          <button onClick={() => setForced(null)} aria-label="關閉強制骰子">
            <X size={13} />
          </button>
        </div>
      )}
      {toast && (
        <div className="game-toast">
          <Sparkles size={16} />
          {toast}
        </div>
      )}
      {skillDetail && (
        <Modal
          title="技能完整說明"
          kicker="SKILL DETAILS"
          onClose={() => setSkillDetail(null)}
        >
          <SkillCard skill={skillDetail} disabled />
          <button
            className="primary-button centered"
            onClick={() => setSkillDetail(null)}
          >
            返回遊戲
          </button>
        </Modal>
      )}
      {rules && <Rules onClose={() => setRules(false)} />}
      {ending && player && (
        <EndingComic
          player={player}
          gold={gold}
          fusions={getAvailableFusions(player)}
          onReplay={reset}
          onClose={() => setEnding(false)}
        />
      )}
      {prologue && mode === "selection" && (
        <PrologueComic
          onFinish={() => {
            setPrologue(false);
            try {
              globalThis.localStorage?.setItem(PROLOGUE_SEEN_KEY, "1");
            } catch {
              /* private mode: just show it again next time */
            }
          }}
          muted={muted}
          onToggleMute={toggleMute}
        />
      )}
      {init && (
        <Modal
          title={`初始技能 · ${SKILLS[CLASSES.find((c: any) => c.id === selected)!.skills[init.step]]?.name}`}
          kicker={`YOUR FIRST ROLL · ${init.step + 1} / 2`}
        >
          <p className="modal-intro">
            每一招技能，都有自己的命運。擲兩顆 0～6 骰子，決定這招的品質。
          </p>
          <DiceResult roll={init.roll} rolling={diceBusy} />
          {init.roll && !diceBusy ? (
            <button className="primary-button centered" onClick={acceptInitial}>
              {init.step === 0 ? "收下技能，擲下一招" : "收下技能，開始冒險"}
              <ArrowRight size={17} />
            </button>
          ) : (
            <button
              className="primary-button centered"
              disabled={diceBusy}
              onClick={rollInitial}
            >
              <Dice5 size={18} />
              {diceBusy ? "骰子翻滾中…" : "擲出命運雙骰"}
            </button>
          )}
          <div className="quality-legend">
            <span className="weak">0～5 弱 ×0.7</span>
            <span className="normal">6～10 一般 ×1</span>
            <span className="strong">11～12 強 ×1.5</span>
          </div>
        </Modal>
      )}
      {reward && (
        <Modal
          title={
            pendingSkill
              ? "技能欄已滿"
              : rewardRoll
                ? "這份戰利品的命運"
                : "勝利的獎勵"
          }
          kicker="BATTLE REWARD"
          wide
        >
          {pendingSkill ? (
            <>
              <p className="modal-intro">
                選一招替換成「{SKILLS[pendingSkill.id]?.name}」，或放棄新技能。
              </p>
              <div className="replace-grid">
                {player.skills.map((s: any, i: number) => (
                  <SkillCard
                    key={s.id}
                    skill={s}
                    onClick={() => {
                      learn({ ...pendingSkill, replaceIndex: i });
                      finishReward();
                    }}
                  />
                ))}
              </div>
              <button
                className="secondary-button centered"
                onClick={finishReward}
              >
                放棄技能，收下其他戰利品
              </button>
            </>
          ) : rewardRoll ? (
            <>
              <p className="modal-intro">
                {SKILLS[rewardId!]?.name} ·{" "}
                {player.skills.some((s: any) => s.id === rewardId)
                  ? "重擲升級，取代原品質"
                  : "全新技能"}
              </p>
              <DiceResult roll={rewardRoll} rolling={diceBusy} />
              <button
                className="primary-button centered"
                onClick={takeReward}
                disabled={diceBusy}
              >
                收下技能與戰利品 <ArrowRight size={17} />
              </button>
            </>
          ) : (
            <>
              <p className="modal-intro">
                選擇一招本職技能學習或重擲升級。另獲得 {node === 7 ? 60 : 30}{" "}
                金幣，恢復 15 HP。
              </p>
              <div className="replace-grid">
                {(player.evil
                  ? ["shadowlash", "siphon"]
                  : character.skills
                ).map((id: string) => (
                  <SkillCard
                    key={id}
                    skill={makeSkill(id, diceResult(2, 4))}
                    onClick={() => rollReward(id)}
                  />
                ))}
              </div>
              <button
                className="secondary-button centered"
                onClick={finishReward}
              >
                跳過技能，收下其他戰利品
              </button>
            </>
          )}
        </Modal>
      )}
      {merchantPrompt && !shop && (
        <Modal title="路邊巧遇旅行商人！" kicker="BLACK MARKET · 限時出沒">
          <MerchantPrompt
            onVisit={openMerchant}
            onSkip={() => {
              setMerchantPrompt(false);
              setToast("你假裝沒看到阿財，直接趕路。");
            }}
          />
        </Modal>
      )}
      {shop && (
        <Modal title={`【${MERCHANT.name}】`} kicker="BLACK MARKET · 不開發票" wide>
          <MerchantShop
            shop={shop}
            gold={gold}
            player={player}
            note={merchantNote}
            picking={merchantPicking}
            pendingSkill={merchantPending}
            onBuy={buyMerchant}
            onRefresh={refreshMerchant}
            onLeave={leaveMerchant}
            onPickSkill={pickCopyScroll}
            onCancelPick={() => setMerchantPicking(false)}
            onReplace={replaceFromMerchant}
            onDiscard={() => {
              setMerchantPending(null);
              setMerchantNote("盲盒的技能被你丟回去了。阿財：「不退錢喔！」");
            }}
          />
        </Modal>
      )}
      {eventOpen && eventId && ROAD_EVENTS_BY_ID[eventId] && (() => {
        const ev = ROAD_EVENTS_BY_ID[eventId];
        const EventIcon = EVENT_ICONS[ev.icon] ?? BookOpen;
        return (
          <Modal
            title={ev.title}
            kicker="魔王 × 國王 放閃目擊情報"
            wide={Boolean(eventOutcome?.needsReplace)}
          >
            <div className="road-event" data-road-event={ev.id}>
              {!eventOutcome ? (
                <>
                  <div className="road-event-scene">
                    <span className="road-event-icon" aria-hidden="true">
                      <EventIcon size={34} />
                    </span>
                    <p className="road-event-line">「{ev.line}」</p>
                  </div>
                  <p className="modal-intro">{ev.note}</p>
                  <div className="event-options">
                    {ev.choices.map((choice, i) => {
                      const check = roadChoiceAvailability(
                        player,
                        ev.id,
                        choice.id
                      );
                      return (
                        <button
                          key={choice.id}
                          className={`event-choice ${choice.risky ? "risky" : ""}`}
                          disabled={!check.ok}
                          title={check.reason || choice.effect}
                          onClick={() => chooseRoadEvent(choice.id)}
                        >
                          <span className="event-choice-key">
                            {i === 0 ? "A" : "B"}
                          </span>
                          <b>{choice.label}</b>
                          <span>{check.ok ? choice.effect : check.reason}</span>
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <>
                  {/* The replace step needs the room for the skill row; the
                      message already spells out the dice faces. */}
                  {eventOutcome.roll && !eventOutcome.needsReplace && (
                    <div className="road-event-roll">
                      <DiceResult roll={eventOutcome.roll} />
                    </div>
                  )}
                  <p className="road-event-result" role="status">
                    {eventOutcome.message}
                  </p>
                  {eventOutcome.needsReplace && eventOutcome.newSkill ? (
                    <>
                      <p className="modal-intro">
                        選一招替換成「{SKILLS[eventOutcome.newSkill.id]?.name}」，或放棄。
                      </p>
                      <div className="replace-grid">
                        {player.skills.map((s: any, i: number) => (
                          <SkillCard
                            key={s.id}
                            skill={s}
                            compact
                            player={player}
                            actionLabel="替換"
                            onClick={() => replaceFromEvent(i)}
                          />
                        ))}
                      </div>
                      <button
                        className="secondary-button centered"
                        onClick={() => replaceFromEvent(null)}
                      >
                        放棄這招技能
                      </button>
                    </>
                  ) : (
                    <button
                      className="primary-button centered"
                      onClick={closeRoadEvent}
                    >
                      繼續冒險 <ArrowRight size={17} />
                    </button>
                  )}
                </>
              )}
            </div>
          </Modal>
        );
      })()}
      {fusionBook && (
        <Modal
          title="混合終極技圖鑑"
          kicker="FORBIDDEN RECIPES"
          wide
          onClose={() => setFusionBook(false)}
        >
          <p className="modal-intro">
            同時裝備兩招材料技能，自動解鎖。不需要轉職，也不佔技能欄。每招冷卻 3
            回合。
          </p>
          <div className="recipe-list">
            {FUSION_PAIRS.map((p, i) => (
              <article key={i}>
                <span className="recipe-number">0{i + 1}</span>
                <div>
                  <h3>{FUSION_NAMES[i]}</h3>
                  <p>
                    {p.map(id => SKILLS[id]?.name).join(" ＋ ")}
                    {i === 3
                      ? "（或靈魂虹吸）"
                      : i === 5
                        ? "（或暗影鞭笞）"
                        : ""}
                  </p>
                  <small>
                    {Object.values(FUSIONS).find(
                      (f: any) => f.name === FUSION_NAMES[i]
                    )?.description ||
                      [
                        "全體 24 傷害並燃燒。",
                        "22 神聖物理傷害，50% 轉護盾；邪惡牧師改為吸血。",
                        "無視防禦護盾，4 × 7 連斬。",
                        "全體 26 傷害，重新擲骰刷新全部技能品質。",
                        "每層劇毒引爆 8 傷害並凍結。",
                        "5 × 6 靈魂穿刺，擊殺回復25%最大生命。",
                      ][i]}
                  </small>
                </div>
                <SkillArt
                  id={
                    (
                      Object.values(FUSIONS).find(
                        (f: any) => f.name === FUSION_NAMES[i]
                      ) as any
                    )?.id ?? FUSION_ICON_ORDER[i]
                  }
                  className="recipe-art"
                />
              </article>
            ))}
          </div>
        </Modal>
      )}
      {resetConfirm && (
        <Modal
          title="讓命運重新洗牌？"
          kicker="A NEW BEGINNING"
          onClose={() => setResetConfirm(false)}
        >
          <p className="modal-intro">
            目前冒險與瀏覽器存檔將被重設。你可以重新選擇職業，國王的蜜月則不受影響。
          </p>
          <div className="modal-actions">
            <button
              className="secondary-button"
              onClick={() => setResetConfirm(false)}
            >
              繼續這次冒險
            </button>
            <button className="primary-button" onClick={reset}>
              <RotateCcw size={17} />
              重新冒險
            </button>
          </div>
        </Modal>
      )}
      <ComicImpact />
    </div>
  );
}
