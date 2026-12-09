/**
 * Three-chapter branching route with fog of war.
 *
 *   第一章：初入迷霧森林（12 步）→ 第二章：古代遺蹟溫泉鄉（12 步）
 *   → 第三章：魔王城甜蜜寢宮（8 步，最終決戰與四大結局）
 *
 * v1.0: every new run carries a `seed`; chapters 1-2 are reshuffled from it
 * (see chapterNodes), chapter 3 keeps its hand-made layout.
 *
 * Each chapter is a list of layers (left → right). A node links to one or more
 * nodes in the next layer; the links are derived from the layer widths so every
 * node is reachable and every node has a way forward (with lane changes).
 *
 * Route state (saved): { chapter, at, visited, seed? } where `at` is the current node
 * id (null = standing at the chapter entrance, before step 1).
 */

/** Node kinds and how they read on the map. */
export const NODE_KINDS = Object.freeze({
  battle: { icon: "⚔️", label: "戰鬥" },
  elite: { icon: "🛡️", label: "精英" },
  boss: { icon: "👑", label: "關底 Boss" },
  shrine: { icon: "🎲", label: "命運祭壇" },
  merchant: { icon: "🛒", label: "黑市商人" },
  camp: { icon: "🔥", label: "營火休整" },
  event: { icon: "❓", label: "奇遇" },
});

// [kind, name, subtitle, encounter?]
const CH1 = [
  [["battle", "迷霧入口・蜜月清場哨", "迷路哥布林攔路打劫", "goblin"]],
  [
    ["battle", "果凍沼澤", "史萊姆情侶擋住去路", "slime"],
    ["event", "林間怪聲", "草叢裡傳來可疑的笑聲"],
  ],
  [
    ["shrine", "古老祭壇", "第一場荒謬試煉"],
    ["battle", "暗影魔狼巡邏線", "單身魔狼正在巡邏", "wolf"],
    ["merchant", "黑市商人・阿財", "黑市哥布林擺攤中"],
  ],
  [
    ["camp", "蜜月營火休整站", "烤棉花糖、回血、磨技能"],
    ["event", "迷霧岔路", "路標被情侶塗成愛心"],
    ["battle", "骸骨小徑", "不死系加班中", "skeleton"],
  ],
  [
    ["event", "心形泉水", "許願池邊的可疑委託"],
    ["battle", "冷笑怨靈林", "怨靈對著情侶冷笑", "wraith"],
    ["shrine", "月影祭壇", "命運再一次眨眼"],
  ],
  [
    ["battle", "史萊姆大家族", "整窩果凍一起出動", "slimes"],
    ["merchant", "黑市商人・阿財", "阿財換了一批新貨"],
    ["camp", "林間營火", "別西卜留下的野餐墊"],
  ],
  [
    ["event", "粉紅聖光地帶", "閃光彈級的戀愛氣息"],
    ["battle", "骸骨與魔狼", "加班骷髏帶狗上工", "boneandwolf"],
    ["event", "飛鴿驛站", "莉莉絲的信鴿在這轉機"],
  ],
  [
    // Both forks are elite fights: no painless detour before the boss.
    ["elite", "精英前哨戰：石像鬼攝影師", "精英：專拍蜜月寫真的狗仔", "gargoyle"],
    ["elite", "高難度精英事件：怨靈抗議團長", "精英：怨靈們的反蜜月抗議團", "wraithlord"],
  ],
  [
    ["camp", "營火・星空露營", "休息一下，養足精神"],
    ["event", "怪叔叔的攤位", "賣的東西好像跟數學有關"],
  ],
  [
    ["battle", "魔狼群", "魔狼們組團失戀", "wolves"],
    ["merchant", "黑市商人・阿財", "阿財的最後一攤"],
  ],
  [
    ["camp", "決戰前營火", "Boss 戰前最後的休息"],
    ["shrine", "森林深處祭壇", "最後一次改寫命運"],
  ],
  [
    [
      "boss",
      "蜜月保全總隊長・空手道公雞宗師",
      "第一章關底 Boss",
      "chickenboss",
    ],
  ],
];

