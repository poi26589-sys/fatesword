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
import { battleRolls } from "../systems/rollEngine.js";
import {
  createCombat,
  enemyIntent,
  createPlayer,
  corruptPriest,
  sanctifyPriest,
  getAvailableFusions,
  makeSkill,
  canUseBattleItem,
  persuade,
  persuadeTarget,
  PERSUADE_AFFINITY,
  monsterTip,
  normaliseRoll,
  useBattleItem,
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
  avatarFor,
} from "../components/game/GameUI";
import ShrineFlow from "../components/game/ShrineFlow";
import {
  VFX_AFRICA_CLOUD,
  VFX_EUROPE_HALO,
  VFX_WHITE_PLATE,
  VFX_HEART_ATTACK,
  battleHero,
  endingCg,
  monsterArt,
} from "../components/game/assets";
import {
  AffinityBar,
  RomanceModeTag,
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
  MONSTERS,
  monsterClan,
} from "../data/cast.js";
import {
  SUNGLASSES_KEY,
  applyAffinity,
  jealousyRescue,
  chapterStartPerks,
  merchantSurcharge,
  monsterTalkBonus,
  newRomance,
  romanceOf,
} from "../systems/affinity.js";
import {
  codexCgUnlocked,
  determineEnding,
  ENDINGS,
  WEDDING_STYLES,
  clearMedals,
  defaultWeddingStyle,
  hardlineAvailable,
  needsWeddingStyle,
  recordMask,
  recordRouteStyles,
  readClearHistory,
  recordClear,
  mergeRunStats,
  newRunStats,
  recordRunRoute,
  takeUnluckyBonus,
  type EndingId,
  unlockedEndings,
} from "../systems/endings.js";
import { CAMP_RULES, CHAPTER_REST_HEAL } from "../data/balance.js";
import { BATTLE_ITEM_LIST } from "../data/battleItems.js";
import { takeFate } from "../systems/fate.js";
import { crossChances, grantForbiddenBook, isCrossClass, rollCrossPlan, spendCross } from "../systems/crossClass.js";
import { BATTLE_GOLD, CAP_REFUND_GOLD, NEXT_RUN_BONUS, START_GOLD, TIMECARD_GOLD, battleGold, supplyFor } from "../data/economy.js";
import { bankRunBonus, readDeaths, recordDeath, setUndying, takeRunBonus, undyingEnabled } from "../systems/deathLog.js";
import { noteHiddenChoice } from "../systems/hiddenEnding.js";
import { bestTitle, withRunPerks } from "../systems/runPerks.js";
import ChapterOpening from "../components/game/ChapterOpening";
import { useInputLock } from "../components/game/InputLock";
import DefeatDialog, { type DeathReport } from "../components/game/DefeatDialog";
import { MedalBadge, MedalWall, medalCount } from "../components/game/MedalWall";
import { enemyTaunt } from "../data/enemyTaunts.js";
import { statusPills } from "../data/statusLabels.js";
import { DEBT_FOE, bookFight, planFight } from "../systems/bookings.js";
import { SkillArt } from "../components/game/SkillArt";
import SkillVfx, { SupportAura } from "../components/game/SkillVfx";
import { VFX_TIMING, planVfx, type VfxPlan } from "../systems/skillVfx.js";
import { flashFx, type FxFlash } from "../systems/battleFx.js";
import BattleFx from "../components/game/BattleFx";
import PersuadeScene from "../components/game/PersuadeScene";
import { PRIEST_TRIAL_SECONDS } from "../systems/shrineTargets.js";
import {
  clearCheckpoint,
  clearSave,
  endingPending,
  readCheckpoint,
  readSave,
  saveSummary,
  writeCheckpoint,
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
  MASTERY_GOAL,
  MAX_SKILL_LEVEL,
  formatStack,
  gainExp,
  goddessNap,
  faceFromRoll,
  isMaxLevel,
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
  purchaseAffinity,
  sellItem,
  spendVouchers,
  openShop,
  refreshShop,
  restockChain,
  emergencyShop,
  priceFor,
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
import EndingComic, { EndingReplay } from "../components/game/EndingComic";
import { CLASS_QUIPS } from "../data/story.js";
import { ROAD_EVENTS_BY_ID } from "../data/roadEvents.js";
import {
  applyRoadEventChoice,
  buildEventDeck,
  cleansePending,
  goddessHint,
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
  SIGHT_LAYERS,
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
  CONDITIONAL_COUNT,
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
import "../components/game/v7.css";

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
/** 序章教學靶子 is fought once per browser. */
const TUTORIAL_SEEN_KEY = "fatesword.tutorialSeen";
/** 嘴遁檢定: two rounds of 雞同鴨講 while the dice roll, then the result stays readable. */
const PERSUADE_TIMING = { land: 2200, done: 4200 };
/** 考勤表津貼 and 松鼠的分期付款 (v7 SQ-26). */
const LOAN = { gold: 30, hp: 15 };
/** 端水大師 (三人好感皆為正數) red envelope; ACH-02 安慰金. */
const LIGHTBULB_GOLD = NEXT_RUN_BONUS.lightbulb;
const ZERO_BONUS = NEXT_RUN_BONUS.zero;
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
    crossPlan: rollCrossPlan(),
    items: readAchievements().includes("leek") ? { leekCoupon: 1 } : {},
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
/** 營火休整站: heal share of max HP. */
const CAMP_HEAL = CAMP_RULES.heal;
/** 章節間休整 (40% 最大 HP＋安全存檔點). */
const CHAPTER_HEAL = CHAPTER_REST_HEAL;
function chapterHealAmount(p: any) {
  if (!p) return 0;
  return Math.max(0, Math.min(p.maxHp - p.hp, Math.round(p.maxHp * CHAPTER_HEAL)));
}
/** Post-battle mending: a scratch after normal fights, more after elites / bosses. */
/** 「（魔物(中式)好感度：檢定 +1）」 when it changes a 嘴遁檢定. */
function talkNote(player: any, chapter: number) {
  const bonus = monsterTalkBonus(player, chapter);
  return bonus ? `（${monsterClan(chapter).name}好感度：檢定 ${bonus > 0 ? "+" : ""}${bonus}，已計入）` : "";
}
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

/** Who opened the prologue decides where skipping or finishing it leads. */
export type PrologueSource = "start" | "replay";
export function modeAfterPrologue(source: PrologueSource, mode: HomeMode): HomeMode {
  return source === "start" ? "selection" : mode;
}
function prologueExitLabel(source: PrologueSource, mode: HomeMode) {
  if (source === "start") return "前往選擇冒險者・踏上征途";
  return mode === "title" ? "看完了・返回首頁" : "看完了・返回選角";
}

// `props` is loose: the router passes its own route props too.
export default function Home(props: object = {}) {
  const initialMode: HomeMode = (props as { initialMode?: HomeMode }).initialMode ?? "title";
  const [selected, setSelected] = useState("swordsman");
  // v1.2: the site opens on the 封面首頁 (title), then 職業大廳 (selection).
  const [mode, setMode] = useState<HomeMode>(initialMode);
  // v1.3 開場流程: 封面 →「開始新冒險」→ 序章 → 選擇你的冒險者.
  // "start": played by 「開始新冒險」, so finishing or skipping it opens the class
  // lobby. "replay": 「重看序章」, which only closes over the page it was opened on.
  const [prologue, setPrologue] = useState<PrologueSource | null>(null);
  // 「跳過序章」 lies right over 「返回封面首頁」: the rest of a double click must
  // not land on the page that appears under it.
  const prologueLock = useInputLock(prologue ? "prologue" : "page");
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
  /** 補給「練功筆記」: choosing which skill gets the 熟練度. */
  const [supplyPick, setSupplyPick] = useState(false);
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
  const [fxFlashes, setFxFlashes] = useState<{ list: FxFlash[]; key: number }>({ list: [], key: 0 });
  const [enemyStrike, setEnemyStrike] = useState<{ amount: number; key: number } | null>(null);
  const [savedRun, setSavedRun] = useState<SaveData | null>(() => readSave());
  const [pity, setPity] = useState(() => readPity());
  // v1.0: adventurer name (3～6 字), 皇家設定集, romance pop-ups, ending branch.
  const [heroName, setHeroName] = useState(() => readHeroName());
  const [codex, setCodex] = useState<false | "files" | "endings">(false);
  // 重溫結局: a view-only overlay, never part of the run (see EndingReplay).
  const [endingReplay, setEndingReplay] = useState<EndingId | null>(null);
  const closeEndingReplay = useCallback(() => setEndingReplay(null), []);
  const [popups, setPopups] = useState<RomancePopupKind[]>([]);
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
  const [endingNotes, setEndingNotes] = useState<string[]>([]);
  // v7: 章節開場 CG, 陣亡視窗, and the three questions asked at key moments.
  const [chapterOpening, setChapterOpening] = useState<number | null>(null);
  const [death, setDeath] = useState<DeathReport | null>(null);
  const deathNoted = useRef(false);
  /** What cost HP last at the altar, for the 陣亡視窗. */
  const shrineHurt = useRef<"trial" | "sacrifice">("sacrifice");
  const [undying, setUndyingOn] = useState(undyingEnabled);
  const [styleAsk, setStyleAsk] = useState(false);
  const [hardlineAsk, setHardlineAsk] = useState<string | null>(null);
  const [vipAsk, setVipAsk] = useState<string | null>(null);
  const [liveRoll, setLiveRoll] = useState<any>(null);
  /** 💬 嘴遁檢定 dialog: its two dice are the only ones on screen meanwhile. */
  const [persuadeCheck, setPersuadeCheck] = useState<{
    roll: any;
    target: number;
    rolling: boolean;
    /** Who the hero is talking to, and how it ends (shown once the dice land). */
    foe: { name: string; src: string };
    won: boolean;
    note: string;
  } | null>(null);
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
  /** Store a new player object everywhere at once. */
  function commit(next: any) {
    playerRef.current = next;
    setPlayer(next);
  }
  /** 女神的加碼／懲罰: a queued fate bends the next honest roll. */
  function fateRoll<T extends { total: number; dice: [number, number] }>(roll: T): T {
    if (forced != null || !playerRef.current) return roll;
    const bent = takeFate(playerRef.current, roll as any);
    if (bent.fate) commit(bent.player);
    return bent.roll as unknown as T;
  }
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
    chapterOpening != null ||
    death ||
    styleAsk ||
    hardlineAsk ||
    vipAsk ||
    medals ||
    codex ||
    popups.length > 0 ||
    persuadeCheck
  );
  // Pop-ups that can open while the altar is on stage: they lock it underneath.
  const shrineCovered = !!(
    shrine &&
    (rules || fusionBook || skillDetail || resetConfirm || codex || medals || vaultOpen || death || dev || popups.length > 0)
  );
  // Leaving the altar: the last clicks must not walk the hero across the map.
  const stageLock = useInputLock(shrine ? "shrine" : "field");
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
    name: combat?.tutorial ? "序章・教學靶場" : route.chapter === 1 ? "王宮・出發" : chapter.title,
    subtitle: route.chapter === 1 ? "委託的開始" : chapter.tagline,
  };
  const isFinal = isFinalNode(here);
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
      shop,
      merchantPending,
    });
    setSavedRun(kept ? readSave() : null);
  }, [player, route, completed, combat, gold, eventId, mode, shop, merchantPending]);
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
    if (fresh.includes("zeroMiracle")) {
      bankRunBonus(ZERO_BONUS);
      setTimeout(() => setToast(`🥚 黑市商人：「0 點？！……這 ${ZERO_BONUS} 金下局帶走吧，別說是我給的。」`), 1200);
    }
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
    affinity?: { id: string; delta: number; chapter?: number }[];
    triggers?: string[];
    achievements?: string[];
  }) {
    if (result.affinity?.length)
      setToast(
        result.affinity
          .map(c => ({ ...c, who: c.id === MONSTERS.id ? { ...MONSTERS, ...monsterClan(c.chapter ?? 1) } : CAST[c.id as keyof typeof CAST] }))
          .map(c => `${c.who?.icon ?? ""} ${c.who?.name ?? c.id} ${c.delta > 0 ? "+" : ""}${c.delta}`)
          .join("　")
      );
    const kinds = (result.triggers ?? []).filter((t): t is RomancePopupKind =>
      ["lilithMax", "jealousy", "heart", "cheerleader", "goddessAngry"].includes(t)
    );
    if (kinds.length)
      setTimeout(() => {
        setPopups(list => [...list, ...kinds]);
      }, 500);
    if (result.achievements?.length) setTimeout(() => award(result.achievements!), 700);
  }
  /** Shift faction affinity right now (gifts, dev panel). */
  function shiftAffinity(deltas: Record<string, number>) {
    const current = playerRef.current;
    if (!current) return;
    const applied = applyAffinity(current, deltas, route.chapter);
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
      setTimeout(() => setToast(`🥲 也太倒楣了吧 QAQ：非酋補償金 +${NEXT_RUN_BONUS.unlucky} 金幣，下局開局入帳！`), 1300);
    }
  }
  /** Endings the gallery and the medal wall may replay. */
  const endingsUnlocked = () => unlockedEndings(readAchievements(), readClearHistory());
  /** Final boss down: pick the ending, store the clear, award its medals. */
  function finishRun() {
    const p = playerRef.current;
    if (!p) return;
    // Already recorded: 「觀看結局」 only opens the page again.
    if (p.ended) {
      setEnding(true);
      return;
    }
    const history = readClearHistory();
    const medals = Number(p?.runStats?.medals) || 0;
    // 世紀婚禮: the couple asks which style before the curtain rises.
    if (needsWeddingStyle(p, { history, medals })) {
      setStyleAsk(true);
      return;
    }
    const id = determineEnding(p, { history, medals });
    setEndingId(id);
    const earned = clearMedals(p);
    const notes: string[] = [];
    if (earned.includes("lightbulb")) {
      // This purse is closed: the red envelope waits for the next run.
      bankRunBonus(LIGHTBULB_GOLD);
      notes.push(`🏮 三方一致同意頒發「最佳調解委員會主委」獎狀，下一輪起始金 +${LIGHTBULB_GOLD}！`);
    }
    if (recordRouteStyles(p?.runStats?.path ?? [])) earned.push("explorer");
    const clear = recordClear(p, { ending: id, medals });
    // Only now, with the ending stored, may the run in progress go away.
    commit({ ...p, ended: true });
    clearSave();
    setSavedRun(null);
    award([...earned, ...clear.medals]);
    setEndingNotes(notes);
    closeRunRecord(p);
    clearCheckpoint();
    setEnding(true);
  }
  /** Open the ending a moment later, unless another run was loaded meanwhile. */
  function scheduleEnding(ms: number) {
    const runId = playerRef.current?.runStats?.runId;
    setTimeout(() => {
      const p = playerRef.current;
      if (p && !p.ended && p.runStats?.runId === runId && isFinalNode(routeNode(routeRef.current))) finishRun();
    }, ms);
  }
  function chooseWeddingStyle(id: string) {
    setStyleAsk(false);
    commit({ ...playerRef.current, weddingStyle: id });
    finishRun();
  }
  /**
   * 吃醋連鎖保底: after every finished step, look at the road ahead again. No
   * 黑市 left while 撒旦 is jealous → 阿財 delivers; the 108 本 in the bag but
   * no 奇遇 left → the 撒旦傳令官 flies in (see jealousyRescue).
   */
  useEffect(() => {
    if (mode !== "adventure" || !player || player.hp <= 0 || !completed || isFinal) return;
    if (popups.length || shop || eventOpen || camp || shrine || reward || ending) return;
    if (chapterOpening != null || chapterClear != null || hardlineAsk || vipAsk) return;
    if (combat && combat.phase !== "won") return;
    const r = romanceOf(player);
    const surcharge = merchantSurcharge(r);
    const help = jealousyRescue(player, {
      chapter: route.chapter,
      merchantAhead: typeAhead(route, "merchant"),
      eventAhead: typeAhead(route, "event"),
      gold,
      bookPrice: priceFor("loveBook", player.items ?? {}, surcharge),
      shadesPrice: priceFor("sunglasses", player.items ?? {}, surcharge),
    });
    if (!help) return;
    // A short wait lets the red-alert pop-up (500 ms) come first.
    const timer = setTimeout(() => {
      if (help === "herald") {
        setToast("🦇 撒旦傳令官從窗外飛了進來：「書……書帶來了嗎？！」");
        openRoadEvent("herald");
        return;
      }
      setMerchantNote(
        help === "shades"
          ? "🛵 黑市商人阿財騎著掃帚緊急外送：「外面到處都在放閃？抗閃光墨鏡，最後一副！」"
          : "🛵 黑市商人阿財騎著掃帚緊急外送：「聽說撒旦吃醋了？《108 姿勢》限時供應！」"
      );
      setMerchantPicking(false);
      setMerchantPending(null);
      setShop(emergencyShop(r, player.items ?? {}, surcharge));
    }, 650);
    return () => clearTimeout(timer);
  }, [mode, player, route, completed, gold, popups.length, shop, eventOpen, camp, shrine, reward, ending, chapterOpening, chapterClear, hardlineAsk, vipAsk, combat?.phase]);
  // Target picking ends with the player's turn.
  useEffect(() => {
    if (!combat || combat.phase !== "player") setAiming(null);
  }, [combat?.phase]);
  // v1.1 彈窗佇列: romance pop-ups wait until no other dialog is open.
  const modalBusy = Boolean(
    reward || eventOpen || shop || ending || resetConfirm || newRunConfirm ||
      rules || medals || codex || fusionBook || skillDetail || menuOpen || vaultOpen || endingReplay ||
      chapterOpening != null || death || styleAsk || hardlineAsk || vipAsk
  );
  // A defeat closes the run too (route history for the QAQ medal), counts in
  // the 全域死亡統計 and opens the 陣亡視窗.
  const dead = mode === "adventure" && !!player && !ending && (combat?.phase === "lost" || player.hp <= 0);
  useEffect(() => {
    if (!dead) {
      deathNoted.current = false;
      setDeath(null);
      return;
    }
    if (deathNoted.current) return;
    deathNoted.current = true;
    const lost = combat?.phase === "lost";
    const boss = lost ? combat.enemies.find((e: any) => e.rank === "boss") : null;
    const record = recordDeath({ bossId: boss?.id ?? null });
    const sugar = lost && combat.deathCause === "heart";
    closeRunRecord(player);
    award([...record.medals, ...(sugar ? ["dogFood"] : [])]);
    setUndyingOn(undyingEnabled());
    const names = lost ? combat.enemies.filter((e: any) => e.hp > 0).map((e: any) => e.name).join("、") : "";
    const bosses = readDeaths().bosses;
    setDeath({
      total: record.total,
      bossId: boss?.id ?? null,
      cause: sugar ? "糖分與閃光過載" : names
          ? `被${names}擊敗`
          : lost
            ? "和敵人同歸於盡"
            : shrineHurt.current === "trial"
              ? "倒在命運祭壇的試煉裡"
              : "在命運祭壇獻祭過頭",
      line: record.line ?? defeatRoast(step, combat?.turn ?? 0),
      sandbag: ["chickenboss", "foxboss", "satanboss"].every(id => Number(bosses[id]) > 0),
    });
  }, [dead]);
  // 【四職大雜燴宗師】: skills of all four classes in the bar at once.
  const barClasses = new Set((player?.skills ?? []).map((s: any) => SKILLS[s.id]?.classId));
  const fourClasses = CLASSES.every((c: any) => barClasses.has(c.id));
  useEffect(() => {
    if (!fourClasses) return;
    award(["fourClass"]);
    setToast("🍲 四職大雜燴：你已經忘記自己原本是什麼職業了。全技能基礎傷害 +3！");
  }, [fourClasses]);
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
    battleRolls.reset(); // fumble pity is per run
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
      battleRolls.roll({ forced })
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
      const p: any = withRunPerks(
        { ...createPlayer(selected, skills), heroName: cleanHeroName(heroName), ...newRunState() },
        readAchievements(),
        { undying: undyingEnabled() }
      );
      p.runStats = { ...p.runStats, ...openingRolls.current };
      openingRolls.current = { naturalRolls: 0, pairs: 0 };
      playerRef.current = p;
      setPlayer(p);
      // v1.0: every run gets its own random map.
      const freshRoute = startRoute(1, newRouteSeed());
      setRoute(freshRoute);
      setCompleted(true);
      setCombat(null);
      runRecorded.current = false;
      const comfort = takeRunBonus();
      const bonus = takeUnluckyBonus() + comfort;
      const purse = START_GOLD + bonus;
      setGold(purse);
      setInit(null);
      setMode("adventure");
      writeCheckpoint({ player: p, route: freshRoute, completed: true, combat: null, gold: purse, eventId: null, pity: readPity() });
      setToast(
        bonus
          ? `🥲 補償金 +${bonus} 金幣入帳！${cleanHeroName(heroName)}，這次會好運的（大概）。`
          : readAchievements().includes("naturalGod")
            ? "🍃 幸運微風吹過：機率女神說你今天手氣不錯喔～"
            : `冒險開始，${cleanHeroName(heroName)}，隨身帶了 ${START_GOLD} 金幣。命運不保證售後服務。`
      );
      if (tutorialSeen()) setChapterOpening(1);
      else startTutorial(p);
    }
  }
  function tutorialSeen() {
    try {
      return globalThis.localStorage?.getItem(TUTORIAL_SEEN_KEY) === "1";
    } catch {
      return true;
    }
  }
  /** 序章教學靶子【迷途小史萊姆】 (HP 30 ／ 攻擊 4): first run only, no loot. */
  function startTutorial(p: any) {
    const c = { ...createCombat(p, "strayslime", { chapter: 1, label: "序章・教學靶場" }), tutorial: true };
    setCompleted(false);
    setCombat(c);
    commit(c.player);
    setTarget(c.enemies[0]?.id);
  }
  function endTutorial() {
    try {
      globalThis.localStorage?.setItem(TUTORIAL_SEEN_KEY, "1");
    } catch {
      /* private mode */
    }
    const p = playerRef.current;
    commit({ ...p, hp: p.maxHp, shield: 0, statuses: {}, skills: p.skills.map((s: any) => ({ ...s, cooldownLeft: 0 })) });
    setCombat(null);
    setCompleted(true);
    setLiveRoll(null);
    setChapterOpening(1);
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
    setChapterOpening(null);
    setStyleAsk(false);
    setHardlineAsk(null);
    setVipAsk(null);
    setLiveRoll(null);
    setPopups([]);
    setAiming(null);
    setInit(null);
    if (s.pity) setPity(restorePity(s.pity));
    setPrologue(null);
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
    if (!s.completed && !s.combat && at?.type === "shrine") {
      setShrineTarget(null);
      setShrine(s.player.classId);
    }
    // The final boss was already beaten: go on to the ending that was missed.
    if (endingPending(s)) scheduleEnding(700);
    // A fight in progress (奇遇加戰) comes first: its event was already answered.
    if (!s.completed && !s.combat && at?.type === "event") {
      if (s.eventId && ROAD_EVENTS_BY_ID[s.eventId]) openRoadEvent(s.eventId);
      else {
        const draw = drawChapterEvent(s.player, s.route.chapter);
        setPlayer(draw.player);
        openRoadEvent(draw.eventId);
      }
    }
    runRecorded.current = false;
    if (!s.completed && !s.combat && at?.type === "camp") setCamp(true);
    // The stall that was open comes back with the same goods (no free restock).
    if (s.shop) {
      setShop(restockChain(s.shop, romanceOf(s.player), s.player?.items ?? {}, s.player?.bought));
      setMerchantPending(s.merchantPending ?? null);
      setMerchantNote("");
    } else if (!s.completed && !s.combat && at?.type === "merchant") setTimeout(openMerchant, 250);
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
    const checks = Boolean(ROAD_EVENTS_BY_ID[eventId]?.choices.find(c => c.id === choiceId)?.check);
    const honest = checks && !leadDie && forced == null ? takeFate(playerRef.current, rollDice()) : null;
    const outcome = applyRoadEventChoice(honest?.player ?? player, eventId, choiceId, {
      gold,
      chapter: route.chapter,
      heroName: hero,
      roll: () => {
        if (leadDie && !leadDieUsed) {
          leadDieUsed = true;
          return loadedDieRoll();
        }
        return (honest?.roll as any) ?? rollDice(forced);
      },
    });
    if (outcome.disabled) {
      setToast(outcome.message);
      return;
    }
    play(outcome.roll ? "dice" : "click");
    if (leadDieUsed) {
      outcome.player = countLoadedDie({
        ...outcome.player,
        items: consumeItem(outcome.player.items ?? player.items, "loadedDie"),
      });
      emitComicImpact("🎲 灌鉛骰子發威!!");
    }
    // A forced fight waits on the player until they step into it (reload-safe).
    if (outcome.fight) outcome.player = bookFight(outcome.player, outcome.fight);
    if (outcome.revealHint) {
      const locked = ACHIEVEMENTS.filter(a => a.code && !a.hidden && !readAchievements().includes(a.id));
      const tip = locked[Math.floor(Math.random() * locked.length)];
      if (tip) outcome.message += ` 🏅 成就提示：【${tip.title}】${tip.hint}。`;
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
    // The stranded 傳令官 visit is used up by an answer, not by opening it.
    if (eventId === "herald" && !typeAhead(route, "event"))
      commit({ ...playerRef.current, romance: { ...romanceOf(playerRef.current), heraldStranded: true } });
    romanceAftermath(outcome);
    setEventOutcome(outcome);
    // The node is done as soon as a choice lands, so a reload can't re-pick.
    setCompleted(true);
  }
  function closeRoadEvent() {
    setEventOpen(false);
    setEventOutcome(null);
  }
  /** Leave the event; some choices end in a fight right here. */
  function continueFromEvent() {
    const fight = eventOutcome?.fight;
    closeRoadEvent();
    if (!fight || !here) return;
    setCompleted(false);
    beginBattle(planFight(playerRef.current, { type: "event", chapter: here.chapter }, fight), here.chapter, "奇遇加戰");
  }
  /** Start the fight planFight() worked out (bookings, debt collector). */
  function beginBattle(plan: ReturnType<typeof planFight>, chapterId: number, label: string) {
    const c = createCombat(plan.player, plan.encounter, { chapter: chapterId, label, extra: plan.extra });
    setLiveRoll(null);
    setCombat(c);
    // A plain replace: used bookings must not linger on the page's copy.
    playerRef.current = c.player;
    setPlayer(c.player);
    setTarget(c.enemies.find((e: any) => e.hp > 0)?.id ?? null);
    if (plan.debt || plan.extra === DEBT_FOE) setTimeout(() => award(["debtor"]), 600);
  }

  // ---------------- 【黑市哥布林・阿財】 ----------------
  function openMerchant() {
    const bag = playerRef.current;
    setMerchantNote(
      itemCount(bag?.items, "leekCoupon") > 0
        ? "阿財：「是你啊，上次那個大盤子……咳，貴客！這次第一件算你 9 折，良心價。」"
        : bag?.knowsTheRules
          ? "阿財：「聽說你塞信封給貓頭鷹？嘿嘿，你很懂職場潛規則喔。」"
          : ""
    );
    setMerchantPicking(false);
    setMerchantPending(null);
    const r = romanceOf(playerRef.current);
    setShop(
      openShop(Math.random, playerRef.current?.items ?? {}, {
        romance: r,
        surcharge: merchantSurcharge(r),
        darkCloud: Boolean(bag?.darkCloud),
        maskBought: bag?.maskBought ?? null,
        bought: bag?.bought,
        chapter: route.chapter,
        hpRatio: bag?.maxHp ? bag.hp / bag.maxHp : 1,
      })
    );
    playSfx("gold");
  }
  function leaveMerchant() {
    // Once you walk away the goblin vanishes with his backpack.
    const emergency = Boolean(shop?.emergency);
    if (emergency) {
      const p = playerRef.current;
      const shades = romanceOf(p).heartMode;
      const id = shades ? "sunglasses" : "loveBook";
      const short = !itemCount(p.items, id) && gold < priceFor(id, p.items ?? {}, shop!.surcharge);
      commit({ ...p, romance: { ...romanceOf(p), [shades ? "shadesServed" : "rescueServed"]: short ? "short" : "done" } });
    }
    setShop(null);
    setMerchantPicking(false);
    setMerchantPending(null);
    setToast(emergency ? "🛵 阿財：「外送完成！五星好評喔～」" : MERCHANT.byeLine);
    // A 🛒 奇怪旅人 map node is done once you walk away from the stall.
    if (!emergency && here?.type === "merchant") setCompleted(true);
  }
  function refreshMerchant() {
    if (!shop) return;
    const next = refreshShop(shop, gold, Math.random, player?.items ?? {}, player?.bought);
    if (next.shop === shop) return;
    setShop(next.shop);
    setGold(next.gold);
    setMerchantNote("新貨上架！這批是剛從魔王城後門搬出來的。");
    play("dice");
  }
  /** 【條件機率大師】: three or more loaded dice (either kind) in one run. */
  function countLoadedDie(p: any) {
    const bloodDice = (Number(p.runStats?.bloodDice) || 0) + 1;
    if (bloodDice >= CONDITIONAL_COUNT) setTimeout(() => award(["conditional"]), 600);
    return { ...p, runStats: { ...(p.runStats ?? {}), bloodDice } };
  }
  /** Use up a held item: trial perks spend every stack, others one. */
  function useHeldItem(key: string) {
    const all = key === "flyerBonus" || key === "bananaPeel";
    setPlayer((p: any) => {
      let items = p.items || {};
      do items = consumeItem(items, key);
      while (all && itemCount(items, key) > 0);
      return key === "bloodDie" || key === "loadedDie" ? countLoadedDie({ ...p, items }) : { ...p, items };
    });
  }
  /** Everything any purchase does: vouchers, 好感度, run records. */
  function notePurchase(item: any, who: "self" | "gift" = "self") {
    const p = playerRef.current;
    commit(
      noteHiddenChoice(
        { ...p, items: spendVouchers(p.items ?? {}, item), bought: { ...(p.bought ?? {}), [item.id]: true } },
        `buy/${item.id}`
      )
    );
    const deltas: Record<string, number> =
      item.kind === "concealer"
        ? who === "gift"
          ? { lilith: p.classId === "mage" ? 5 : 3 }
          : { lilith: -2 }
        : (purchaseAffinity(item, p.classId) as Record<string, number>);
    if (Object.keys(deltas).length) {
      shiftAffinity(deltas);
      // Jealousy can fire right here: the 108 本 goes on the shelf at once.
      const now = playerRef.current;
      setShop(s => restockChain(s as Shop, romanceOf(now), now?.items ?? {}));
    }
  }
  function sellMerchant(offerId: string) {
    const p = playerRef.current;
    const sale = sellItem(offerId, p?.items ?? {});
    if (!sale) return;
    commit(noteHiddenChoice({ ...p, items: sale.items }, sale.offer.ledger));
    setGold(g => g + sale.gold);
    shiftAffinity(sale.offer.affinity as Record<string, number>);
    setMerchantNote(`${sale.offer.icon} 成交！+${sale.gold} 金。${sale.offer.quip}`);
    playSfx("gold");
  }
  function buyMerchant(id: string, who: "self" | "gift" = "self") {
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
    notePurchase(item, who);
    if (item.kind === "concealer") {
      if (who === "self") {
        const p = cleansePending(playerRef.current);
        commit({ ...p, hp: Math.min(p.maxHp, p.hp + (Number(item.heal) || 0)) });
        setMerchantNote(`🧴 遮瑕膏效果拔群：回復 ${item.heal} HP，負面狀態全消！莉莉絲：「那罐……是我的吧？」`);
      } else setMerchantNote(item.quip ?? "");
      return;
    }
    if (item.kind === "forbidden") {
      commit(grantForbiddenBook(playerRef.current));
      setMerchantNote(item.quip ?? "");
      emitComicImpact("🍽️ 鈔能力光環!!");
      setTimeout(() => award(["richPlate"]), 500);
      return;
    }
    if (item.kind === "mask") {
      const p = playerRef.current;
      const won = recordMask(item.id) ? ["maskCollector"] : [];
      if (p.darkCloud) {
        commit({ ...p, darkCloud: false, maskBought: item.id });
        won.push("eggSkin");
        setMerchantNote(`${item.icon} 敷上【${item.name}】……黑雲散去，水煮蛋肌復活！`);
        emitComicImpact("🥚 水煮蛋肌復活!!");
      } else {
        commit({ ...p, maskBought: item.id, items: addItem(p.items, item.stashKey!) });
        setMerchantNote(`${item.icon}【${item.name}】收進背包。印堂沒有發黑的話，莉莉絲好像很想要……`);
      }
      if (won.length) setTimeout(() => award(won), 500);
      return;
    }
    if (item.kind === "gift") {
      const heal = Number(item.heal) || 0;
      if (heal) {
        const base = playerRef.current;
        playerRef.current = { ...base, hp: Math.min(base.maxHp, base.hp + heal) };
        setPlayer(playerRef.current);
      }
      const now = playerRef.current;
      setMerchantNote(
        romanceOf(now).jealous && !romanceOf(now).bookDelivered && !itemCount(now?.items, "loveBook")
          ? `${item.icon}【${item.name}】已送出！……阿財臉色一變：「撒旦吃醋了？！快，《108 姿勢》我剛好有貨！」`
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
      setMerchantNote(item.quip ?? `【${item.name}】收進背包了。噓～用的時候自然會生效。`);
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
      const box = blindBoxSkill(playerRef.current, Math.random, {
        crossOk: crossChances(playerRef.current, route.chapter) > 0,
      });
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
    notePurchase(sale.item);
    // A copy of the same skill with a fresh roll, stacked right away.
    const copy = makeSkill(target.id, fateRoll(rollDice(forced)), target.permanentMultiplier || 1);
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
  function goTo(id: string, asked: { hardline?: boolean; vip?: boolean } = {}) {
    if (!completed || player.hp <= 0 || combat?.phase === "player") return;
    const nextRoute = moveTo(route, id);
    if (nextRoute === route) return;
    const target = nodeById(nextRoute, id)!;
    // 決戰前: 莉莉絲 ≥ 9 opens the 「強硬討伐」 dialogue.
    if (isFinalNode(target) && asked.hardline == null && hardlineAvailable(playerRef.current)) {
      setHardlineAsk(id);
      return;
    }
    if (target.type === "elite" && asked.vip == null && itemCount(player.items, "vipKey") > 0) {
      setVipAsk(id);
      return;
    }
    if (asked.hardline != null) commit({ ...playerRef.current, hardline: asked.hardline });
    play();
    setRoute(nextRoute);
    setCompleted(false);
    setCombat(null);
    // 路線序列 for the 也太倒楣了吧 QAQ check.
    const now = playerRef.current;
    const walked = {
      ...now,
      runStats: { ...(now.runStats ?? {}), path: [...(now.runStats?.path ?? []), target.type] },
    };
    setLiveRoll(null);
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
    if (target.type === "elite" && asked.vip) {
      commit({ ...playerRef.current, items: consumeItem(playerRef.current.items, "vipKey") });
      setCompleted(true);
      setToast(`🗝️ 刷開 VIP 員工秘密通道，直接繞過【${target.name}】！`);
      emitComicImpact("🗝️ 秘密通道!!");
      return;
    }
    if (["battle", "elite", "boss"].includes(target.type)) {
      // 莉莉絲 ≤ -3: a 皇家討債刺客 takes over one normal fight per chapter.
      const plan = planFight(playerRef.current, target);
      if (plan.debt) setToast("🧾 莉莉絲派來的皇家討債刺客擋住了去路：「欠王室的，連本帶利還來！」");
      beginBattle(plan, target.chapter, `第 ${target.layer} 步・${plan.debt ? "皇家討債刺客" : target.name}`);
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
    const p = { ...playerRef.current };
    const healed = chapterHealAmount(p);
    // 莉莉絲's 加班津貼 (+ the MAX 「一點點」心意) at every new chapter.
    const perks = chapterStartPerks(romanceOf(p));
    const notes = [...perks.notes];
    let purse = gold + perks.gold;
    p.hp = Math.min(p.maxHp, p.hp + healed + perks.heal);
    if (itemCount(p.items, "timecard") > 0) {
      purse += TIMECARD_GOLD;
      notes.push(`⏰ 考勤全勤津貼 +${TIMECARD_GOLD} 金`);
    }
    if (p.loanDue) {
      p.loanDue = false;
      if (purse >= LOAN.gold) {
        purse -= LOAN.gold;
        notes.push(`🐿️ 松鼠收回貸款 -${LOAN.gold} 金`);
      } else {
        p.hp = Math.max(1, p.hp - LOAN.hp);
        notes.push(`🐿️ 沒錢還貸款，被松鼠咬了 -${LOAN.hp} HP`);
      }
    }
    const nextRoute = nextChapterRoute(route);
    commit(p);
    setGold(purse);
    setRoute(nextRoute);
    setCompleted(true);
    // 安全存檔點 for the 陣亡視窗's 【讀取存檔】.
    writeCheckpoint({ player: p, route: nextRoute, completed: true, combat: null, gold: purse, eventId: null, pity: readPity() });
    setChapterOpening(nextRoute.chapter);
    setToast(
      `💾 章節休整：${healed > 0 ? `回復 ${healed} HP，` : ""}已自動存檔。${notes.length ? ` ${notes.join("；")}` : ""}`
    );
  }
  /** 營火休整站: heal, train one skill (熟練度), or just walk on. */
  function campRest() {
    const healed = Math.min(player.maxHp - player.hp, Math.round(player.maxHp * CAMP_HEAL));
    setPlayer((p: any) => ({ ...p, hp: Math.min(p.maxHp, p.hp + healed) }));
    setCamp(false);
    setCompleted(true);
    setToast(healed > 0 ? `🔥 烤棉花糖時間：回復 ${healed} HP。` : "🔥 HP 已滿，你只是單純烤了棉花糖。");
  }
  function campTrain(id: string) {
    const note = practiseSkill(id, CAMP_RULES.exp);
    if (!note) return;
    play("dice");
    setCamp(false);
    setCompleted(true);
    setToast(`🔥 ${note}`);
  }
  function campLeave() {
    setCamp(false);
    setCompleted(true);
    setToast("🔥 你對營火點點頭，繼續往前走。");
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
    // Basic attacks and fusions roll live; skill cards keep their own dice.
    const { state: ready, roll: live } = battleRoll(id === "basic" || fusions.some((f: any) => f.id === id));
    const next = useSkill(ready, id, aim, live);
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
    const before = combat;
    setTimeout(() => {
      if (live && typeof live === "object") setLiveRoll(live);
      settleBattle(next, before);
    }, done);
  }
  /** A live battle roll: relics, then queued fate. Forced dev rolls pass through. */
  function battleRoll(wanted: boolean): { state: any; roll: any } {
    if (forced != null) return { state: combat, roll: forced };
    if (!wanted) return { state: combat, roll: undefined };
    const natural = blessedRoll(battleRolls.roll(), combat.player);
    const bent = takeFate(combat.player, natural);
    if (!bent.fate) setTimeout(() => noteNaturalRoll(natural), 900);
    return { state: { ...combat, player: bent.player }, roll: bent.roll };
  }
  /** 💬 戰鬥嘴遁: once per fight, two dice against the foe's patience. */
  function tryPersuade() {
    if (!combat || combat.phase !== "player" || busy || modalOpen || combat.persuadeUsed) return;
    setAiming(null);
    setBusy(true);
    play("dice");
    const { state, roll } = battleRoll(true);
    const next = persuade(state, roll);
    setLiveRoll(null);
    if (!next.persuadeUsed) {
      // Frozen: the turn is lost before any dice are thrown.
      setTimeout(() => settleBattle(next, combat), 700);
      return;
    }
    // Dice tumble in the middle of the dialog, rest there, then the fight goes on.
    const living = combat.enemies.filter((e: any) => e.hp > 0);
    const foe = living.find((e: any) => e.id === target) ?? living[0];
    setPersuadeCheck({
      roll: normaliseRoll(roll),
      target: persuadeTarget(combat),
      rolling: true,
      foe: { name: foe.name, src: monsterArt(foe) },
      won: Boolean(next.persuaded),
      note: next.persuadeNote ?? "",
    });
    setTimeout(() => setPersuadeCheck(c => c && { ...c, rolling: false }), PERSUADE_TIMING.land);
    setTimeout(() => {
      setPersuadeCheck(null);
      settleBattle(next, combat);
    }, PERSUADE_TIMING.done);
  }
  /** Bag consumables: free action, one per turn. */
  function useBagItem(key: string) {
    if (!combat || busy || modalOpen || !canUseBattleItem(combat, key)) return;
    play("click");
    settleBattle(useBattleItem(combat, key, target), combat);
  }
  /** Land a finished action: state, damage pop, medals, victory, final ending. */
  function settleBattle(result: any, before: any) {
    const next = isFinal || result.tutorial ? result : monsterTip(result);
    const hpBefore = before.player.hp;
    {
      setCombat(next);
      setPlayer(next.player);
      setImpact(false);
      setBusy(false);
      // Enemy turn: the foes pounce from the right and the hero takes the hit.
      const taken = hpBefore - next.player.hp;
      const flashes = flashFx(before, next);
      if (flashes.length) {
        const flashKey = Date.now();
        setFxFlashes({ list: flashes, key: flashKey });
        setTimeout(() => setFxFlashes(f => (f.key === flashKey ? { list: [], key: 0 } : f)), 1500);
      }
      if (next.phase !== "won" && taken > 0) {
        const strikeKey = Date.now();
        setEnemyStrike({ amount: taken, key: strikeKey });
        setTimeout(() => setEnemyStrike(s => (s?.key === strikeKey ? null : s)), 900);
      }
      playerRef.current = { ...next.player, runStats: mergeRunStats(playerRef.current?.runStats, next.player.runStats) };
      const earned = (next.medals ?? []).filter((m: string) => !(before.medals ?? []).includes(m));
      if (earned.length) setTimeout(() => award(earned), 500);
      if (next.phase === "won") {
        play("win");
        const won: string[] = [];
        const boss = next.enemies.find((e: any) => e.rank === "boss");
        if (boss && next.player.hp === 1) won.push("oneHp");
        const shades = Number(next.player.items?.[SUNGLASSES_KEY]) > 0;
        if ((romanceOf(next.player).heartMode && shades) || next.laserBlocked) won.push("sunglassesKing");
        // 【極簡主義苦行僧】: no new skill, no fusion cast, down goes the rooster.
        const run = playerRef.current?.runStats ?? {};
        if (boss?.id === "chickenboss" && !Number(run.learned) && !Number(next.player.combatStats?.fusions))
          won.push("minimalist");
        if (won.length) setTimeout(() => award(won), 500);
      }
      if (next.phase === "won" && isFinal) scheduleEnding(900);
      (next.comicEvents || []).forEach((text: string) => emitComicImpact(text));
    }
  }
  actionRef.current = act;
  function openReward() {
    setReward(true);
    setRewardId(null);
    setRewardRoll(null);
    setSupplyPick(false);
  }
  function rollReward(id: string) {
    setRewardId(id);
    setDiceBusy(true);
    const r = fateRoll(battleRolls.roll({ forced }));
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
  function learn(skill: any, forceNap: number | null = null, free = false) {
    const current = playerRef.current;
    const stacking =
      !!current?.skills?.some((s: any) => s.id === skill.id) &&
      (skill.replaceIndex == null ||
        current.skills[skill.replaceIndex]?.id === skill.id);
    const pill = itemCount(current?.items, "sleepPill") > 0;
    // 女神睡著 is a once-per-chapter treat (the 安眠藥 still forces it).
    const napReady = current?.napChapter !== route.chapter;
    const owned = current?.skills?.find((s: any) => s.id === skill.id);
    const capped = stacking && isMaxLevel(owned);
    const nap = capped
      ? null
      : forceNap ?? (pill ? goddessNap(Math.random, { forced: true }) : stacking && napReady ? goddessNap(Math.random) : null);
    const { skills, result } = learnInto(current.skills, skill, nap);
    const known = !!owned;
    const next = {
      ...(free ? current : spendCross(current, skill.id, known)),
      skills,
      runStats: known
        ? current.runStats
        : { ...(current.runStats ?? {}), learned: (Number(current.runStats?.learned) || 0) + 1 },
      ...(nap && result ? { napChapter: route.chapter } : {}),
      items: nap && pill ? consumeItem(current.items, "sleepPill") : current.items,
      pendingSkills: (current.pendingSkills || []).filter(
        (gift: any) => gift.id !== skill.id
      ),
    };
    playerRef.current = next;
    setPlayer(next);
    if (!known && isCrossClass(current, skill.id))
      setToast(free ? `🦇 黑化贈禮：學會【${SKILLS[skill.id]?.name}】，不消耗跨職機緣。` : `🔀 學會跨職技能【${SKILLS[skill.id]?.name}】！本輪還能再學 ${crossChances(next, route.chapter)} 招。`);
    if (result?.capped) {
      setGold(g => g + CAP_REFUND_GOLD);
      setToast(
        `📏 【${SKILLS[skill.id]?.name}】已經滿級 Lv.${MAX_SKILL_LEVEL}，改換成 ${CAP_REFUND_GOLD} 金幣。`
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
  function finishReward(extra = "", bonus: { heal?: number; gold?: number } = {}) {
    const mend = (BATTLE_HEAL[active.type] ?? BATTLE_HEAL.battle) + (bonus.heal ?? 0);
    const earned = lootGold() + (bonus.gold ?? 0);
    setPlayer((p: any) => ({ ...p, hp: Math.min(p.maxHp, p.hp + mend), pendingLoot: null }));
    setGold(g => g + earned);
    setReward(false);
    setPendingSkill(null);
    setCompleted(true);
    // v0.5: no random roadside merchant — shopping happens on 🛒 map nodes.
    setToast(`${extra}戰利品已收下：+${earned} 金幣，恢復 ${mend} HP。`);
  }
  /** This fight's gold, with the 「優良社畜」 / 「理財達人」 bonuses. */
  function lootGold() {
    const loot = playerRef.current?.pendingLoot ?? {};
    return Math.round(battleGold(active.type) * (1 + (Number(loot.pct) || 0))) + (Number(loot.flat) || 0);
  }
  /** 熟練度 for one carried skill (補給①, 營火); a full bar levels up at once. Returns the toast line. */
  function practiseSkill(id: string, exp: number) {
    const current = playerRef.current;
    const entry = current.skills.find((s: any) => s.id === id);
    if (!entry) return "";
    const { skill, gained, levels, mastered } = gainExp(entry, exp);
    const next = { ...current, skills: current.skills.map((s: any) => (s.id === id ? skill : s)) };
    playerRef.current = next;
    setPlayer(next);
    if (levels) emitComicImpact(`熟練 Lv.${skill.level}!!`);
    if (mastered) emitComicImpact("✨ 熟練被動解鎖!!");
    const progress = levels ? `升到 Lv.${skill.level}` : skill.maxExp ? `${skill.exp} / ${skill.maxExp}` : mastered ? "熟練被動解鎖" : `奧義 ${skill.masteryExp} / ${MASTERY_GOAL}`;
    return `【${SKILLS[id]?.name}】熟練度 +${gained}（${progress}）。`;
  }
  function trainSkill(id: string) {
    const note = practiseSkill(id, supplyFor(active.type).exp);
    if (note) finishReward(`📘 ${note}`);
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
    finishReward(`🎲 學會【${SKILLS[skill.id]?.name}】！`);
  }
  function finishShrine() {
    setShrine(null);
    setCompleted(true);
  }
  function damagePlayer(n: number, source: "trial" | "sacrifice") {
    shrineHurt.current = source;
    setPlayer((p: any) => ({ ...p, hp: Math.max(0, p.hp - n) }));
  }
  function sanctify(roll: any) {
    setPlayer((p: any) => sanctifyPriest(p, roll));
    setToast("大聖女覺醒：治療與護盾 +25%，命運開始偏愛對子。守著聖光通關吧！");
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
    setPrologue(null);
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
    setPrologue(null);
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
  /** Dev: jump straight into a route battle node (e.g. "c3-12-1" 魔王城). */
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
    setRoute({ chapter: 3, at: "c3-12-1", visited: ["c3-12-1"] });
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
    setChapterOpening(null);
    setStyleAsk(false);
    setHardlineAsk(null);
    setVipAsk(null);
    setSavedRun(readSave());
  }
  /** Why the vault cannot save right now ("" = it can). */
  function saveBlocked(): string {
    if (mode !== "adventure" || !player) return "從封面讀檔；冒險途中才能存檔與擴充存檔格。";
    if (combat && combat.phase !== "won" && combat.phase !== "lost") return "⚔️ 戰鬥中無法存檔，先打贏這場吧！";
    if (player.hp <= 0) return "倒下的冒險者無法存檔。";
    if (isFinal && combat?.phase === "won") return "👑 最終戰已經結束，先看完結局吧！";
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
    const ok = writeSlot(n, { player: p, route, completed, combat, gold, eventId, pity: readPity(), shop, merchantPending });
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
    setDeath(null);
    setChapterOpening(null);
    setLiveRoll(null);
    clearSave();
    clearCheckpoint();
    setSavedRun(null);
  }
  /** Defeat: start over with the same class (re-roll its two starter skills). */
  function retrySameClass() {
    const cls = player?.classId ?? selected;
    reset();
    setSelected(cls);
    begin();
  }
  /** Battle reward: this fight's supplies, and the class skills not carried yet. */
  const supply = supplyFor(active.type);
  const newSkills = player
    ? ((player.evil ? ["shadowlash", "siphon"] : character.skills) as string[]).filter(id => !player.skills.some((s: any) => s.id === id))
    : [];
  const canTrain = (s: any) => !s.masteryUnlocked && !isLocked(s);
  const isLocked = (s: any) =>
    player?.evil && SKILLS[s.id]?.tags?.some((t: string) => t.includes("神聖"));

  return (
    <div
      className={`fate-app single-screen ${mode}`}
      data-testid="single-screen"
      {...prologueLock.guard}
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
            <img src={avatarFor(player)} alt={player.name} />
            <div className="status-name">
              <small>{hero}</small>
              <h3 title={bestTitle(readAchievements()) || undefined}>{player.name}</h3>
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
            <div className="status-cluster">
              <AffinityBar romance={romance} chapter={route.chapter} />
              <div className="status-extras">
                <RomanceModeTag romance={romance} />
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
              </div>
            </div>
          </section>
        )}
        <nav>
          <span className="version-tag">AMERIME · v7</span>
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
            onClick={() => setCodex("files")}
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
              onClick={() => setPrologue("replay")}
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
            {(Object.keys(ENDINGS) as EndingId[]).map(id => (
              <button key={id} onClick={() => devEnding(id)} data-testid={`dev-ending-${id}`}>
                結局 {id} 預覽
              </button>
            ))}
            <button onClick={() => devBattle("c1-12-1")}>🐔 第一章 Boss</button>
            <button onClick={() => devBattle("c1-8-1")}>📸 石像鬼精英</button>
            <button onClick={() => devBattle("c2-12-1")}>🦊 第二章 Boss 九尾狐娘</button>
            <button onClick={() => devBattle("c3-1-1")}>💀 女僕長與情書蝙蝠</button>
            <button onClick={() => devBattle("c3-5-1")}>🐕 撒嬌地獄三頭犬</button>
            <button onClick={() => devBattle("c3-12-1")}>😈 最終戰：戀愛腦撒旦</button>
          </div>
          <label>好感度（需已開始冒險）</label>
          <div className="dev-buttons">
            <button onClick={() => shiftAffinity({ lilith: 12 })}>👑 莉莉絲 MAX</button>
            <button onClick={() => shiftAffinity({ lilith: -3 })}>👑 莉莉絲 -3</button>
            <button onClick={() => shiftAffinity({ beelzebub: 12 })} data-testid="dev-jealousy">🐱 別西卜 MAX（吃醋）</button>
            <button onClick={() => shiftAffinity({ beelzebub: -3 })}>🐱 別西卜 -3</button>
            <button onClick={() => shiftAffinity({ satan: 2 })}>😈 撒旦 +2</button>
            <button onClick={() => shiftAffinity({ goddess: 6 })}>🎲 女神 +6（啦啦隊）</button>
            <button onClick={() => shiftAffinity({ goddess: -3 })}>🎲 女神 -3</button>
            <button
              onClick={() => {
                if (!playerRef.current) return;
                const items = addItem(addItem(playerRef.current.items, "loveBook"), SUNGLASSES_KEY);
                playerRef.current = { ...playerRef.current, items, bought: { ...(playerRef.current.bought ?? {}), loveBook: true, sunglasses: true } };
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
                {ev.code}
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
          className={`title-screen ${readAchievements().includes("allClasses") ? "is-crowned" : ""}`}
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
                  setPrologue("start");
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
                <span>總進度 </span>
                {overallProgress(route).done}/{overallProgress(route).total}
              </small>
            </div>
          </section>
          <div
            className={`game-columns ${shrine ? "has-shrine" : ""}`}
            data-layout-region="stage"
            data-input-lock={stageLock.state}
            {...stageLock.guard}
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
                onLearn={(skill, free) => learn(skill, null, free)}
                onFinish={finishShrine}
                onUseItem={useHeldItem}
                chapter={route.chapter}
                covered={shrineCovered}
                bendRoll={fateRoll}
                onNaturalRoll={noteNaturalRoll}
                onLosingStreak={() => award(["expectationKing"])}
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
                      <div
                        className="hero-portrait"
                        style={{ "--head-x": `${battleHero(player).head.x}%`, "--head-y": `${battleHero(player).head.y}%` } as CSSProperties}
                      >
                        <img
                          className="hero-art"
                          src={battleHero(player).src}
                          alt={`${player.name}的戰鬥立繪`}
                          draggable={false}
                        />
                        {itemCount(player.items, "plate") > 0 && (
                          <img
                            className={`hero-luck is-plate ${player.europeAura ? "under-halo" : ""}`}
                            src={VFX_WHITE_PLATE}
                            alt="頭頂白瓷盤子（全傷害 +10%）"
                            data-testid="white-plate"
                          />
                        )}
                        {player.europeAura && (
                          <img className="hero-luck is-halo" src={VFX_EUROPE_HALO} alt="歐洲人光環（擲出過雙六）" data-testid="europe-halo" />
                        )}
                        {player.darkCloud && (
                          <img className="hero-luck is-cloud" src={VFX_AFRICA_CLOUD} alt="印堂發黑：每場首回合點數 -1" data-testid="africa-cloud" />
                        )}
                        <BattleFx fighter={player} side="hero" flashes={fxFlashes.list.filter(f => f.who === "hero")} />
                      </div>
                      <h3>{player.name}</h3>
                      <div className="hero-health">
                        <i style={{ width: `${(Math.max(0, player.hp) / player.maxHp) * 100}%` }} />
                      </div>
                      <span className="hero-hp">
                        {Math.max(0, player.hp)} / {player.maxHp} HP
                        {player.shield > 0 && <em className="hero-shield"> 🛡 {player.shield}</em>}
                      </span>
                      <div className="status-pills">
                        {statusPills(player.statuses).map(pill => (
                          <span key={pill.key}>{pill.label}</span>
                        ))}
                      </div>
                    </div>
                    <div className="versus" aria-hidden="true">
                      <b>VS</b>
                      <small>回合 {combat.turn}</small>
                    </div>
                    <div className={`enemy-line ${combat.enemies.length > 1 ? "is-multi" : ""}`}>
                      {combat.enemies.map((e: any, ei: number) => {
                        const rank = e.rank ?? (e.id === "kingguard" || e.id === "kingnapper" ? "boss" : e.id === "elite" ? "elite" : "");
                        const art = monsterArt(e);
                        const tauntSide = combat.enemies.length > 1 && ei > 0 ? "right" : "left";
                        const intent = enemyIntent(e, combat);
                        const taunt = enemyTaunt(e, romanceOf(player), combat.chapter);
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
                                : e.id === "planner"
                                  ? "💍 ELITE · 婚禮企劃師"
                                : e.id === "general"
                                  ? "🐉 ELITE · 龍人總司令"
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
                            <span
                              className={`enemy-intent ${intent.skip ? "is-skip" : ""}`}
                              title={intent.notes.length ? `已計入：${intent.notes.join("、")}` : undefined}
                              data-testid="enemy-intent"
                            >
                              {intent.label || (
                                <>
                                  <Sword size={12} /> 下次攻擊 {intent.amount}
                                  {(e.rageTurns > 0 || e.romanceMultiplier > 1) && " 🔥"}
                                  {intent.notes.some(n => n.startsWith("愛心")) && " 💖"}
                                </>
                              )}
                            </span>
                          </span>
                          </span>
                          {e.hp > 0 && (
                            <span key={taunt} className={`enemy-taunt side-${tauntSide}`} role="note" data-testid="enemy-taunt">
                              {taunt}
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
                              className="enemy-art"
                              data-monster={art.split("/").pop()}
                              style={{
                                backgroundImage: `url(${art})`,
                                animationDelay: `${-ei * 0.9}s`,
                              }}
                              role="img"
                              aria-label={e.name}
                            />
                            <BattleFx fighter={e} side="enemy" flashes={fxFlashes.list.filter(f => f.who === e.id)} />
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
                            {statusPills(e.statuses).map(pill => (
                              <span key={pill.key}>{pill.label}</span>
                            ))}
                          </div>
                        </button>
                        );
                      })}
                    </div>
                    </div>
                    {combat.phase === "won" && combat.tutorial ? (
                      <div className="arena-outcome" data-testid="tutorial-won">
                        <Trophy size={25} />
                        <div>
                          <h3>教學完成！</h3>
                          <p>攻擊、技能、骰子倍率你都會了。HP 已補滿，正式出發吧。</p>
                        </div>
                        <button className="primary-button" onClick={endTutorial} data-testid="end-tutorial">
                          踏入第一章 <ArrowRight size={16} />
                        </button>
                      </div>
                    ) : combat.phase === "won" ? (
                      <div className="arena-outcome">
                        <Trophy size={25} />
                        <div>
                          <h3>
                            {isFinal
                              ? combat.persuaded
                                ? "撒旦放下了拳頭。別西卜：「你們先出去一下。」"
                                : "撒旦倒下了。別西卜：「你們先出去一下。」"
                              : isChapterBoss(here)
                                ? `🎉 ${chapter.short}的關底 Boss 倒下了！`
                                : combat.persuaded
                                  ? "嘴遁成功！不戰而勝"
                                  : "戰鬥勝利"}
                          </h3>
                          {combat.persuadeNote && (
                            <b className="persuade-note" data-testid="persuade-note">👾 {combat.persuadeNote}</b>
                          )}
                          <p>
                            {isFinal
                              ? player.hardline
                                ? "你站在莉莉絲這一邊，把加班通知單遞了過去。"
                                : combat.persuaded
                                  ? "一拳都不用，靠嘴巴就打贏了最終戰。接下來，看看大家的結局。"
                                  : "寢宮的門關上了。接下來，看看大家的結局。"
                              : `拾取戰利品，挑一份補給或學一招新技能，並恢復 ${BATTLE_HEAL[active.type] ?? BATTLE_HEAL.battle} HP。`}
                          </p>
                        </div>
                        {isFinal ? (
                          <span className="arena-outcome-actions">
                            <button
                              className="secondary-button"
                              onClick={finishRun}
                              data-testid="watch-ending"
                            >
                              {player.ended ? "🔁 再看一次結局" : "觀看結局"}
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
                      <div className="arena-outcome lost">
                        <Skull size={27} />
                        <div className="defeat-copy">
                          <h3>你倒下了，但蜜月還在繼續。</h3>
                        </div>
                      </div>
                    ) : (
                      <div className="combat-hint">
                        <span>
                          <span className="pulse-dot" />{" "}
                          {busy
                            ? "敵人回合結算中…"
                            : Number(player.statuses?.frozen) > 0
                              ? "🧊 你被凍結了：這次行動會失效"
                            : "你的回合 · 選擇目標並使用技能"}
                        </span>
                        {liveRoll && (
                          <span className={`live-roll grade-${liveRoll.quality ?? "normal"}`} data-testid="live-roll">
                            🎲 {liveRoll.dice.join("+")}={liveRoll.total}
                          </span>
                        )}
                        {BATTLE_ITEM_LIST.filter((it: any) => itemCount(player.items, it.key) > 0).map((it: any) => (
                          <button
                            key={it.key}
                            className="secondary-button compact battle-item"
                            onClick={() => useBagItem(it.key)}
                            disabled={busy || modalOpen || !canUseBattleItem(combat, it.key)}
                            title={`【${it.name}】${it.effect}（每回合 1 個，不佔行動）`}
                            aria-label={`使用${it.name}`}
                            data-item={it.key}
                          >
                            {it.icon}×{itemCount(player.items, it.key)}
                          </button>
                        ))}
                        {!combat.tutorial && (
                          <button
                            className="secondary-button compact"
                            onClick={tryPersuade}
                            disabled={busy || modalOpen || combat.persuadeUsed}
                            title={`每場 1 次：雙骰 ≥ ${persuadeTarget(combat)} 直接說服對手，魔物好感度 +${PERSUADE_AFFINITY.success}（雙六 +${PERSUADE_AFFINITY.doubleSix}），失敗浪費這回合${talkNote(combat.player, combat.chapter)}`}
                            data-testid="persuade"
                          >
                            💬 嘴遁 ≥{persuadeTarget(combat)}
                          </button>
                        )}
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
                    sight={SIGHT_LAYERS + (player.perks?.farSight ? 1 : 0)}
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
          <span className="medal-toast-icon"><MedalBadge medal={ACHIEVEMENTS_BY_ID[medalToast[0]]} /></span>
          <span>
            <small>🏅 成就解鎖！</small>
            <b>【{ACHIEVEMENTS_BY_ID[medalToast[0]].title}】</b>
            <em>{ACHIEVEMENTS_BY_ID[medalToast[0]].formula}</em>
          </span>
        </div>
      )}
      {persuadeCheck && (
        <Modal
          title="💬 嘴遁檢定"
          kicker={`每場 1 次 · 雙骰總和 ≥ ${persuadeCheck.target} 就能說服對手，魔物好感度 +${PERSUADE_AFFINITY.success}（雙六 +${PERSUADE_AFFINITY.doubleSix}）${talkNote(player, combat?.chapter ?? route.chapter)}`}
          portal
          className="persuade-modal"
        >
          <PersuadeScene
            hero={{ name: player.name, src: battleHero(player).src }}
            foe={persuadeCheck.foe}
            result={persuadeCheck.rolling ? null : persuadeCheck.won ? "win" : "fail"}
            note={persuadeCheck.note}
          />
          <div data-testid="persuade-dice">
            <DiceResult roll={persuadeCheck.roll} rolling={persuadeCheck.rolling} check={{ target: persuadeCheck.target }} />
          </div>
        </Modal>
      )}
      {camp && player && (
        <Modal title={`🔥 ${here?.name ?? "營火"}`} kicker="CAMPFIRE · 別西卜留下的野餐墊">
          <p className="modal-intro">
            營火旁還有別西卜吃剩的棉花糖。休息一下，或把一招技能磨得更熟（熟練度 +{CAMP_RULES.exp}，集滿立刻升級）。
          </p>
          <div className="camp-options">
            <button className="event-choice" onClick={campRest} data-testid="camp-rest">
              <b>A · 烤棉花糖休息</b>
              <span>
                回復 {Math.round(CAMP_HEAL * 100)}% 最大 HP（{Math.min(player.maxHp - player.hp, Math.round(player.maxHp * CAMP_HEAL))} HP）
              </span>
            </button>
          </div>
          <p className="modal-intro camp-train-title">
            B · 磨技能熟練度：選一招 +{CAMP_RULES.exp}（最高 Lv.{MAX_SKILL_LEVEL}，滿級後累積熟練被動）
          </p>
          <div className="replace-grid" data-testid="camp-skills">
            {player.skills.map((s: any) => (
              <SkillCard
                key={s.id}
                skill={{ ...s, cooldownLeft: 0 }}
                compact
                player={player}
                actionLabel={s.masteryUnlocked ? "已完全熟練" : `熟練度 +${CAMP_RULES.exp}`}
                disabled={!canTrain(s)}
                locked={isLocked(s)}
                onClick={() => campTrain(s.id)}
              />
            ))}
          </div>
          <div className="camp-options">
            <button className="event-choice" onClick={campLeave} data-testid="camp-leave">
              <b>C · 繼續前進</b>
              <span>不休息，直接離開營火前往下一站</span>
            </button>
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
          kicker={`皇家成就 ${medalCount(readAchievements())}`}
          onClose={() => setMedals(false)}
          wide
        >
          <MedalWall
            unlocked={readAchievements()}
            endings={endingsUnlocked()}
            onReplay={target => (target === "gallery" ? setCodex("endings") : setEndingReplay(target))}
          />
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
          notes={endingNotes}
        />
      )}
      {chapterOpening != null && player && (
        <ChapterOpening chapter={chapterOpening} onStart={() => setChapterOpening(null)} />
      )}
      {death && player && !vaultOpen && (
        <DefeatDialog
          report={death}
          heroName={hero}
          checkpoint={readCheckpoint() ? saveSummary(readCheckpoint()) : null}
          undying={readAchievements().includes("death30") ? undying : null}
          onUndying={on => {
            setUndying(on);
            setUndyingOn(on);
          }}
          onRestart={retrySameClass}
          onLoad={() => {
            const save = readCheckpoint();
            if (save) loadRun(save);
          }}
          onVault={() => setVaultOpen(true)}
          onLobby={reset}
        />
      )}
      {styleAsk && (
        <Modal title="世紀婚禮籌備中！" kicker="WEDDING PLANNER · 選一種風格">
          <p className="modal-intro">撒旦翻開厚厚的婚禮企劃書，滿臉通紅：「本王要辦一場配得上別西卜的婚禮！{hero}，你覺得要辦哪一種？」</p>
          <div className="event-options wedding-styles" data-testid="wedding-styles">
            {WEDDING_STYLES.map((s: any) => (
              <button key={s.id} className={`event-choice ${defaultWeddingStyle(player) === s.id ? "is-suggested" : ""}`} onClick={() => chooseWeddingStyle(s.id)} data-style={s.id}>
                <span className="event-choice-key">{s.icon}</span>
                <b>{s.name}</b>
                <span>{s.line}</span>
              </button>
            ))}
          </div>
        </Modal>
      )}
      {hardlineAsk && (
        <Modal title="莉莉絲的最後確認" kicker="決戰前夕 · 逼宮計畫">
          <p className="modal-intro">莉莉絲收起羽扇：「{hero}，本宮的軍隊就在門外。要直接攻進去押人，還是……照你的方式來？」</p>
          <div className="event-options" data-testid="hardline-ask">
            <button className="event-choice risky" onClick={() => { const id = hardlineAsk; setHardlineAsk(null); goTo(id, { hardline: true }); }} data-testid="hardline-yes">
              <span className="event-choice-key">A</span>
              <b>強硬討伐！把國王綁回去上班</b>
              <span>和莉莉絲聯手逼宮。這個決定會改變故事的走向。</span>
            </button>
            <button className="event-choice" onClick={() => { const id = hardlineAsk; setHardlineAsk(null); goTo(id, { hardline: false }); }} data-testid="hardline-no">
              <span className="event-choice-key">B</span>
              <b>先敲門，好好談</b>
              <span>照原本的方式面對撒旦。</span>
            </button>
          </div>
        </Modal>
      )}
      {vipAsk && (
        <Modal title="VIP 員工秘密通道" kicker="ELITE · 可以繞路" onClose={() => setVipAsk(null)}>
          <p className="modal-intro">前面是精英戰。要用掉【VIP 員工秘密通道鑰匙】直接繞過去嗎？（繞過就沒有戰利品）</p>
          <div className="event-options">
            <button className="event-choice" onClick={() => { const id = vipAsk; setVipAsk(null); goTo(id, { vip: true }); }} data-testid="vip-skip">
              <span className="event-choice-key">A</span>
              <b>刷鑰匙繞過</b>
              <span>消耗鑰匙，這一站直接完成</span>
            </button>
            <button className="event-choice" onClick={() => { const id = vipAsk; setVipAsk(null); goTo(id, { vip: false }); }} data-testid="vip-fight">
              <span className="event-choice-key">B</span>
              <b>正面對決</b>
              <span>鑰匙留著，拿精英戰利品</span>
            </button>
          </div>
        </Modal>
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
              ["📜 皇家設定集", () => setCodex("files")],
              ["🏆 成就勳章", () => setMedals(true)],
              ["📖 冒險指南", () => setRules(true)],
              ["🎬 重看序章", () => setPrologue("replay")],
              ["🎞️ 結局回顧／CG 畫廊", () => setCodex("endings")],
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
            paparazzi: readAchievements().includes("paparazzi"),
          })}
          endingsSeen={endingsUnlocked()}
          initialTab={codex}
          onReplay={setEndingReplay}
          sketches={readAchievements().includes("allClasses")}
        />
      )}
      {endingReplay && <EndingReplay ending={endingReplay} heroName={hero} onClose={closeEndingReplay} />}
      {popups[0] && !modalBusy && (
        <RomancePopup
          key={popups[0]}
          kind={popups[0]}
          heroName={hero}
          wasJealous={romanceOf(player).jealous}
          shaded={itemCount(player?.items, SUNGLASSES_KEY) > 0}
          onClose={() => setPopups(list => list.slice(1))}
        />
      )}
      {prologue && mode !== "adventure" && (
        <PrologueComic
          exitLabel={prologueExitLabel(prologue, mode)}
          onFinish={() => {
            setMode(modeAfterPrologue(prologue, mode));
            setPrologue(null);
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
          <DiceResult roll={init.roll} rolling={diceBusy} odds />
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
            <span className="weak">1～5 弱 ×0.7（0 打空）</span>
            <span className="normal">6～8 一般 ×1</span>
            <span className="strong">9～10 強 ×1.5・11 ×1.8・12 ×2</span>
          </div>
        </Modal>
      )}
      {reward && (
        <Modal
          title={
            pendingSkill
              ? "技能欄已滿"
              : supplyPick
                ? "練功筆記：選一招技能"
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
                onClick={() => finishReward()}
              >
                放棄技能，收下其他戰利品
              </button>
            </>
          ) : rewardRoll ? (
            <>
              <p className="modal-intro">
                {SKILLS[rewardId!]?.name} · 全新技能
              </p>
              <DiceResult roll={rewardRoll} rolling={diceBusy} odds />
              <button
                className="primary-button centered"
                onClick={takeReward}
                disabled={diceBusy}
              >
                收下技能與戰利品 <ArrowRight size={17} />
              </button>
            </>
          ) : supplyPick ? (
            <>
              <p className="modal-intro">
                選一招已裝備的技能，熟練度 +{supply.exp}，集滿立刻升級。
              </p>
              <div className="replace-grid" data-testid="supply-skills">
                {player.skills.map((s: any) => (
                  <SkillCard
                    key={s.id}
                    skill={{ ...s, cooldownLeft: 0 }}
                    compact
                    player={player}
                    actionLabel={s.masteryUnlocked ? "已完全熟練" : `熟練度 +${supply.exp}`}
                    disabled={!canTrain(s)}
                    locked={isLocked(s)}
                    onClick={() => trainSkill(s.id)}
                  />
                ))}
              </div>
              <button className="secondary-button centered" onClick={() => setSupplyPick(false)}>
                返回重選
              </button>
            </>
          ) : (
            <>
              <p className="modal-intro">
                獲得 {lootGold()} 金幣，恢復 {BATTLE_HEAL[active.type] ?? BATTLE_HEAL.battle} HP。
                {newSkills.length ? "再從下面挑一樣：一份補給，或一招新技能。" : "再挑一份補給。"}
              </p>
              <h3 className="supply-title">🎁 三選一補給</h3>
              <div className="supply-options" data-testid="supplies">
                <button className="event-choice" onClick={() => setSupplyPick(true)} disabled={!player.skills.some(canTrain)} data-testid="supply-exp">
                  <b>📘 練功筆記</b>
                  <span>{player.skills.some(canTrain) ? `自選 1 招技能，熟練度 +${supply.exp}` : "所有技能都已完全熟練"}</span>
                </button>
                <button className="event-choice" onClick={() => finishReward("🍙 熱飯糰下肚！", { heal: supply.heal })} disabled={player.hp >= player.maxHp} data-testid="supply-heal">
                  <b>🍙 熱飯糰</b>
                  <span>{player.hp >= player.maxHp ? "HP 已滿" : `額外回復 ${supply.heal} HP`}</span>
                </button>
                <button className="event-choice" onClick={() => finishReward("🪙 摸到零錢包！", { gold: supply.gold })} data-testid="supply-gold">
                  <b>🪙 零錢包</b>
                  <span>額外 +{supply.gold} 金幣</span>
                </button>
              </div>
              {newSkills.length > 0 && (
                <>
                  <h3 className="supply-title">🎲 或學一招新技能</h3>
                  <div className="replace-grid">
                    {newSkills.map((id: string) => (
                      <SkillCard
                        key={id}
                        player={player}
                        planning
                        skill={{
                          // The 一般品質 (×1) baseline.
                          ...makeSkill(id, diceResult(2, 4)),
                          level: 1,
                          rollHint: "🎲 點擊擲骰，決定這招的品質",
                        }}
                        onClick={() => rollReward(id)}
                      />
                    ))}
                  </div>
                </>
              )}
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
            onSell={sellMerchant}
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
                            {String.fromCharCode(65 + i)}
                          </span>
                          <b>{choice.label}</b>
                          <span>{check.ok ? choice.effect : check.reason}</span>
                          {check.ok && goddessHint(player, choice) && (
                            <span className="goddess-hint">{goddessHint(player, choice)}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <>
                  {eventOutcome.roll && (
                    <div className="road-event-roll">
                      <DiceResult roll={eventOutcome.roll} check={eventOutcome.check} />
                    </div>
                  )}
                  <p className="road-event-result" role="status">
                    {eventOutcome.message}
                  </p>
                  <button
                    className="primary-button centered"
                    onClick={continueFromEvent}
                    data-testid="event-continue"
                  >
                    {eventOutcome.fight ? "迎戰！" : "繼續冒險"} <ArrowRight size={17} />
                  </button>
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
