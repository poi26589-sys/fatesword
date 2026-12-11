import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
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
  Glasses,
  Heart,
  Candy,
  Spade,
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
  rollDice as rawRollDice,
} from "../systems/diceEngine.js";
import {
  createCombat,
  createPlayer,
  corruptPriest,
  sanctifyPriest,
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
import {
  HERO_BATTLE_SHEET,
  VFX_HEART_ATTACK,
  heroSprite,
  isMirroredEnemy,
  monsterArt,
  monsterSprite,
} from "../components/game/assets";
import {
  AffinityBar,
  RomancePopup,
  RoyalCodex,
  type RomancePopupKind,
} from "../components/game/RoyalUI";
import {
  HERO_NAME_MAX,
  HERO_NAME_MIN,
  cleanHeroName,
  heroNameError,
  randomHeroName,
  readHeroName,
  withHero,
  writeHeroName,
  CAST,
} from "../data/cast.js";
import {
  SUNGLASSES_KEY,
  applyAffinity,
  canDeliverBook,
  chapterStartPerks,
  debtCollectorDue,
  merchantSurcharge,
  newRomance,
  romanceOf,
} from "../systems/affinity.js";
import {
  codexCgUnlocked,
  determineEnding,
  readClearHistory,
  recordClear,
  mergeRunStats,
  newRunStats,
  recordRunRoute,
  takeUnluckyBonus,
  type EndingId,
} from "../systems/endings.js";
import { enemyTaunt } from "../data/enemyTaunts.js";
import { SkillArt } from "../components/game/SkillArt";
import SkillVfx, { SupportAura } from "../components/game/SkillVfx";
import { VFX_TIMING, planVfx, type VfxPlan } from "../systems/skillVfx.js";
import { PRIEST_TRIAL_SECONDS } from "../systems/shrineTargets.js";
import {
  clearSave,
  readSave,
  writeSave,
  type SaveData,
} from "../systems/saveGame.js";
import {
  MAX_SLOTS,
  TYCOON_SAVE_HEAL,
  unlockNextSlot,
  unlockedSlots,
  usedSlots,
  writeSlot,
} from "../systems/saveSlots.js";
import { resolveSkillTarget } from "../systems/targeting.js";
import { SaveVault } from "../components/game/SaveVault";
import {
  FLOOR_LINE,
  GODDESS_LINE,
  GROWTH_FLOOR,
  formatStack,
  chapterLevelCap,
  goddessNap,
  faceFromRoll,
  learnInto,
  withPower,
} from "../systems/skillStacking.js";
import {
  addItem,
  blessedRoll,
  blindBoxSkill,
  buyItem,
  daifukuGossip,
  itemCount,
  loadedDieRoll,
  openShop,
  refreshShop,
  restockGifts,
  emergencyShop,
  useItem as consumeItem,
  type Shop,
} from "../systems/blackMarket.js";
import {
  MERCHANT,
  MERCHANT_RULES,
  STASH_BADGES,
} from "../data/merchantItems.js";
import MerchantShop from "../components/game/MerchantShop";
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
import { ROAD_EVENTS_BY_ID } from "../data/roadEvents.js";
import {
  applyRoadEventChoice,
  buildEventDeck,
  drawChapterEvent,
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
import RouteMap from "../components/game/RouteMap";
import {
  NODE_KINDS,
  chapterInfo,
  chapterSteps,
  CHAPTERS,
  isChapterBoss,
  isFinalNode,
  moveTo,
  nextChapterRoute,
  overallProgress,
  ROUTE_NODES_BY_ID,
  chapterNodes,
  newRouteSeed,
  nodeById,
  routeNode,
  routeStep,
  startRoute,
  typeAhead,
  type RouteState,
} from "../systems/routeMap.js";
import {
  ACHIEVEMENTS,
  ACHIEVEMENTS_BY_ID,
  ACHIEVEMENT_GROUPS,
  PAIR_GOD_COUNT,
  countsAsTrigger,
  isPair,
  readAchievements,
  rollAchievements,
  unlockAchievements,
} from "../systems/achievements.js";
import { MERCHANT_ITEMS_BY_ID } from "../data/merchantItems.js";
import "../singleScreen.css";
import "../selection.css";
import "../components/game/fx.css";
import "../components/game/skillDock.css";
import "../components/game/merchant.css";
import "../desktopType.css";
import "../adventure.css";
import "../v11.css";

const EVENT_ICONS = {
  book: BookOpen,
  bag: Gift,
  mail: Mail,
  dice: Dice5,
  crown: Crown,
  glasses: Glasses,
  cards: Spade,
  jelly: Candy,
};
const DEV_EVENT_LABELS: Record<string, string> = {
  vending: "販賣機",
  herald: "傳令官",
  kingWatch: "別西卜委託",
  sunglasses: "墨鏡",
  cardsharp: "老千",
  slimeCombo: "C(5,3)",
  pigeonExpress: "飛鴿快遞",
};
/** The 開發者測試 button is hidden for players: add ?debug=1 or tap the title 5×. */
export const DEBUG_TAPS = 5;
const DEBUG_TAP_WINDOW_MS = 1500;
export function debugFromUrl(search = typeof window === "undefined" ? "" : window.location.search) {
  return new URLSearchParams(search).get("debug") === "1";
}

/** A new run's bookkeeping (kept on the player, so it is saved with the run). */
function newRunState() {
  return {
    romance: newRomance(),
    eventDeck: buildEventDeck(),
    eventsSeen: [] as string[],
    runStats: newRunStats(),
  };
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
    quote: "「能殺撒旦，不能跟人聊天。」",
    glyph: "♣",
    stats: "劇毒 · 閃避反擊",
  },
};
/** Gold from a won fight, by node kind. */
// v1.1: more gold from elites/bosses to feed the 高級補給 sinks.
const BATTLE_GOLD: Record<string, number> = { battle: 30, elite: 70, boss: 100 };
/** 營火休整站: heal share of max HP. */
const CAMP_HEAL = 0.35;
/** Between chapters the party rests (ch2 is the hot-spring town): heal 50% max HP. */
const CHAPTER_HEAL = 0.5;
function chapterHealAmount(p: any) {
  if (!p) return 0;
  return Math.max(0, Math.min(p.maxHp - p.hp, Math.round(p.maxHp * CHAPTER_HEAL)));
}
/** Gold given instead when a stack would pass the chapter level cap. */
const CAP_REFUND_GOLD = 10;
/** Post-battle mending: a scratch after normal fights, more after elites / bosses. */
const BATTLE_HEAL: Record<string, number> = { battle: 6, elite: 15, boss: 15 };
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
type HomeMode = "title" | "selection" | "adventure";

// `props` is loose: the router passes its own route props too.
export default function Home(props: object = {}) {
  const initialMode: HomeMode = (props as { initialMode?: HomeMode }).initialMode ?? "title";
  const [selected, setSelected] = useState("swordsman");
  // v1.2: the site opens on the 封面首頁 (title), then 職業大廳 (selection).
  const [mode, setMode] = useState<HomeMode>(initialMode);
  // v1.3 開場流程: 封面 →「開始新冒險」→ 序章 → 選擇你的冒險者.
  // `prologueToLobby`: this showing was started from the cover, so finishing
  // or skipping it opens the class lobby. A replay from the lobby simply
  // returns there (name + class untouched).
  const [prologue, setPrologue] = useState(false);
  const [prologueToLobby, setPrologueToLobby] = useState(false);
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
  const [player, setPlayerRaw] = useState<any>(null);
  // Every player update keeps the run bookkeeping (route, traps, medal and
  // pair counters) monotonic: a stale snapshot — a combat state's copy of
  // the player — can never wipe what was recorded meanwhile.
  const setPlayer = useCallback((value: any) => {
    setPlayerRaw((prev: any) => {
      const next = typeof value === "function" ? value(prev) : value;
      if (!next || !prev) return next;
      const runStats = mergeRunStats(prev.runStats, next.runStats);
      return runStats === next.runStats ? next : { ...next, runStats };
    });
  }, []);
  const [route, setRoute] = useState<RouteState>(() => startRoute());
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
  // 營火休整站 choice, chapter-clear banner, the medal wall and its toasts.
  const [camp, setCamp] = useState(false);
  const [chapterClear, setChapterClear] = useState<number | null>(null);
  const [medals, setMedals] = useState(false);
  const [medalToast, setMedalToast] = useState<string[]>([]);
  // Enemy turn: the foes pounce and the hero takes red damage numbers.
  const [enemyStrike, setEnemyStrike] = useState<{ amount: number; key: number } | null>(null);
  const [savedRun, setSavedRun] = useState<SaveData | null>(() => readSave());
  const [pity, setPity] = useState(() => readPity());
  // v1.0: adventurer name (3～6 字), 皇家設定集, romance pop-ups, ending branch.
  const [heroName, setHeroName] = useState(() => readHeroName());
  const [codex, setCodex] = useState(false);
  const [popups, setPopups] = useState<RomancePopupKind[]>([]);
  // 吃醋防死局: jealousy fired outside a shop → check for 阿財緊急外送.
  const [rescuePending, setRescuePending] = useState(false);
  // < 820px: 冒險指南／勳章／設定集／序章 live in the 「☰ 皇家選單」 drawer.
  const [menuOpen, setMenuOpen] = useState(false);
  // 「擲骰，啟程」 with a save on disk asks before throwing the old run away.
  const [newRunConfirm, setNewRunConfirm] = useState(false);
  // 💾 皇家時光存檔庫 (9 slots); slotTick re-reads the library after a change.
  const [vaultOpen, setVaultOpen] = useState(false);
  const [slotTick, setSlotTick] = useState(0);
  // 單體技能 with 2+ enemies standing: waiting for the player to tap a target.
  const [aiming, setAiming] = useState<string | null>(null);
  const slotCounts = useMemo(
    () => ({ used: usedSlots(), unlocked: unlockedSlots() }),
    [slotTick, mode, vaultOpen]
  );
  // Any autosave or filled slot: show the lobby / nav 📂 讀取存檔 shortcuts.
  const hasSaves = Boolean(savedRun) || slotCounts.used > 0;
  const [endingId, setEndingId] = useState<EndingId>("A");
  const runRecorded = useRef(false);
  // Real trial runs also change the counts; re-read whenever the panel opens.
  useEffect(() => {
    if (dev) setPity(readPity());
  }, [dev]);
  const actionRef = useRef<(id: string) => void>(() => {});
  const playerRef = useRef<any>(null);
  /** Every natural roll passes the 🍀 四葉草胸針 and the 聖光 pair blessing (forced dev rolls stay exact). */
  const rollDice = (value?: Parameters<typeof rawRollDice>[0]) =>
    value != null ? rawRollDice(value) : blessedRoll(rawRollDice(value), playerRef.current);
  playerRef.current = player;
  const routeRef = useRef<RouteState>(route);
  const openingRolls = useRef({ naturalRolls: 0, pairs: 0 });
  routeRef.current = route;
  const modalOpen = !!(
    init ||
    shrine ||
    reward ||
    rules ||
    eventOpen ||
    shop ||
    ending ||
    (prologue && mode !== "adventure") ||
    fusionBook ||
    skillDetail ||
    resetConfirm ||
    camp ||
    chapterClear != null ||
    medals ||
    codex ||
    popups.length > 0
  );
  const romance = romanceOf(player);
  const hero = cleanHeroName(player?.heroName ?? heroName);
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
  const here = routeNode(route);
  const chapter = chapterInfo(route.chapter);
  // Standing at a chapter entrance reads like the old 王宮 start node.
  const active = here ?? {
    type: "start" as const,
    name: route.chapter === 1 ? "王宮・出發" : chapter.title,
    subtitle: route.chapter === 1 ? "委託的開始" : chapter.tagline,
  };
  const isFinal = isFinalNode(here);
  const levelCap = chapterLevelCap(route.chapter);
  const step = routeStep(route);

  useEffect(() => {
    if (mode !== "adventure" || !player) return;
    // Auto-save on every change; a dead or finished run clears itself.
    const kept = writeSave({
      player,
      route,
      completed,
      combat,
      gold,
      eventId,
      pity: readPity(),
    });
    setSavedRun(kept ? readSave() : null);
  }, [player, route, completed, combat, gold, eventId, mode]);
  /** Unlock medals (permanent) and pop the gold toast for the new ones. */
  function award(ids: readonly string[]) {
    // 結局 D bookkeeping: every medal triggered this run (story ones aside).
    const triggered = ids.filter(countsAsTrigger).length;
    if (triggered && playerRef.current)
      setPlayer((p: any) =>
        p ? { ...p, runStats: { ...(p.runStats ?? {}), medals: (Number(p.runStats?.medals) || 0) + triggered } } : p
      );
    const fresh = unlockAchievements(ids);
    if (!fresh.length) return;
    setMedalToast(t => [...t, ...fresh]);
    playSfx("win");
  }
  useEffect(() => {
    if (!medalToast.length) return;
    const t = setTimeout(() => setMedalToast(list => list.slice(1)), 3600);
    return () => clearTimeout(t);
  }, [medalToast]);
  /** A natural roll: dice medals plus the 【對子之神附體】 pair counter. */
  /**
   * v1.1: only a real hand roll counts (開局／戰後獎勵擲骰, no loaded die,
   * no 開發者固定點數). The altar's 10 sample rolls never count.
   */
  function noteNaturalRoll(r: any, opening = false) {
    const ids = [...rollAchievements(r)];
    if (opening) {
      // 開局擲骰 before the hero exists: carried into the new run's runStats.
      openingRolls.current.naturalRolls += 1;
      if (isPair(r)) openingRolls.current.pairs += 1;
      if (ids.length) setTimeout(() => award(ids), 900);
      return;
    }
    const stats = playerRef.current?.runStats ?? {};
    const naturalRolls = (Number(stats.naturalRolls) || 0) + 1;
    const pairs = (Number(stats.pairs) || 0) + (isPair(r) ? 1 : 0);
    if (playerRef.current) {
      playerRef.current = { ...playerRef.current, runStats: { ...stats, naturalRolls, pairs } };
      setPlayer((p: any) => (p ? { ...p, runStats: { ...(p.runStats ?? {}), naturalRolls, pairs } } : p));
    }
    if (isPair(r) && pairs >= PAIR_GOD_COUNT) ids.push("pairGod");
    if (ids.length) award(ids);
  }
  /** Affinity shifts → floating chips (AffinityBar), pop-ups and medals. */
  function romanceAftermath(result: {
    affinity?: { id: string; delta: number }[];
    triggers?: string[];
    achievements?: string[];
  }) {
    if (result.affinity?.length)
      setToast(
        result.affinity
          .map(c => `${CAST[c.id as keyof typeof CAST]?.icon ?? ""} ${CAST[c.id as keyof typeof CAST]?.name ?? c.id} ${c.delta > 0 ? "+" : ""}${c.delta}`)
          .join("　")
      );
    const kinds = (result.triggers ?? []).filter((t): t is RomancePopupKind =>
      ["lilithMax", "jealousy", "heart"].includes(t)
    );
    if (kinds.length)
      setTimeout(() => {
        setPopups(list => [...list, ...kinds]);
        // The 阿財緊急外送 check runs once this alert has been closed.
        if (kinds.includes("jealousy")) setRescuePending(true);
      }, 500);
    if (result.achievements?.length) setTimeout(() => award(result.achievements!), 700);
  }
  /** Shift faction affinity right now (gifts, dev panel). */
  function shiftAffinity(deltas: Record<string, number>) {
    const current = playerRef.current;
    if (!current) return;
    const applied = applyAffinity(current, deltas);
    playerRef.current = applied.player;
    setPlayer(applied.player);
    romanceAftermath({ affinity: applied.changes, triggers: applied.triggers, achievements: applied.achievements });
  }
  /** The finished run's route goes into the 也太倒楣了吧 QAQ history (once). */
  function closeRunRecord(p: any) {
    if (runRecorded.current || !p?.runStats) return;
    runRecorded.current = true;
    if (recordRunRoute(p.runStats)) {
      setTimeout(() => award(["unlucky"]), 1200);
      setTimeout(() => setToast("🥲 也太倒楣了吧 QAQ：非酋補償金 +50 金幣，下局開局入帳！"), 1300);
    }
  }
  /** Final boss down: pick the ending, store the clear, award its medals. */
  function finishRun() {
    const p = playerRef.current;
    const history = readClearHistory();
    const medals = Number(p?.runStats?.medals) || 0;
    const id = determineEnding(p, { history, medals });
    setEndingId(id);
    const clear = recordClear(p, { ending: id, medals });
    award(clear.medals);
    closeRunRecord(p);
    setEnding(true);
  }
  // 阿財緊急外送窗口: jealousy fired and no black market is left on the road
  // (last chapter, past its 黑市) → the chain items come to you.
  useEffect(() => {
    if (!rescuePending || popups.length || shop || eventOpen) return;
    if (combat && combat.phase !== "won" && combat.phase !== "lost") return;
    setRescuePending(false);
    const p = playerRef.current;
    const r = romanceOf(p);
    if (!p || !r.jealous || r.bookDelivered) return;
    if (route.chapter < 3 || typeAhead(route, "merchant")) return;
    setMerchantNote("🛵 阿財騎著掃帚緊急外送：「聽說撒旦吃醋了？《108 姿勢》跟墨鏡，限時供應！」");
    setMerchantPicking(false);
    setMerchantPending(null);
    setShop(emergencyShop(r, p.items ?? {}, merchantSurcharge(r)));
  }, [rescuePending, popups.length, shop, eventOpen, combat?.phase]);
  // Target picking ends with the player's turn.
  useEffect(() => {
    if (!combat || combat.phase !== "player") setAiming(null);
  }, [combat?.phase]);
  // v1.1 彈窗佇列: romance pop-ups wait until no other dialog is open.
  const modalBusy = Boolean(
    reward || eventOpen || shop || ending || resetConfirm || newRunConfirm ||
      rules || medals || codex || fusionBook || skillDetail || menuOpen || vaultOpen
  );
  // A defeat closes the run too (route history for the QAQ medal).
  useEffect(() => {
    if (combat?.phase === "lost" && player) closeRunRecord(player);
  }, [combat?.phase]);
  // 【跨職融合宗師】: three or more fusions unlocked at the same time.
  useEffect(() => {
    if (fusions.length >= 3) award(["fusionMaster"]);
  }, [fusions.length]);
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
    // 3～6 字的冒險者名字 is required before the first roll.
    if (heroNameError(heroName)) {
      setToast(`請先替冒險者取個 ${HERO_NAME_MIN}～${HERO_NAME_MAX} 字的名字（或按 🎲 隨機社畜名）`);
      return;
    }
    writeHeroName(heroName);
    openingRolls.current = { naturalRolls: 0, pairs: 0 };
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
    if (forced == null && !r.lifted) noteNaturalRoll(r, true);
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
      const p = { ...createPlayer(selected, skills), heroName: cleanHeroName(heroName), ...newRunState() };
      p.runStats = { ...p.runStats, ...openingRolls.current };
      openingRolls.current = { naturalRolls: 0, pairs: 0 };
      playerRef.current = p;
      setPlayer(p);
      setCombat(null);
      // v1.0: every run gets its own random map.
      setRoute(startRoute(1, newRouteSeed()));
      setCompleted(true);
      runRecorded.current = false;
      const bonus = takeUnluckyBonus();
      setGold(bonus);
      setInit(null);
      setMode("adventure");
      setToast(
        bonus
          ? `🥲 非酋補償金 +${bonus} 金幣入帳！${cleanHeroName(heroName)}，這次會好運的（大概）。`
          : `冒險開始，${cleanHeroName(heroName)}。命運不保證售後服務。`
      );
    }
  }
  /** 繼續上次冒險: the auto-save. */
  function resume() {
    const s = readSave();
    if (!s) {
      setSavedRun(null);
      return;
    }
    loadRun(s);
  }
  /**
   * Restore a whole run (auto-save or one of the 9 slots): seeded map,
   * affinity, items, gold and the in-run state exactly as saved.
   */
  function loadRun(s: SaveData) {
    // Leave whatever is open now behind.
    setVaultOpen(false);
    setMenuOpen(false);
    setShop(null);
    setMerchantPicking(false);
    setMerchantPending(null);
    setEventOpen(false);
    setEventOutcome(null);
    setCamp(false);
    setShrine(null);
    setReward(false);
    setChapterClear(null);
    setEnding(false);
    setPopups([]);
    setAiming(null);
    setInit(null);
    if (s.pity) setPity(restorePity(s.pity));
    setPrologue(false);
    // Loading an older save of the same run must not keep newer runStats.
    playerRef.current = s.player;
    setPlayerRaw(s.player);
    setTarget(null);
    setSelected(s.player.classId);
    setRoute(s.route);
    setCompleted(s.completed);
    setCombat(s.combat);
    setGold(s.gold);
    setMode("adventure");
    setEventId(s.eventId ?? null);
    const at = routeNode(s.route);
    if (!s.completed && at?.type === "shrine") {
      setShrineTarget(null);
      setShrine(s.player.classId);
    }
    if (!s.completed && at?.type === "event") {
      if (s.eventId && ROAD_EVENTS_BY_ID[s.eventId]) openRoadEvent(s.eventId);
      else {
        const draw = drawChapterEvent(s.player, s.route.chapter);
        setPlayer(draw.player);
        openRoadEvent(draw.eventId);
      }
    }
    runRecorded.current = false;
    if (!s.completed && at?.type === "camp") setCamp(true);
    if (!s.completed && at?.type === "merchant") setTimeout(openMerchant, 250);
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
      gold,
      heroName: hero,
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
    // 踩坑紀錄: an event that cost HP or gold is a trap at this step.
    const hurt = outcome.player.hp < player.hp || (outcome.goldDelta ?? 0) < 0;
    const stats = outcome.player.runStats ?? player.runStats;
    if (hurt && stats && here)
      outcome.player = {
        ...outcome.player,
        runStats: { ...stats, traps: [...(stats.traps ?? []), `${here.chapter}-${here.layer}:${eventId}`] },
      };
    playerRef.current = outcome.player;
    setPlayer(outcome.player);
    if (outcome.goldDelta) setGold(g => Math.max(0, g + outcome.goldDelta!));
    romanceAftermath(outcome);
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
  }

  // ---------------- 【黑市哥布林・阿財】 ----------------
  function openMerchant() {
    setMerchantNote("");
    setMerchantPicking(false);
    setMerchantPending(null);
    const r = romanceOf(playerRef.current);
    setShop(
      openShop(Math.random, playerRef.current?.items ?? {}, {
        romance: r,
        surcharge: merchantSurcharge(r),
      })
    );
    playSfx("gold");
  }
  function leaveMerchant() {
    // Once you walk away the goblin vanishes with his backpack.
    const emergency = Boolean(shop?.emergency);
    setShop(null);
    setMerchantPicking(false);
    setMerchantPending(null);
    setToast(emergency ? "🛵 阿財：「外送完成！五星好評喔～」" : MERCHANT.byeLine);
    // A 🛒 奇怪旅人 map node is done once you walk away from the stall.
    if (!emergency && here?.type === "merchant") setCompleted(true);
    setTimeout(heraldIfStranded, 400);
  }
  /**
   * 吃醋連鎖保底: holding the 108 本 in the last chapter with no 奇遇 left on
   * the road → the 撒旦傳令官 comes to you right away.
   */
  function heraldIfStranded() {
    const p = playerRef.current;
    const r = routeRef.current;
    if (!p || !r || r.chapter < 3 || !canDeliverBook(p) || typeAhead(r, "event")) return;
    const seen = Array.isArray(p.eventsSeen) ? p.eventsSeen : [];
    const next = {
      ...p,
      eventsSeen: seen.includes("herald") ? seen : [...seen, "herald"],
      romance: { ...romanceOf(p), heraldDelivery: true },
    };
    playerRef.current = next;
    setPlayer(next);
    setToast("🦇 撒旦傳令官從窗外飛了進來：「書……書帶來了嗎？！」");
    openRoadEvent("herald");
  }
  function refreshMerchant() {
    if (!shop) return;
    const next = refreshShop(shop, gold, Math.random, player?.items ?? {});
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
      if (key !== "bloodDie") return { ...p, items };
      // 【條件機率大師】: two or more loaded dice in one run.
      const bloodDice = (Number(p.runStats?.bloodDice) || 0) + 1;
      if (bloodDice >= 2) setTimeout(() => award(["conditional"]), 600);
      return { ...p, items, runStats: { ...(p.runStats ?? {}), bloodDice } };
    });
  }
  function buyMerchant(id: string) {
    if (!shop) return;
    // The copy scroll is paid once a skill is picked.
    if (id === "copyScroll") {
      if (buyItem(shop, id, gold, player?.items ?? {})) setMerchantPicking(true);
      return;
    }
    const sale = buyItem(shop, id, gold, player?.items ?? {});
    if (!sale) return;
    setShop(sale.shop);
    setGold(sale.gold);
    playSfx("gold");
    const item = sale.item;
    if (item.kind === "gift") {
      const heal = Number(item.heal) || 0;
      if (heal) {
        const base = playerRef.current;
        playerRef.current = { ...base, hp: Math.min(base.maxHp, base.hp + heal) };
        setPlayer(playerRef.current);
      }
      shiftAffinity(item.affinity ?? {});
      // Jealousy can fire right here: the 108 本 + 墨鏡 go on the shelf at once.
      const now = playerRef.current;
      setShop(s => restockGifts(s as Shop, romanceOf(now), now?.items ?? {}));
      setMerchantNote(
        romanceOf(now).jealous && !romanceOf(now).bookDelivered && !itemCount(now?.items, "loveBook")
          ? `${item.icon}【${item.name}】已送出！……阿財臉色一變：「撒旦吃醋了？！快，《108 姿勢》和墨鏡我剛好有貨！」`
          : `${item.icon}【${item.name}】已送出！${item.effect}`
      );
      return;
    }
    if (item.kind === "crystal") {
      unlockSlot(true);
      setMerchantNote(`🔮【${item.name}】碎成星光，存檔庫多出一格！阿財：「時間就是金錢，存檔也是。」`);
      return;
    }
    if (item.kind === "premium") {
      const base = playerRef.current;
      const p: any = { ...base };
      if (item.attackBonus) p.baseAttackBonus = (Number(p.baseAttackBonus) || 0) + item.attackBonus;
      if (item.maxHp) {
        p.maxHp = p.maxHp + item.maxHp;
        p.hp = Math.min(p.maxHp, p.hp + item.maxHp);
      }
      if (item.stashKey) for (let i = 0; i < (item.count ?? 1); i++) p.items = addItem(p.items, item.stashKey);
      playerRef.current = p;
      setPlayer(p);
      setMerchantNote(`${item.icon}【${item.name}】${item.effect}`);
      emitComicImpact(`${item.icon} 高級補給!!`);
      return;
    }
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
    if (item.kind === "relic" && item.stashKey) {
      const key = item.stashKey;
      setPlayer((p: any) => ({ ...p, items: addItem(p.items, key) }));
      playerRef.current = { ...playerRef.current, items: addItem(playerRef.current.items, key) };
      setMerchantNote(`${item.icon}【${item.name}】永久生效！阿財：「這可是傳家寶，別說是我賣的。」`);
      emitComicImpact(`${item.icon} 永久改運遺物!!`);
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
    const sale = buyItem(shop, "copyScroll", gold, player?.items ?? {});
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
  /** Walk to a node on the chapter map and start what waits there. */
  function goTo(id: string) {
    if (!completed || player.hp <= 0 || combat?.phase === "player") return;
    const nextRoute = moveTo(route, id);
    if (nextRoute === route) return;
    const target = nodeById(nextRoute, id)!;
    play();
    setRoute(nextRoute);
    setCompleted(false);
    setCombat(null);
    // 路線序列 for the 也太倒楣了吧 QAQ check.
    const walked = {
      ...player,
      runStats: { ...(player.runStats ?? {}), path: [...(player.runStats?.path ?? []), target.type] },
    };
    playerRef.current = walked;
    setPlayer(walked);
    if (target.type === "battle" && player.escort) {
      // 抗閃光墨鏡: the sunglasses gang waves you through one minor fight.
      const toll = BATTLE_GOLD.battle;
      setPlayer((p: any) => ({ ...p, escort: false }));
      playerRef.current = { ...playerRef.current, escort: false };
      setGold(g => g + toll);
      setCompleted(true);
      setToast(`🕶️ 戴墨鏡的魔物們護送你通過【${target.name}】！免戰通行，照領 ${toll} 金幣。`);
      emitComicImpact("🕶️ 墨鏡護送!!");
      return;
    }
    if (["battle", "elite", "boss"].includes(target.type)) {
      let fighter = playerRef.current;
      let encounter = target.encounter ?? "goblin";
      // 莉莉絲 ≤ -2: a 皇家討債刺客 takes over one normal fight per chapter.
      if (target.type === "battle" && debtCollectorDue(romanceOf(fighter), target.chapter)) {
        encounter = "debtcollector";
        fighter = { ...fighter, romance: { ...romanceOf(fighter), debtChapter: target.chapter } };
        setToast("🧾 莉莉絲派來的皇家討債刺客擋住了去路：「欠王室的，連本帶利還來！」");
        setTimeout(() => award(["debtor"]), 600);
      }
      const c = createCombat(fighter, encounter, {
        chapter: target.chapter,
        label: `第 ${target.layer} 步・${encounter === "debtcollector" ? "皇家討債刺客" : target.name}`,
      });
      setCombat(c);
      playerRef.current = c.player;
      setPlayer(c.player);
      setTarget(c.enemies[0]?.id);
    } else if (target.type === "shrine") {
      setShrineTarget(null);
      setShrine(player.classId);
    } else if (target.type === "camp") {
      setCamp(true);
    } else if (target.type === "merchant") {
      setTimeout(openMerchant, 200);
    } else {
      const draw = drawChapterEvent(playerRef.current, target.chapter);
      playerRef.current = draw.player;
      setPlayer(draw.player);
      openRoadEvent(draw.eventId);
    }
  }
  /** After a won fight's loot: back to the map, or the chapter-clear banner. */
  function leaveBattle() {
    if (isChapterBoss(here) && !isFinal) {
      setToast("");
      setChapterClear(route.chapter);
      if (route.chapter === 1) award(["chapterOne"]);
      if (route.chapter === 2) award(["chapterTwo"]);
      return;
    }
    setCombat(null);
  }
  function enterNextChapter() {
    setChapterClear(null);
    setCombat(null);
    const healed = chapterHealAmount(player);
    // 莉莉絲's 加班津貼 (+ the MAX 「一點點」心意) at every new chapter.
    const perks = chapterStartPerks(romanceOf(player));
    const restored = healed + perks.heal;
    if (restored > 0) setPlayer((p: any) => ({ ...p, hp: Math.min(p.maxHp, p.hp + restored) }));
    if (perks.gold) setGold(g => g + perks.gold);
    setRoute(nextChapterRoute(route));
    setCompleted(true);
    setToast(
      `踏入【${chapterInfo(route.chapter + 1).title}】！${healed > 0 ? `章節間休整回復 ${healed} HP，` : ""}等級、金幣與道具全數繼承。${perks.notes.length ? ` ${perks.notes.join("；")}` : ""}`
    );
  }
  /** 營火休整站: heal, or sharpen one skill (Lv+1). */
  function campRest() {
    const healed = Math.min(player.maxHp - player.hp, Math.round(player.maxHp * CAMP_HEAL));
    setPlayer((p: any) => ({ ...p, hp: Math.min(p.maxHp, p.hp + healed) }));
    setCamp(false);
    setCompleted(true);
    setToast(healed > 0 ? `🔥 烤棉花糖時間：回復 ${healed} HP。` : "🔥 HP 已滿，你只是單純烤了棉花糖。");
  }
  function campTrain(id: string) {
    const old = player.skills.find((s: any) => s.id === id);
    if (!old) return;
    play("dice");
    learn(makeSkill(id, rollDice(forced), old.permanentMultiplier || 1));
    setCamp(false);
    setCompleted(true);
  }
  function act(id: string, chosen: string | null = null) {
    if (!combat || combat.phase !== "player" || busy || modalOpen) return;
    const skill = player.skills.find((s: any) => s.id === id);
    if (
      skill?.cooldownLeft > 0 ||
      (player.evil && SKILLS[id]?.tags?.includes("神聖"))
    )
      return;
    // 單體技能智慧目標: 1 enemy → fire at once; 2+ → pick a target first.
    const resolved = resolveSkillTarget(combat, id, chosen);
    if (resolved.pick) {
      setAiming(id);
      setToast("🎯 選擇要攻擊的敵人（點擊敵人卡片）");
      return;
    }
    setAiming(null);
    setBusy(true);
    const aim = resolved.aim ?? combat.enemies.find((e: any) => e.hp > 0)?.id;
    if (aim) setTarget(aim);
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
    const hpBefore = combat.player.hp;
    setTimeout(() => {
      setCombat(next);
      setPlayer(next.player);
      setImpact(false);
      setBusy(false);
      // Enemy turn: the foes pounce from the left and the hero takes the hit.
      const taken = hpBefore - next.player.hp;
      if (next.phase !== "won" && taken > 0) {
        const strikeKey = Date.now();
        setEnemyStrike({ amount: taken, key: strikeKey });
        setTimeout(() => setEnemyStrike(s => (s?.key === strikeKey ? null : s)), 900);
      }
      playerRef.current = next.player;
      if (next.phase === "won") {
        play("win");
        const won: string[] = [];
        if (next.player.hp > 0 && next.player.hp <= 3) won.push("oneHp");
        if (romanceOf(next.player).heartMode && Number(next.player.items?.[SUNGLASSES_KEY]) > 0)
          won.push("sunglassesKing");
        if (won.length) setTimeout(() => award(won), 500);
      }
      if (next.phase === "won" && isFinal) setTimeout(finishRun, 900);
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
    const r = rollDice(forced);
    setRewardRoll(r);
    if (forced == null) setTimeout(() => noteNaturalRoll(r), 900);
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
    // 女神睡著 is a once-per-chapter treat (the 安眠藥 still forces it).
    const napReady = current?.napChapter !== route.chapter;
    const owned = current?.skills?.find((s: any) => s.id === skill.id);
    const capped = stacking && (Number(owned?.level) || 1) >= levelCap;
    const nap = capped
      ? null
      : forceNap ?? (pill ? goddessNap(Math.random, { forced: true }) : stacking && napReady ? goddessNap(Math.random) : null);
    const { skills, result } = learnInto(current.skills, skill, nap, { cap: levelCap });
    const next = {
      ...current,
      skills,
      ...(nap && result ? { napChapter: route.chapter } : {}),
      items: nap && pill ? consumeItem(current.items, "sleepPill") : current.items,
      pendingSkills: (current.pendingSkills || []).filter(
        (gift: any) => gift.id !== skill.id
      ),
    };
    playerRef.current = next;
    setPlayer(next);
    if (result?.capped) {
      setGold(g => g + CAP_REFUND_GOLD);
      setToast(
        `📏 【${SKILLS[skill.id]?.name}】已達本章上限 Lv.${levelCap}，改換成 ${CAP_REFUND_GOLD} 金幣。`
      );
    } else if (nap && result) {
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
    const mend = BATTLE_HEAL[active.type] ?? BATTLE_HEAL.battle;
    setPlayer((p: any) => ({ ...p, hp: Math.min(p.maxHp, p.hp + mend) }));
    setGold(g => g + (BATTLE_GOLD[active.type] ?? 30));
    setReward(false);
    setPendingSkill(null);
    setCompleted(true);
    // v0.5: no random roadside merchant — shopping happens on 🛒 map nodes.
    setToast(`戰利品已收下，恢復 ${mend} HP。`);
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
  function sanctify(roll: any) {
    setPlayer((p: any) => sanctifyPriest(p, roll));
    setToast("大聖女覺醒：治療與護盾 +25%，命運開始偏愛對子。");
    // 牧師專屬成就: only a real priest earns them.
    if (playerRef.current?.classId === "priest") award(["holySaint"]);
  }
  function blacken(rolls: any[]) {
    setPlayer((p: any) => corruptPriest(p, rolls));
    setToast("邪惡力量入體：神聖的工作證已被停用。");
    if (playerRef.current?.classId === "priest") award(["darkPriest"]);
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
    const eventNode = chapterNodes(route.chapter, route.seed).find(n => n.type === "event")!;
    setMode("adventure");
    setPrologue(false);
    setCombat(null);
    setShrine(null);
    setReward(false);
    setRoute({ chapter: eventNode.chapter, at: eventNode.id, visited: [eventNode.id] });
    setCompleted(false);
    setDev(false);
    if (id) openRoadEvent(id);
    else {
      const draw = drawChapterEvent(p, eventNode.chapter);
      setPlayer(draw.player);
      openRoadEvent(draw.eventId);
    }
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
    setCombat(createCombat(next, "goblin", { chapter: 1, label: `第 1 步・${ROUTE_NODES_BY_ID["c1-1-1"].name}` }));
    setRoute({ chapter: 1, at: "c1-1-1", visited: ["c1-1-1"] });
    setCompleted(false);
    setDev(false);
  }
  /** Dev: jump straight into a route battle node (e.g. "c3-4-1" 魔王城). */
  function devBattle(id: string) {
    const target = ROUTE_NODES_BY_ID[id];
    const base = playerRef.current ?? createPlayer(selected || "swordsman");
    const c = createCombat(base, target.encounter ?? "goblin", {
      chapter: target.chapter,
      label: `第 ${target.layer} 步・${target.name}`,
    });
    setPlayer(c.player);
    setCombat(c);
    setMode("adventure");
    setRoute({ chapter: target.chapter, at: id, visited: [id] });
    setCompleted(false);
    setShrine(null);
    setReward(false);
    setShop(null);
    setEventOpen(false);
    setDev(false);
  }
  /** Dev: jump to 魔王城 with the boss already beaten and play the ending. */
  function devEnding(preview: EndingId | null = null) {
    const base = playerRef.current ?? createPlayer(selected || "swordsman");
    const c = createCombat(base, "satanboss", { chapter: 3, label: "最終戰・魔王城甜蜜寢宮" });
    setPlayer(c.player);
    setCombat({
      ...c,
      phase: "won",
      enemies: c.enemies.map((e: any) => ({ ...e, hp: 0 })),
    });
    setMode("adventure");
    setRoute({ chapter: 3, at: "c3-8-1", visited: ["c3-8-1"] });
    setCompleted(true);
    setShrine(null);
    setReward(false);
    setShop(null);
    setEventOpen(false);
    setDev(false);
    // Dev previews show an ending without touching the clear history.
    if (preview) {
      setEndingId(preview);
      setEnding(true);
    } else {
      playerRef.current = c.player;
      finishRun();
    }
  }
  /** 🏠 返回封面首頁: the run stays in the auto-save. */
  /** Open the 皇家時光存檔庫 for loading (cover, lobby, nav, new-run dialog). */
  function openVaultForLoad() {
    play();
    setSavedRun(readSave());
    setSlotTick(t => t + 1);
    setVaultOpen(true);
  }
  function toTitle() {
    setMode("title");
    setMenuOpen(false);
    setVaultOpen(false);
    setPlayer(null);
    setCombat(null);
    setCamp(false);
    setShrine(null);
    setReward(false);
    setShop(null);
    closeRoadEvent();
    setChapterClear(null);
    setEnding(false);
    setPopups([]);
    setAiming(null);
    setInit(null);
    setSavedRun(readSave());
  }
  /** Why the vault cannot save right now ("" = it can). */
  function saveBlocked(): string {
    if (mode !== "adventure" || !player) return "從封面讀檔；冒險途中才能存檔與擴充存檔格。";
    if (combat && combat.phase !== "won" && combat.phase !== "lost") return "⚔️ 戰鬥中無法存檔，先打贏這場吧！";
    if (player.hp <= 0) return "倒下的冒險者無法存檔。";
    return "";
  }
  function saveToSlot(n: number) {
    if (saveBlocked()) return;
    let p = playerRef.current;
    // 【存檔大戶】「S/L 時間管理大師」: saving heals 5 HP once per chapter.
    let healed = 0;
    if (
      readAchievements().includes("saveTycoon") &&
      Number(p.tycoonHealChapter) !== route.chapter &&
      p.hp < p.maxHp
    ) {
      healed = Math.min(TYCOON_SAVE_HEAL, p.maxHp - p.hp);
      p = { ...p, hp: p.hp + healed, tycoonHealChapter: route.chapter };
      playerRef.current = p;
      setPlayer(p);
    }
    const ok = writeSlot(n, { player: p, route, completed, combat, gold, eventId, pity: readPity() });
    setSlotTick(t => t + 1);
    playSfx(ok ? "gold" : "click");
    setToast(
      ok
        ? `💾 已存到 Slot ${n}！${healed ? `⏳ S/L 時間管理大師：回復 ${healed} HP。` : ""}`
        : "存檔失敗（瀏覽器儲存空間不可用）。"
    );
  }
  /** Gold → next save slot (40～90). Nine open → 【存檔大戶】. */
  function unlockSlot(free = false) {
    const res = unlockNextSlot({ gold, free });
    if (!res) return false;
    if (!free) setGold(res.gold);
    setSlotTick(t => t + 1);
    setToast(`🔓 存檔格擴充為 ${res.unlocked}/${MAX_SLOTS}！`);
    if (res.complete) award(["saveTycoon"]);
    return true;
  }
  function reset() {
    setMode("selection");
    setPlayer(null);
    setCombat(null);
    setRoute(startRoute());
    setCompleted(true);
    setGold(0);
    setCamp(false);
    setChapterClear(null);
    setShrine(null);
    setReward(false);
    closeRoadEvent();
    setResetConfirm(false);
    setEnding(false);
    setEndingId("A");
    setPopups([]);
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
            {aura && !combat && <SupportAura key={aura.key} kind={aura.kind} amount={aura.amount} />}
            <img src={portraitFor(player)} alt={player.name} />
            <div className="status-name">
              <small>{hero}</small>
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
              <strong className="progress-full">
                第{route.chapter}章 {step}/{chapterSteps(route.chapter)}
              </strong>
              <strong className="progress-pill" data-testid="progress-pill">
                第 {route.chapter}/{CHAPTERS.length} 章 · 進度 {step}/{chapterSteps(route.chapter)}
              </strong>
              <small>{active.name}</small>
            </div>
            <div className="gold-stat">
              <Coins size={16} />
              <strong>{gold}</strong>
              <small>金幣</small>
            </div>
            <AffinityBar romance={romance} />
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
          <span className="version-tag">AMERIME · v1.2</span>
          {mode === "adventure" && player && (
            <button
              type="button"
              className="save-quick"
              onClick={() => setVaultOpen(true)}
              data-testid="open-save-vault"
              title="皇家時光存檔庫"
            >
              💾 <span>存檔</span> <small>{slotCounts.used}/{slotCounts.unlocked}</small>
            </button>
          )}
          <button
            type="button"
            className="menu-toggle"
            onClick={() => setMenuOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            data-testid="mobile-menu"
          >
            ☰ <span>皇家選單</span>
          </button>
          <button className="nav-button" onClick={() => setRules(true)}>
            <BookOpen size={16} />
            <span>冒險指南</span>
          </button>
          <button
            className="nav-button medal-button"
            onClick={() => setMedals(true)}
            data-testid="open-medals"
          >
            <span>🏆 成就勳章</span>
          </button>
          <button
            className="nav-button codex-button"
            onClick={() => setCodex(true)}
            data-testid="open-codex"
          >
            <span>📜 皇家設定集</span>
          </button>
          {mode === "selection" && hasSaves && (
            <button
              className="nav-button load-button"
              onClick={openVaultForLoad}
              data-testid="nav-load"
            >
              <span>📂 讀取存檔</span>
            </button>
          )}
          {mode !== "title" && (
            <button
              className="nav-button home-button"
              onClick={toTitle}
              data-testid="to-title"
            >
              <span>🏠 返回封面首頁</span>
            </button>
          )}
          {mode !== "adventure" && (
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
              💰 立即開啟黑市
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
            <button onClick={() => devEnding()}>👑 直接跳轉魔王城結局測試</button>
            {(["A", "B", "C", "D"] as EndingId[]).map(id => (
              <button key={id} onClick={() => devEnding(id)} data-testid={`dev-ending-${id}`}>
                結局 {id} 預覽
              </button>
            ))}
            <button onClick={() => devBattle("c1-12-1")}>🐔 第一章 Boss</button>
            <button onClick={() => devBattle("c1-8-1")}>📸 石像鬼精英</button>
            <button onClick={() => devBattle("c2-12-1")}>🦊 第二章 Boss 九尾狐娘</button>
            <button onClick={() => devBattle("c3-1-1")}>💀 女僕長與情書蝙蝠</button>
            <button onClick={() => devBattle("c3-4-1")}>🐕 三頭戀愛犬精英</button>
            <button onClick={() => devBattle("c3-8-1")}>😈 最終戰：戀愛腦撒旦</button>
          </div>
          <label>三陣營好感度（需已開始冒險）</label>
          <div className="dev-buttons">
            <button onClick={() => shiftAffinity({ lilith: 5 })}>👑 莉莉絲 MAX</button>
            <button onClick={() => shiftAffinity({ lilith: -3 })}>👑 莉莉絲 -3</button>
            <button onClick={() => shiftAffinity({ beelzebub: 5 })} data-testid="dev-jealousy">🐱 別西卜 MAX（吃醋）</button>
            <button onClick={() => shiftAffinity({ beelzebub: -3 })}>🐱 別西卜 -3</button>
            <button onClick={() => shiftAffinity({ satan: 2 })}>😈 撒旦 +2</button>
            <button
              onClick={() => {
                if (!playerRef.current) return;
                const items = addItem(addItem(playerRef.current.items, "loveBook"), SUNGLASSES_KEY);
                playerRef.current = { ...playerRef.current, items };
                setPlayer(playerRef.current);
              }}
            >
              📕🕶️ 禁書＋墨鏡
            </button>
            <button onClick={() => triggerRoadEvent("herald")}>🦇 撒旦傳令官</button>
            <button
              onClick={() => {
                const base = playerRef.current ?? createPlayer(selected || "swordsman");
                const c = createCombat(base, "skeleton");
                const dead = { ...c.player, hp: 0 };
                setPlayer(dead);
                setCombat({ ...c, player: dead, phase: "lost" });
                setMode("adventure");
                setRoute({ chapter: 1, at: "c1-4-3", visited: ["c1-4-3"] });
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
      {mode === "title" ? (
        <main
          className="title-screen"
          data-testid="title-screen"
          style={{ backgroundImage: `url(${ASSETS.titleCover})` }}
        >
          <div className="title-vignette" aria-hidden="true" />
          <div className="title-content">
            <p className="title-kicker">SWORD, SORCERY &amp; A LITTLE BAD LUCK</p>
            <h1 onClick={tapTitle}>
              機率之劍<span>與魔法</span>
            </h1>
            <h2>
              拯救<span className="aside-title">（或搶回？）</span>美男子國王別西卜
            </h2>
            <div className="title-actions">
              <button
                type="button"
                className="primary-button title-start"
                data-testid="title-new-game"
                onClick={() => {
                  play();
                  setPrologueToLobby(true);
                  setPrologue(true);
                }}
              >
                ⚔️ 開始新冒險
              </button>
              <button
                type="button"
                className="secondary-button title-load"
                data-testid="title-load"
                onClick={openVaultForLoad}
              >
                📂 讀取存檔（已解鎖 {slotCounts.unlocked}/{MAX_SLOTS} 格）
              </button>
            </div>
          </div>
        </main>
      ) : mode === "selection" ? (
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
                拯救<span className="aside-title">（或搶回？）</span>美男子國王別西卜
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
              <div className="hero-name-field" data-testid="hero-name-field">
                <label htmlFor="hero-name">冒險者名稱</label>
                <input
                  id="hero-name"
                  data-testid="hero-name"
                  value={heroName}
                  maxLength={40}
                  placeholder={`${HERO_NAME_MIN}～${HERO_NAME_MAX} 個字`}
                  aria-invalid={!!heroNameError(heroName)}
                  onChange={e => setHeroName(e.target.value)}
                />
                <button
                  type="button"
                  className="secondary-button compact"
                  data-testid="random-name"
                  onClick={() => setHeroName(n => randomHeroName(Math.random, n))}
                >
                  🎲 隨機社畜名
                </button>
                {heroNameError(heroName) ? (
                  <span className="hero-name-error" role="alert" data-testid="hero-name-error">
                    {heroNameError(heroName)}
                  </span>
                ) : heroName ? (
                  <span className="hero-name-ok">✔ 見證人欄位已就緒</span>
                ) : null}
              </div>
              <div className="embark-actions">
                <button
                  className="primary-button embark"
                  onClick={() => (savedRun ? setNewRunConfirm(true) : begin())}
                  disabled={!!heroNameError(heroName)}
                  title={heroNameError(heroName) || undefined}
                >
                  擲骰，啟程 <ArrowRight size={18} />
                </button>
                {hasSaves && (
                  <button
                    type="button"
                    className="secondary-button embark-load"
                    data-testid="lobby-load"
                    onClick={openVaultForLoad}
                  >
                    📂 讀取存檔（{slotCounts.unlocked}/{MAX_SLOTS} 格）
                  </button>
                )}
              </div>
            </div>
          </section>
        </main>
      ) : (
        <main className="adventure-page" data-layout-region="game-body">
          <section className="map-panel chapter-strip" data-testid="chapter-strip">
            <div className="node-map">
              {[1, 2, 3].map(ch => {
                const info = chapterInfo(ch);
                const steps = chapterSteps(ch);
                const done = ch < route.chapter ? steps : ch === route.chapter ? step : 0;
                return (
                  <div
                    key={ch}
                    className={`chapter-chip ${ch === route.chapter ? "current" : ""} ${ch < route.chapter ? "done" : ""}`}
                  >
                    <span className="chapter-chip-name">
                      {ch < route.chapter ? <Check size={15} /> : <Map size={15} />}
                      {info.title}
                    </span>
                    <span className="chapter-pips" aria-label={`${done} / ${steps} 步`}>
                      {Array.from({ length: steps }, (_, i) => (
                        <i key={i} className={i < done ? "on" : i === done && ch === route.chapter ? "next" : ""} />
                      ))}
                    </span>
                  </div>
                );
              })}
              <small className="chapter-total">
                總進度 {overallProgress(route).done}/{overallProgress(route).total}
              </small>
            </div>
          </section>
          <div
            className={`game-columns ${shrine ? "has-shrine" : ""}`}
            data-layout-region="stage"
          >
            {shrine ? (
              <ShrineFlow
                key={`${shrine}-${route.at}-${shrineVisit}`}
                classId={shrine}
                initialTarget={shrineTarget}
                player={player}
                forced={forced}
                onDamage={damagePlayer}
                onCorrupt={blacken}
                onSanctify={sanctify}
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
                      ? isFinal
                        ? "THE FINAL INTERRUPTION"
                        : `CHAPTER ${route.chapter} BOSS`
                      : active.type === "elite"
                        ? "ELITE ENCOUNTER"
                        : combat
                          ? "BATTLE ENCOUNTER"
                          : `CHAPTER ${route.chapter} · STEP ${step}`}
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
                    <div className="battle-field" data-testid="battle-field">
                    <div className={`enemy-line ${combat.enemies.length > 1 ? "is-multi" : ""}`}>
                      {combat.enemies.map((e: any, ei: number) => {
                        const rank = e.rank ?? (e.id === "kingguard" || e.id === "kingnapper" ? "boss" : e.id === "elite" ? "elite" : "");
                        const art = monsterArt(e);
                        const sprite = monsterSprite(art.tile);
                        const tauntSide = combat.enemies.length > 1 && ei === 0 ? "left" : "right";
                        return (
                        <button
                          key={e.id}
                          onClick={() => {
                            setTarget(e.id);
                            if (aiming) act(aiming, e.id);
                          }}
                          disabled={e.hp <= 0 || busy}
                          data-enemy-id={e.id}
                          className={`enemy-card ${e.heart ? "is-heart" : ""} ${(Number(e.romanceMultiplier) || 1) > 1 ? "is-rage" : ""} ${rank ? `is-${rank}` : ""} ${target === e.id ? "targeted" : ""} ${aiming && e.hp > 0 ? "is-aiming" : ""} ${e.hp <= 0 ? "dead" : ""} ${hitIds.includes(e.id) ? "fx-hit" : ""} ${frosted.includes(e.id) ? "fx-frost" : ""} ${enemyStrike && e.hp > 0 ? "fx-pounce" : ""}`}
                        >
                          {/* v1.3: rank badge + type/intent pills sit in a head row
                              above the card frame, never over the face. */}
                          <span className="enemy-head">
                          {rank === "boss" && (
                            <span className="enemy-rank-badge boss">
                              {e.id === "satanboss"
                                ? "😈 FINAL BOSS · 戀愛腦完全體"
                                : e.id === "chickenboss"
                                  ? "👑 BOSS · 蜜月保全總隊長"
                                  : e.id === "foxboss"
                                    ? "🦊 BOSS · 溫泉鄉大女將"
                                    : "👑 CHAPTER BOSS"}
                            </span>
                          )}
                          {rank === "elite" && (
                            <span className="enemy-rank-badge elite">
                              {e.id === "elite"
                                ? "🛡 ELITE · 城門重裝騎士"
                                : e.id === "gargoyle"
                                  ? "📸 ELITE · 蜜月狗仔"
                                  : e.id === "wraithlord"
                                    ? "👻 ELITE · 抗議團長"
                                    : "🛡 ELITE"}
                            </span>
                          )}
                          <span className="enemy-head-pills">
                          <span className="enemy-type">
                            {e.type === "undead"
                              ? "不死系"
                              : e.type === "demon"
                                ? "惡魔系"
                                : "魔物"}
                          </span>
                            <span className="enemy-intent">
                              <Sword size={12} /> 下次攻擊{" "}
                              {Math.round(e.attack * (1 + (Number(e.attackBonus) || 0)) + (Number(e.flatAttackBonus) || 0))}
                              {e.rageTurns > 0 && " 🔥"}
                            </span>
                          </span>
                          </span>
                          {e.hp > 0 && (
                            <span key={enemyTaunt(e)} className={`enemy-taunt side-${tauntSide}`} role="note" data-testid="enemy-taunt">
                              {enemyTaunt(e)}
                            </span>
                          )}
                          <div className="enemy-portrait">
                            {e.heart && e.hp > 0 && (
                              <span
                                className="heart-halo"
                                aria-hidden="true"
                                style={{ backgroundImage: `url(${VFX_HEART_ATTACK})` }}
                              />
                            )}
                            <span
                              className={`enemy-art ${isMirroredEnemy(e.id) ? "is-mirrored" : ""}`}
                              data-monster-tile={art.tile}
                              data-monster-sheet={art.src.split("/").pop()}
                              style={{
                                backgroundImage: `url(${art.src})`,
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
                                          : k === "calm"
                                            ? "收斂殺氣"
                                            : k}{" "}
                                  {typeof v === "number"
                                    ? v
                                    : v.turns || v.stacks || ""}
                                </span>
                              ))}
                          </div>
                        </button>
                        );
                      })}
                    </div>
                    <div className="versus" aria-hidden="true">
                      <b>VS</b>
                      <small>回合 {combat.turn}</small>
                    </div>
                    <div
                      className={`hero-card hero-${player.classId} ${vfx && !vfx.support ? "fx-lunge" : ""} ${enemyStrike ? "fx-struck" : ""} ${player.evil ? "is-evil" : ""} ${player.hp <= 0 ? "dead" : ""}`}
                      data-hero-card
                      data-testid="hero-card"
                    >
                      {aura && <SupportAura key={aura.key} kind={aura.kind} amount={aura.amount} />}
                      {enemyStrike && (
                        <b className="hero-damage" key={enemyStrike.key}>
                          -{enemyStrike.amount}
                        </b>
                      )}
                      <div className="hero-portrait">
                        <span
                          className="hero-art"
                          data-hero-tile={heroSprite(player.classId).tile}
                          style={{
                            backgroundImage: `url(${HERO_BATTLE_SHEET})`,
                            backgroundSize: heroSprite(player.classId).size,
                            backgroundPosition: heroSprite(player.classId).position,
                          }}
                          role="img"
                          aria-label={`${player.name}的戰鬥立繪`}
                        />
                      </div>
                      <h3>
                        {player.name}
                        {player.evil && <em>（暗黑覺醒）</em>}
                      </h3>
                      <div className="hero-health">
                        <i style={{ width: `${(Math.max(0, player.hp) / player.maxHp) * 100}%` }} />
                      </div>
                      <span className="hero-hp">
                        {Math.max(0, player.hp)} / {player.maxHp} HP
                        {player.shield > 0 && <em className="hero-shield"> 🛡 {player.shield}</em>}
                      </span>
                      <div className="status-pills">
                        {Object.entries(player.statuses || {})
                          .filter(([, v]: any) => v && ((typeof v === "number" && v > 0) || typeof v === "object"))
                          .map(([k]: any) => (
                            <span key={k}>
                              {({
                                burn: "燃燒",
                                poison: "劇毒",
                                guard: "鐵壁",
                                invulnerable: "無敵",
                                clumsy: "手忙腳亂",
                                empower: "強效待發",
                                meteorCharge: "蓄力中",
                              } as Record<string, string>)[k] ?? k}
                            </span>
                          ))}
                      </div>
                    </div>
                    </div>
                    {combat.phase === "won" ? (
                      <div className="arena-outcome">
                        <Trophy size={25} />
                        <div>
                          <h3>
                            {isFinal
                              ? "撒旦倒下了。別西卜：「你們先出去一下。」"
                              : isChapterBoss(here)
                                ? `🎉 ${chapter.short}的關底 Boss 倒下了！`
                                : "戰鬥勝利"}
                          </h3>
                          <p>
                            {isFinal
                              ? "莉莉絲收到父王的平安信，和一份全新的王位繼承權切結書。"
                              : `拾取戰利品，獲得或升級一招技能並恢復 ${BATTLE_HEAL[active.type] ?? BATTLE_HEAL.battle} HP。`}
                          </p>
                        </div>
                        {isFinal ? (
                          <span className="arena-outcome-actions">
                            <button
                              className="secondary-button"
                              onClick={() => setEnding(true)}
                              data-testid="watch-ending"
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
                          <button className="primary-button" onClick={leaveBattle}>
                            {isChapterBoss(here) ? "🎉 章節結算" : "回到地圖"} <ArrowRight size={16} />
                          </button>
                        )}
                      </div>
                    ) : combat.phase === "lost" || player.hp <= 0 ? (
                      <div className="arena-outcome lost" data-testid="defeat-panel">
                        <Skull size={27} />
                        <div className="defeat-copy">
                          <h3>你倒下了，但蜜月還在繼續。</h3>
                          {(() => {
                            const roast = defeatRoast(step, combat.turn);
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
                  <RouteMap
                    route={route}
                    canPick={completed && player.hp > 0 && !modalOpen}
                    onPick={goTo}
                    headline={
                      player.hp <= 0
                        ? "你倒下了……"
                        : completed
                          ? !here
                            ? "點擊發光的節點出發！"
                            : "這一站完成，選擇下一步！"
                          : `${NODE_KINDS[here?.type ?? "battle"]?.icon ?? ""} 進行中：${active.name}`
                    }
                  />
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
                        <span>›</span>莉莉絲向你展示了「賞金」的概念。
                      </p>
                      <p>
                        <span>›</span>你獲得兩招技能，強弱由命運決定。
                      </p>
                      <p>
                        <span>›</span>
                        {!here
                          ? "別西卜的位置：魔王城的豪華套房。"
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
                  // Off the battlefield (map, events, shops, shrine, camp) the
                  // dock is a read-only loadout: no cooldown masks.
                  skill={combat && !completed ? s : { ...s, cooldownLeft: 0 }}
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
      {medalToast[0] && ACHIEVEMENTS_BY_ID[medalToast[0]] && (
        <div className="medal-toast" role="status" key={medalToast[0]} data-testid="medal-toast">
          <span className="medal-toast-icon">{ACHIEVEMENTS_BY_ID[medalToast[0]].icon}</span>
          <span>
            <small>🏅 成就解鎖！</small>
            <b>【{ACHIEVEMENTS_BY_ID[medalToast[0]].title}】</b>
            <em>{ACHIEVEMENTS_BY_ID[medalToast[0]].formula}</em>
          </span>
        </div>
      )}
      {camp && player && (
        <Modal title={`🔥 ${here?.name ?? "營火"}`} kicker="CAMPFIRE · 別西卜留下的野餐墊">
          <p className="modal-intro">
            營火旁還有別西卜吃剩的棉花糖。休息一下，或把一招技能磨得更鋒利（Lv+1，擲骰決定增加多少）。
          </p>
          <div className="camp-options">
            <button className="event-choice" onClick={campRest} data-testid="camp-rest">
              <span className="event-choice-key">A</span>
              <b>烤棉花糖休息</b>
              <span>
                回復 {Math.round(CAMP_HEAL * 100)}% 最大 HP（{Math.min(player.maxHp - player.hp, Math.round(player.maxHp * CAMP_HEAL))} HP）
              </span>
            </button>
          </div>
          <p className="modal-intro camp-train-title">B · 磨技能：選一招升級（本章上限 Lv.{levelCap}）</p>
          <div className="replace-grid">
            {player.skills.map((s: any) => (
              <SkillCard
                key={s.id}
                skill={{ ...s, cooldownLeft: 0 }}
                compact
                player={player}
                actionLabel={(Number(s.level) || 1) >= levelCap ? `已達 Lv.${levelCap} 上限` : "升級"}
                disabled={(Number(s.level) || 1) >= levelCap}
                locked={isLocked(s)}
                onClick={() => campTrain(s.id)}
              />
            ))}
          </div>
        </Modal>
      )}
      {chapterClear != null && (
        <div className="chapter-clear" role="dialog" aria-modal="true" data-testid="chapter-clear">
          <div className="chapter-clear-card">
            <span className="chapter-clear-burst" aria-hidden="true">🎉</span>
            <h2>
              第{chapterClear === 1 ? "一" : "二"}章《{chapterInfo(chapterClear).short}》通關！
            </h2>
            <p className="chapter-clear-next">
              踏入【{chapterInfo(chapterClear + 1).title}】
            </p>
            <p className="chapter-clear-sub">{chapterInfo(chapterClear + 1).tagline}</p>
            <ul className="chapter-clear-carry">
              <li>
                ❤️ HP {player?.hp}
                {chapterHealAmount(player) > 0 && <> → {player.hp + chapterHealAmount(player)}</>} / {player?.maxHp}
                {chapterHealAmount(player) > 0 && <small>（章節間休整 +{Math.round(CHAPTER_HEAL * 100)}%）</small>}
              </li>
              <li>🪙 金幣 {gold}</li>
              <li>🩸 灌鉛魔骰 ×{itemCount(player?.items, "bloodDie")}</li>
              <li>⚔️ 技能 {player?.skills?.length} 招 · 融合 {fusions.length} 招</li>
            </ul>
            <button className="primary-button" onClick={enterNextChapter} data-testid="enter-next-chapter">
              全部繼承，前往下一章 <ArrowRight size={18} />
            </button>
          </div>
        </div>
      )}
      {medals && (
        <Modal
          title="🏆 皇家冒險者勳章牆"
          kicker={`ACHIEVEMENTS · ${readAchievements().length} / ${ACHIEVEMENTS.length}`}
          onClose={() => setMedals(false)}
          wide
        >
          {ACHIEVEMENT_GROUPS.map(group => (
            <section key={group.id} className="medal-group" data-medal-group={group.id}>
              <h3 className="medal-group-title">{group.title}</h3>
              <div className="medal-wall" data-testid="medal-wall">
                {ACHIEVEMENTS.filter(a => a.group === group.id).map(a => {
                  const got = readAchievements().includes(a.id);
                  const secret = a.hidden && !got;
                  return (
                    <div
                      key={a.id}
                      className={`medal ${got ? "is-unlocked" : ""} ${a.legend ? "is-legend" : ""} ${secret ? "is-secret" : ""}`}
                      data-medal={a.id}
                    >
                      <span className="medal-icon">{got ? a.icon : secret ? "❓" : "🔒"}</span>
                      <b>【{secret ? "？？？" : a.title}】</b>
                      <em>{secret ? "隱藏成就" : a.formula}</em>
                      <small>{secret ? `謎語：${a.riddle}` : a.hint}</small>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
          <button className="primary-button centered" onClick={() => setMedals(false)}>
            關閉勳章牆
          </button>
        </Modal>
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
          ending={endingId}
          heroName={hero}
        />
      )}
      {vaultOpen && (
        <SaveVault
          key={slotTick}
          canSave={!saveBlocked()}
          saveBlockedReason={saveBlocked()}
          gold={mode === "adventure" ? gold : null}
          autoSave={mode === "adventure" ? null : savedRun}
          onSave={saveToSlot}
          onLoad={loadRun}
          onUnlock={() => unlockSlot(false)}
          onClose={() => setVaultOpen(false)}
        />
      )}
      {newRunConfirm && (
        <Modal title="開新局？" kicker="NEW ADVENTURE" onClose={() => setNewRunConfirm(false)}>
          <p className="modal-intro" data-testid="new-run-confirm">
            你還有一場未完成的冒險進度，要繼續舊進度，還是放棄它開啟新的一局？
          </p>
          {savedRun && (
            <p className="new-run-summary" data-testid="new-run-summary">
              ⏱ 自動存檔：{savedRun.player?.heroName || "無名冒險者"} · 第 {savedRun.route?.chapter ?? 1} 章 · ❤️ {savedRun.player?.hp}/{savedRun.player?.maxHp} · 🪙 {savedRun.gold}
            </p>
          )}
          <div className="modal-actions new-run-actions">
            <button
              type="button"
              className="primary-button"
              data-testid="continue-old-run"
              onClick={() => {
                setNewRunConfirm(false);
                if (savedRun) loadRun(savedRun);
                else openVaultForLoad();
              }}
            >
              📂 繼續舊進度
            </button>
            <button
              type="button"
              className="secondary-button danger-action"
              data-testid="confirm-new-run"
              onClick={() => {
                setNewRunConfirm(false);
                begin();
              }}
            >
              ⚔️ 確定開新局
            </button>
            <button
              type="button"
              className="secondary-button"
              data-testid="cancel-new-run"
              onClick={() => setNewRunConfirm(false)}
            >
              取消
            </button>
          </div>
          <button
            type="button"
            className="text-link new-run-vault"
            data-testid="new-run-open-vault"
            onClick={() => {
              setNewRunConfirm(false);
              openVaultForLoad();
            }}
          >
            或打開 9 格皇家存檔庫，選別的槽位讀檔 →
          </button>
        </Modal>
      )}
      {menuOpen && (
        <div className="royal-drawer-backdrop" onClick={() => setMenuOpen(false)}>
          <aside
            className="royal-drawer"
            role="dialog"
            aria-label="皇家選單"
            onClick={e => e.stopPropagation()}
            data-testid="royal-drawer"
          >
            <header>
              <b>☰ 皇家選單</b>
              <button type="button" className="icon-button" onClick={() => setMenuOpen(false)} aria-label="關閉選單">
                ✕
              </button>
            </header>
            {[
              ["📜 皇家設定集", () => setCodex(true)],
              ["🏆 成就勳章", () => setMedals(true)],
              ["📖 冒險指南", () => setRules(true)],
              ["🎬 重看序章", () => setPrologue(true)],
              ...(mode === "adventure" ? [["💾 存檔 / 讀檔", () => setVaultOpen(true)]] : []),
              ...(mode === "selection" && hasSaves ? [["📂 讀取存檔", openVaultForLoad]] : []),
              ...(mode !== "title" ? [["🏠 返回封面首頁", toTitle]] : []),
            ].map(([label, go]) => (
              <button
                key={label as string}
                type="button"
                className="royal-drawer-item"
                onClick={() => {
                  setMenuOpen(false);
                  (go as () => void)();
                }}
              >
                {label as string}
              </button>
            ))}
          </aside>
        </div>
      )}
      {codex && (
        <RoyalCodex
          onClose={() => setCodex(false)}
          cgUnlocked={codexCgUnlocked({
            medals: readAchievements().length,
            dev: devUnlocked,
            history: readClearHistory(),
          })}
        />
      )}
      {popups[0] && !modalBusy && (
        <RomancePopup
          key={popups[0]}
          kind={popups[0]}
          heroName={hero}
          onClose={() => setPopups(list => list.slice(1))}
        />
      )}
      {prologue && mode !== "adventure" && (
        <PrologueComic
          onFinish={() => {
            setPrologue(false);
            if (prologueToLobby || mode === "selection") setMode("selection");
            setPrologueToLobby(false);
            try {
              globalThis.localStorage?.setItem(PROLOGUE_SEEN_KEY, "1");
            } catch {
              /* private mode */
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
                選擇一招本職技能學習或重擲升級。另獲得 {BATTLE_GOLD[active.type] ?? 30}{" "}
                金幣，恢復 {BATTLE_HEAL[active.type] ?? BATTLE_HEAL.battle} HP。同招技能本章最多 Lv.{levelCap}。
              </p>
              <div className="replace-grid">
                {(player.evil
                  ? ["shadowlash", "siphon"]
                  : character.skills
                ).map((id: string) => {
                  const owned = player.skills.find((s: any) => s.id === id);
                  const capped = !!owned && (Number(owned.level) || 1) >= levelCap;
                  return (
                    <div className="reward-pick" key={id}>
                      <SkillCard
                        player={player}
                        planning
                        skill={{
                          // Owned: preview the real card (quality ×0.7/×1/×1.5,
                          // Lv bonus). New: the 一般品質 (×1) baseline.
                          ...(owned ?? makeSkill(id, diceResult(2, 4))),
                          cooldownLeft: 0,
                          level: owned?.level ?? 1,
                          rollHint: owned
                            ? `🎲 點擊擲骰 → 升到 Lv.${Math.min(levelCap, (Number(owned.level) || 1) + 1)}`
                            : "🎲 點擊擲骰，決定這招的品質",
                        }}
                        onClick={() => rollReward(id)}
                        disabled={capped}
                      />
                      {capped && (
                        <span className="reward-capped">📏 已達本章上限 Lv.{levelCap}</span>
                      )}
                    </div>
                  );
                })}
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
      {shop && (
        <Modal
          title={shop.emergency ? "🛵 阿財緊急外送窗口" : `【${MERCHANT.name}】`}
          kicker={shop.emergency ? "EMERGENCY DELIVERY · 吃醋連鎖保底" : "BLACK MARKET · 不開發票"}
          wide
        >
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
            kicker="撒旦 × 別西卜 放閃目擊情報"
            wide={Boolean(eventOutcome?.needsReplace)}
          >
            <div className="road-event" data-road-event={ev.id}>
              {!eventOutcome ? (
                <>
                  <div className="road-event-scene">
                    <span className="road-event-icon" aria-hidden="true">
                      <EventIcon size={34} />
                    </span>
                    <p className="road-event-line">「{withHero(ev.line, hero)}」</p>
                  </div>
                  <p className="modal-intro">{withHero(ev.note, hero)}</p>
                  <div className="event-options">
                    {ev.choices.map((choice, i) => {
                      const check = roadChoiceAvailability(
                        player,
                        ev.id,
                        choice.id,
                        gold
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
                      <DiceResult roll={eventOutcome.roll} check={eventOutcome.check} />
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
            目前冒險與瀏覽器存檔將被重設。你可以重新選擇職業，別西卜的蜜月則不受影響。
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