const CH2 = [
  [["battle", "遺蹟入口・溫泉鄉關卡", "泡泡鴨鴨史萊姆在收門票", "duckslime"]],
  [
    ["event", "冒泡的溫泉", "泡泡裡浮出一封信"],
    ["battle", "溫泉饅頭攤", "饅頭猴不准你插隊", "monkey"],
  ],
  [
    ["merchant", "黑市商人・阿財", "阿財改賣溫泉蛋"],
    ["battle", "石蛙地藏", "會噴蒸氣的石蛙擋路", "toad"],
    ["shrine", "遺蹟祭壇", "古代人的骰子"],
  ],
  [
    ["battle", "溫泉蛋火山口", "破殼而出的溫泉蛋火球", "eggslime"],
    ["camp", "足湯休息站", "泡腳回血"],
    ["event", "浴衣攤販", "別西卜與撒旦訂了情侶浴衣"],
  ],
  [
    ["shrine", "月光浴場祭壇", "命運在水面閃爍"],
    ["event", "遺蹟石碑", "刻滿了排列組合"],
    ["battle", "搓澡赤鬼", "強制搓澡服務，不收錢", "oni"],
  ],
  [
    ["camp", "露天營火", "烤溫泉饅頭"],
    ["battle", "饅頭猴雙人組", "猴子們組團搶饅頭", "monkeys"],
    ["merchant", "黑市商人・阿財", "阿財推出蜜月套票"],
  ],
  [
    ["event", "粉紅泡泡湯", "閃光指數爆表"],
    ["battle", "竹筒水鹿", "水鹿嫌你泡太久", "deer"],
    ["shrine", "古代命運祭壇", "古代版灌鉛骰？"],
  ],
  [
    ["elite", "精英：偷拍狸貓狗仔", "專拍別西卜泡湯照的狗仔", "tanuki"],
    ["elite", "精英：鴨鴨國王浴車", "皇家泡泡浴車撞過來了", "duckking"],
  ],
  [
    ["event", "飛鴿速遞站", "莉莉絲的催簽快遞到了"],
    ["battle", "鴨鴨泡泡兵團", "整排鴨鴨史萊姆在漂", "ducks"],
  ],
  [
    ["merchant", "黑市商人・阿財", "阿財的出清大拍賣"],
    ["shrine", "最終遺蹟祭壇", "最後一次改寫命運"],
  ],
  [
    ["camp", "決戰前溫泉", "泡完湯準備決戰"],
    ["event", "可疑的老千", "三張牌，猜猜紅心在哪"],
  ],
  [["boss", "溫泉鄉大女將・九尾狐娘", "第二章關底 Boss", "foxboss"]],
];

const CH3 = [
  [["battle", "魔王城玄關", "骷髏女僕長與情書蝙蝠迎賓", "maidbat"]],
  [["merchant", "黑市商人・阿財", "阿財在城門口擺攤"]],
  [
    ["battle", "婚禮蛋糕試吃區", "蛋糕會咬人", "cakemimic"],
    ["camp", "城內營火", "最後一次烤棉花糖"],
    ["event", "寢宮走廊", "牆上掛滿了別西卜的照片"],
  ],
  [
    ["elite", "精英：三頭戀愛犬", "三顆頭各自想談戀愛", "cerberus"],
    ["elite", "精英：愛心重裝騎士", "不准打擾蜜月的騎士", "heartknight"],
  ],
  [["event", "傳令官休息室", "撒旦的傳令官在這裡交接"]],
  [
    ["battle", "魔王秘書室", "秘書官在整理婚禮名單", "secretary"],
    ["camp", "甜蜜寢宮前營火", "決戰前的最後休息"],
  ],
  [["elite", "寢宮守門・烈焰魔將", "最後的守門精英", "general"]],
  [["boss", "魔王城甜蜜寢宮", "拯救，還是打擾？", "satanboss"]],
];

export const CHAPTERS = Object.freeze([
  {
    id: 1,
    title: "第一章：初入迷霧森林",
    short: "初入迷霧森林",
    tagline: "實則蜜月路線第一站",
    bg: "map-ch1-forest.webp",
    theme: "forest",
    layers: CH1,
    monsterSheet: "monsters-sheet.webp",
  },
  {
    id: 2,
    title: "第二章：古代遺蹟溫泉鄉",
    short: "古代遺蹟溫泉鄉",
    tagline: "別西卜與撒旦的泡湯行程",
    bg: "map-ch2-onsen.webp",
    theme: "onsen",
    layers: CH2,
    monsterSheet: "monsters-ch2-sheet.webp",
  },
  {
    id: 3,
    title: "第三章：魔王城甜蜜寢宮",
    short: "魔王城甜蜜寢宮",
    tagline: "最終決戰：戀愛腦完全體",
    bg: "castle.webp",
    theme: "castle",
    layers: CH3,
    monsterSheet: "monsters-ch3-sheet.webp",
  },
]);

export const LAST_CHAPTER = CHAPTERS.length;

/** Which next-layer nodes node `j` of a layer of `n` links to (next has `m`). */
export function linkTargets(j, n, m, layerIndex = 0) {
  if (m === 1) return [0];
  if (n === 1) return Array.from({ length: m }, (_, k) => k);
  if (n === m) {
    // Straight ahead, plus a lane change that alternates by layer.
    const shift = layerIndex % 2 === 0 ? 1 : -1;
    const side = j + shift;
    return side >= 0 && side < m ? [j, side].sort((a, b) => a - b) : [j];
  }
  if (n < m) {
    const lo = Math.floor((j * m) / n);
    const hi = Math.ceil(((j + 1) * m) / n) - 1;
    const out = [];
    for (let k = lo; k <= hi; k++) out.push(k);
    return out;
  }
  // n > m: funnel inwards.
  const x = (j * (m - 1)) / (n - 1);
  return Math.floor(x) === Math.ceil(x) ? [x] : [Math.floor(x), Math.ceil(x)];
}

/** Map label for every side-event node (the event itself is rolled on arrival). */
export const UNKNOWN_EVENT_NAME = "奇遇・未知傳聞";
export const UNKNOWN_EVENT_SUBTITLE = "傳聞滿天飛，點開才知道是哪段支線";

function buildNodes(chapterId, layers) {
  const nodes = [];
  layers.forEach((layer, li) => {
    layer.forEach(([kind, name, subtitle, encounter], j) => {
      // Side events are drawn at random, so every ❓ node carries the same
      // honest label instead of a flavour name that promises one event.
      const unknown = kind === "event";
      nodes.push({
        id: `c${chapterId}-${li + 1}-${j + 1}`,
        chapter: chapterId,
        layer: li + 1,
        lane: j,
        lanes: layer.length,
        type: kind,
        name: unknown ? UNKNOWN_EVENT_NAME : name,
        subtitle: unknown ? UNKNOWN_EVENT_SUBTITLE : subtitle,
        encounter: encounter ?? null,
        links: [],
      });
    });
  });
  layers.forEach((layer, li) => {
    const next = layers[li + 1];
    if (!next) return;
    layer.forEach((_, j) => {
      const node = nodes.find(n => n.layer === li + 1 && n.lane === j);
      node.links = linkTargets(j, layer.length, next.length, li).map(
        k => `c${chapterId}-${li + 2}-${k + 1}`
      );
    });
  });
  return Object.freeze(nodes.map(n => Object.freeze(n)));
}

/** The hand-made layouts (used when a route has no seed, e.g. old saves). */
export const CHAPTER_NODES = Object.freeze(
  Object.fromEntries(CHAPTERS.map(c => [c.id, buildNodes(c.id, c.layers)]))
);
export const ROUTE_NODES_BY_ID = Object.freeze(
  Object.fromEntries(
    Object.values(CHAPTER_NODES)
      .flat()
      .map(n => [n.id, n])
  )
);

// ---------------- v1.0 動態隨機路線 (Random Seed Topology) ----------------

/** Deterministic PRNG (mulberry32) so a saved seed rebuilds the same map. */
export function seededRng(seed) {
  let a = (Number(seed) >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newRouteSeed(rng = Math.random) {
  return 1 + Math.floor(rng() * 2147483646);
}

/** Every walk from step 1 to the boss must pass at least one of each. */
export const REQUIRED_ON_EVERY_PATH = Object.freeze(["shrine", "camp"]);
/** 連鎖事件必定可達: the map must still offer these somewhere (minimum count). */
const REQUIRED_SOMEWHERE = Object.freeze({ event: 2, merchant: 1 });
/** Layers (1-based) that keep their hand-made content: entrance, 精英 gate, boss. */
const FIXED_LAYERS = Object.freeze({ 1: [1, 8, 12], 2: [1, 8, 12] });
const SHUFFLE_KINDS = Object.freeze(["battle", "battle", "event", "event", "shrine", "camp", "merchant"]);

/** Does every path from layer 1 to the boss contain a node of `kind`? */
export function everyPathHas(nodes, kind) {
  const byId = Object.fromEntries(nodes.map(n => [n.id, n]));
  const avoid = new Set();
  const layers = Math.max(...nodes.map(n => n.layer));
  for (let l = 1; l <= layers; l++) {
    for (const n of nodes.filter(x => x.layer === l)) {
      if (n.type === kind) continue;
      const reachable =
        l === 1 || nodes.some(p => p.layer === l - 1 && avoid.has(p.id) && p.links.includes(n.id));
      if (reachable) avoid.add(n.id);
    }
  }
  return !nodes.some(n => n.layer === layers && avoid.has(n.id) && byId[n.id]);
}

export function validLayout(nodes) {
  return (
    REQUIRED_ON_EVERY_PATH.every(kind => everyPathHas(nodes, kind)) &&
    Object.entries(REQUIRED_SOMEWHERE).every(
      ([kind, min]) => nodes.filter(n => n.type === kind).length >= min
    )
  );
}

/** Flavour entries of the hand-made layout, by kind (names, encounters). */
function poolsFor(chapter) {
  const pools = {};
  chapter.layers.forEach(layer =>
    layer.forEach(entry => (pools[entry[0]] ??= []).push(entry))
  );
  return pools;
}

function shuffled(list, rng) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function randomLayers(chapter, rng) {
  const fixed = FIXED_LAYERS[chapter.id] ?? [];
  const pools = poolsFor(chapter);
  const used = {};
  const take = kind => {
    const pool = pools[kind] ?? [[kind, kind, ""]];
    const fresh = pool.filter(e => !used[kind]?.includes(e));
    const entry = (fresh.length ? fresh : pool)[Math.floor(rng() * (fresh.length || pool.length))];
    (used[kind] ??= []).push(entry);
    return entry;
  };
  return chapter.layers.map((layer, li) => {
    if (fixed.includes(li + 1)) return layer;
    // Distinct kinds inside one layer, so a fork is a real choice.
    const kinds = shuffled([...new Set(SHUFFLE_KINDS)], rng);
    const weighted = shuffled(SHUFFLE_KINDS, rng);
    const picks = [];
    for (const k of [...weighted, ...kinds]) {
      if (picks.length >= layer.length) break;
      if (!picks.includes(k)) picks.push(k);
    }
    return picks.map(take);
  });
}

/** One step-1→boss walk that never meets `kind` (node list), or null. */
function pathAvoiding(nodes, kind) {
  const byId = Object.fromEntries(nodes.map(n => [n.id, n]));
  const last = Math.max(...nodes.map(n => n.layer));
  const walk = node => {
    if (node.type === kind) return null;
    if (node.layer === last) return [node];
    for (const id of node.links) {
      const rest = walk(byId[id]);
      if (rest) return [node, ...rest];
    }
    return null;
  };
  for (const start of nodes.filter(n => n.layer === 1)) {
    const path = walk(start);
    if (path) return path;
  }
  return null;
}

/**
 * Patch a random layout until every walk meets each REQUIRED_ON_EVERY_PATH
 * kind: put the kind on a random free step of an offending walk (swapping
 * with the node of that layer that already had it, so forks stay distinct).
 */
function repairLayers(chapterId, layers, rng) {
  const fixed = FIXED_LAYERS[chapterId] ?? [];
  const pools = poolsFor(CHAPTERS.find(c => c.id === chapterId));
  for (let round = 0; round < 40; round++) {
    const nodes = buildNodes(chapterId, layers);
    const kind = REQUIRED_ON_EVERY_PATH.find(k => pathAvoiding(nodes, k));
    if (!kind) return layers;
    const spots = pathAvoiding(nodes, kind).filter(n => !fixed.includes(n.layer));
    if (!spots.length) return layers;
    const spot = spots[Math.floor(rng() * spots.length)];
    const row = layers[spot.layer - 1].slice();
    const holder = row.findIndex(e => e[0] === kind);
    const pool = pools[kind] ?? [[kind, kind, ""]];
    if (holder >= 0) [row[holder], row[spot.lane]] = [row[spot.lane], row[holder]];
    else row[spot.lane] = pool[Math.floor(rng() * pool.length)];
    layers = layers.map((l, i) => (i === spot.layer - 1 ? row : l));
  }
  return layers;
}

const layoutCache = new Map();

/**
 * Chapter nodes for a route seed. Chapters 1-2 are reshuffled per seed (node
 * kinds, names, encounters; the fork shape, entrance, 第 8 步精英 gate and the
 * boss stay), retrying until every path has a 祭壇, 營火, 奇遇 and 黑市 (連鎖
 * 事件必達防呆). Chapter 3 and seedless routes use the hand-made layout.
 */
export function chapterNodes(chapterId, seed) {
  const chapter = CHAPTERS.find(c => c.id === chapterId);
  if (!chapter) return [];
  if (!seed || !FIXED_LAYERS[chapterId]) return CHAPTER_NODES[chapterId];
  const key = `${chapterId}:${seed}`;
  if (layoutCache.has(key)) return layoutCache.get(key);
  const rng = seededRng(Number(seed) * 31 + chapterId * 7919);
  let nodes = CHAPTER_NODES[chapterId];
  for (let attempt = 0; attempt < 400; attempt++) {
    const candidate = buildNodes(chapterId, repairLayers(chapterId, randomLayers(chapter, rng), rng));
    if (validLayout(candidate)) {
      nodes = candidate;
      break;
    }
  }
  layoutCache.set(key, nodes);
  return nodes;
}

/** A node of the route's own (seeded) chapter map. */
export function nodeById(route, id) {
  if (!id) return null;
  const chapter = Number(String(id).match(/^c(\d+)-/)?.[1]);
  return chapterNodes(chapter, route?.seed).find(n => n.id === id) ?? null;
}

/** "battle>event>shrine…" for the walked nodes (路線序列). */
export function routeKinds(route) {
  return (route?.visited ?? []).map(id => nodeById(route, id)?.type ?? "?");
}

export function chapterInfo(chapter) {
  return CHAPTERS.find(c => c.id === chapter) ?? CHAPTERS[0];
}

export function chapterSteps(chapter) {
  return chapterInfo(chapter).layers.length;
}

export function startRoute(chapter = 1, seed = undefined) {
  return seed ? { chapter, at: null, visited: [], seed } : { chapter, at: null, visited: [] };
}

export function routeNode(route) {
  return route?.at ? nodeById(route, route.at) : null;
}

/** Current step (0 = at the entrance). */
export function routeStep(route) {
  return routeNode(route)?.layer ?? 0;
}

/** Nodes the player may walk to next. */
export function nextChoices(route) {
  const nodes = chapterNodes(route?.chapter, route?.seed) ?? [];
  const here = routeNode(route);
  if (!here) return nodes.filter(n => n.layer === 1);
  return here.links.map(id => nodeById(route, id)).filter(Boolean);
}

export function canMoveTo(route, id) {
  return nextChoices(route).some(n => n.id === id);
}

export function moveTo(route, id) {
  if (!canMoveTo(route, id)) return route;
  return {
    ...route,
    at: id,
    visited: [...(route.visited ?? []), id],
  };
}

/** How many layers ahead of the current step are fully revealed. */
export const SIGHT_LAYERS = 2;

/**
 * Fog of war (v0.5): everything up to SIGHT_LAYERS layers ahead is clear,
 * and so is the chapter boss (the goal is always in view). Nodes further
 * away are silhouettes: their kind shows, their name stays "???".
 */
export function visibleIds(route) {
  const ids = new Set(route?.visited ?? []);
  if (route?.at) ids.add(route.at);
  for (const n of nextChoices(route)) ids.add(n.id);
  const horizon = routeStep(route) + SIGHT_LAYERS;
  for (const n of chapterNodes(route?.chapter, route?.seed) ?? []) {
    if (n.layer <= horizon || n.type === "boss") ids.add(n.id);
  }
  return ids;
}

export function isChapterBoss(node) {
  return node?.type === "boss";
}

/** The 魔王城 boss: beating it ends the run with an ending. */
export function isFinalNode(node) {
  return node?.type === "boss" && node.chapter === LAST_CHAPTER;
}

export function nextChapterRoute(route) {
  return route.chapter >= LAST_CHAPTER ? route : startRoute(route.chapter + 1, route.seed);
}

/** Validate a saved route. */
export function isValidRoute(route) {
  if (!route || !CHAPTERS.some(c => c.id === route.chapter)) return false;
  if (route.at != null && nodeById(route, route.at)?.chapter !== route.chapter) return false;
  return Array.isArray(route.visited);
}

/** Total steps walked so far across all chapters (for the HUD). */
export function overallProgress(route) {
  const before = CHAPTERS.filter(c => c.id < route.chapter).reduce(
    (sum, c) => sum + c.layers.length,
    0
  );
  const total = CHAPTERS.reduce((sum, c) => sum + c.layers.length, 0);
  return { done: before + routeStep(route), total };
}
