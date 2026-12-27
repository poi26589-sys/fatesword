/**
 * Three-chapter branching route with fog of war.
 *
 *   第一章：初入迷霧森林（12 步）→ 第二章：古代遺蹟溫泉鄉（12 步）
 *   → 第三章：魔王城甜蜜寢宮（12 步，最終決戰與七大結局）
 *
 * v1.0: every new run carries a `seed`; all three chapters are reshuffled
 * from it (see chapterNodes).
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
    ["battle", "蜂蜜小徑", "史萊姆偷吃蜜月蜂蜜", "slime"],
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
    ["event", "林間野餐墊", "別西卜留下的野餐墊"],
  ],
  [
    ["event", "粉紅聖光地帶", "閃光彈級的戀愛氣息"],
    ["camp", "精英戰前營火", "烤棉花糖、回血、磨技能"],
    ["battle", "骸骨與魔狼", "加班骷髏帶狗上工", "boneandwolf"],
  ],
  [
    // Both forks are elite fights: no painless detour before the boss.
    ["elite", "精英前哨戰：石像鬼攝影師", "精英：專拍蜜月寫真的狗仔", "gargoyle"],
    ["elite", "高難度精英事件：怨靈抗議團長", "精英：怨靈們的反蜜月抗議團", "wraithlord"],
  ],
  [
    ["battle", "星空夜市", "怨靈在攤位前冷笑", "wraith"],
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
    ["battle", "足湯搶位戰", "饅頭猴雙人組先占位", "monkeys"],
    ["event", "浴衣攤販", "別西卜與撒旦訂了情侶浴衣"],
  ],
  [
    ["shrine", "月光浴場祭壇", "命運在水面閃爍"],
    ["event", "遺蹟石碑", "刻滿了排列組合"],
    ["battle", "搓澡赤鬼", "強制搓澡服務，不收錢", "oni"],
  ],
  [
    ["event", "露天烤架", "有人在烤溫泉饅頭"],
    ["battle", "饅頭猴雙人組", "猴子們組團搶饅頭", "monkeys"],
    ["merchant", "黑市商人・阿財", "阿財推出蜜月套票"],
  ],
  [
    ["battle", "竹筒水鹿", "水鹿嫌你泡太久", "deer"],
    ["camp", "精英戰前足湯", "泡腳、回血、磨技能"],
    ["shrine", "古代命運祭壇", "古代版灌鉛骰？"],
  ],
  [
    ["elite", "精英：溫泉攝影狗仔妖精", "專拍別西卜泡湯照的狗仔", "tanuki"],
    ["elite", "精英：黃金鴨子澡盆戰車", "黃金澡盆一路撞過來了", "duckking"],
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
  [
    ["merchant", "黑市商人・阿財", "阿財在城門口擺攤"],
    ["battle", "婚禮蛋糕試吃區", "蛋糕會咬人", "cakemimic"],
  ],
  [
    ["event", "寢宮走廊", "牆上掛滿了別西卜的照片"],
    ["battle", "抱枕儲藏室", "別西卜的抱枕幽靈在站崗", "pillowghost"],
    ["shrine", "魔王城祭壇", "連骰子都繫上了蝴蝶結"],
  ],
  [
    ["battle", "抱枕走廊", "抱枕幽靈在巡邏", "pillowghost"],
    ["event", "婚禮排練廳", "骷髏樂隊正在練進行曲"],
    ["battle", "愛心黑騎士", "以愛之名，此路不通", "heartknight"],
  ],
  [
    ["battle", "撒嬌三頭犬狗屋", "三顆頭輪流要你摸", "cerberus"],
    ["event", "傳令官休息室", "撒旦的傳令官在這裡交接"],
    ["merchant", "黑市商人・阿財", "阿財兼賣婚禮小物"],
  ],
  [
    ["battle", "魔王秘書室", "秘書官在整理婚禮名單", "secretary"],
    ["event", "御花園", "玫瑰花叢旁的野餐墊"],
    ["shrine", "寢宮玫瑰祭壇", "花瓣占卜其實也是機率"],
  ],
  [
    ["battle", "情書收發室", "女僕長與蝙蝠在分類情書", "maidbat"],
    ["camp", "精英戰前營火", "一邊烤馬卡龍一邊磨技能"],
    ["event", "密道", "聽說通往頸枕收藏室"],
  ],
  [
    ["elite", "精英：魔王軍首席婚禮企劃師", "流程表上沒有「打擾」這一項", "planner"],
    ["elite", "精英：傲嬌龍人總司令", "「才、才不是為了保護蜜月！」", "general"],
  ],
  [
    ["battle", "紅毯衛兵", "愛心黑騎士守著紅毯", "heartknight"],
    ["event", "紅毯盡頭", "賓客名單上有你的名字"],
  ],
  [
    ["battle", "寢宮門禁", "三頭犬換班站崗", "cerberus"],
    ["merchant", "黑市商人・阿財", "阿財的婚禮前清倉"],
  ],
  [
    ["camp", "決戰前營火", "決戰前最後的休息"],
    ["shrine", "寢宮門前祭壇", "最後一次改寫命運"],
  ],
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

/** Layers (1-based) that keep their hand-made content: entrance, 精英 gate, boss. */
const FIXED_LAYERS = Object.freeze({ 1: [1, 8, 12], 2: [1, 8, 12], 3: [1, 8, 12] });
/**
 * 營火 never wander: one stands on the step before the 精英 gate, one on the step
 * before the Boss (where every road can turn to it). [layer (1-based), lane].
 */
export const CAMP_SLOTS = Object.freeze([Object.freeze([7, 1]), Object.freeze([11, 0])]);
const isCampSlot = (li, lane) => CAMP_SLOTS.some(([layer, at]) => layer === li + 1 && at === lane);
/**
 * v1.1 黃金比例: the other 21 shuffled steps of a 12-step chapter are dealt from
 * this exact bag: with the fixed entrance fight that is 9 normal battles,
 * 7 奇遇, 3 祭壇 and 3 黑市 per chapter (plus the 2 fixed 營火).
 */
export const NODE_BAG = Object.freeze({ battle: 8, event: 7, shrine: 3, merchant: 3 });
/** Every walk from step 1 to the boss meets at least this many of each. */
export const PATH_MINIMUMS = Object.freeze({ shrine: 1, battle: 3, event: 2 });
/** Never two of these in a row along a path. */
const NO_REPEAT = Object.freeze(["camp", "shrine", "merchant"]);

/** Fewest nodes of `kind` on any walk from step 1 to the boss. */
export function minOnPath(nodes, kind) {
  const byId = Object.fromEntries(nodes.map(n => [n.id, n]));
  const memo = new Map();
  const walk = node => {
    if (memo.has(node.id)) return memo.get(node.id);
    const own = node.type === kind ? 1 : 0;
    const rest = node.links.length ? Math.min(...node.links.map(id => walk(byId[id]))) : 0;
    memo.set(node.id, own + rest);
    return own + rest;
  };
  return Math.min(...nodes.filter(n => n.layer === 1).map(walk));
}

/** Does every path from layer 1 to the boss contain a node of `kind`? */
export function everyPathHas(nodes, kind) {
  return minOnPath(nodes, kind) >= 1;
}

/** Two linked steps of the same rest/shop kind (祭壇接祭壇…)? */
export function hasBackToBack(nodes) {
  const byId = Object.fromEntries(nodes.map(n => [n.id, n]));
  return nodes.some(
    n => NO_REPEAT.includes(n.type) && n.links.some(id => byId[id]?.type === n.type)
  );
}

export const REQUIRED_ON_EVERY_PATH = Object.freeze(["shrine"]);

export function validLayout(nodes) {
  return (
    Object.entries(PATH_MINIMUMS).every(([kind, min]) => minOnPath(nodes, kind) >= min) &&
    !hasBackToBack(nodes) &&
    nodes.some(n => n.type === "merchant")
  );
}

/** Which third of the chapter a step belongs to (for fitting names). */
function band(layer) {
  return layer <= 4 ? "early" : layer <= 7 ? "mid" : "late";
}

/**
 * Flavour entries of the hand-made layout, by kind, tagged with the part of
 * the chapter they were written for (「決戰前…」 is a late-chapter name).
 */
function poolsFor(chapter) {
  const pools = {};
  chapter.layers.forEach((layer, li) =>
    layer.forEach(entry => (pools[entry[0]] ??= []).push({ entry, band: band(li + 1) }))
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

/** Deal the node bag over the free steps; kinds stay distinct inside a step. */
function dealKinds(chapter, rng) {
  const fixed = FIXED_LAYERS[chapter.id] ?? [];
  const bag = shuffled(
    Object.entries(NODE_BAG).flatMap(([kind, n]) => Array(n).fill(kind)),
    rng
  );
  const kinds = [];
  for (const [li, layer] of chapter.layers.entries()) {
    if (fixed.includes(li + 1)) {
      kinds.push(null);
      continue;
    }
    const row = [];
    for (let lane = 0; lane < layer.length; lane++) {
      if (isCampSlot(li, lane)) {
        row.push("camp");
        continue;
      }
      let at = bag.findIndex(k => !row.includes(k));
      if (at < 0) at = 0;
      row.push(bag.splice(at, 1)[0]);
    }
    kinds.push(row);
  }
  return kinds;
}

/** Names / encounters for dealt kinds, preferring ones written for that part. */
function dressLayers(chapter, kinds, rng) {
  const pools = poolsFor(chapter);
  const used = new Set();
  return chapter.layers.map((layer, li) => {
    if (!kinds[li]) return layer;
    const here = band(li + 1);
    return kinds[li].map((kind, lane) => {
      if (isCampSlot(li, lane)) return layer[lane]; // its own 營火 entry
      const pool = pools[kind] ?? [{ entry: [kind, kind, ""], band: here }];
      const fresh = pool.filter(p => !used.has(p.entry));
      // 「最後一次」「決戰前」 names never leave the end of the chapter.
      const fits = fresh.filter(p => p.band === here || (here !== "late" && p.band !== "late"));
      const late = pool.filter(p => here === "late" || p.band !== "late");
      const choices = fits.length ? fits : late.length ? late : pool;
      const pick = choices[Math.floor(rng() * choices.length)];
      used.add(pick.entry);
      return pick.entry;
    });
  });
}

/** [hard rule violations, same-kind forks inside one step] for a layout. */
function violations(nodes) {
  let hard = 0;
  for (const [kind, min] of Object.entries(PATH_MINIMUMS))
    hard += Math.max(0, min - minOnPath(nodes, kind));
  const byId = Object.fromEntries(nodes.map(n => [n.id, n]));
  for (const n of nodes)
    if (NO_REPEAT.includes(n.type)) hard += n.links.filter(id => byId[id]?.type === n.type).length;
  let soft = 0;
  for (let l = 1; l <= 12; l++) {
    const row = nodes.filter(n => n.layer === l).map(n => n.type);
    soft += row.length - new Set(row).size;
  }
  return hard * 100 + soft;
}

/**
 * Local search: swap two dealt steps (the bag's counts never change) while
 * the rule violations do not grow, until every hard rule holds; then keep
 * polishing a little so forks offer different kinds where possible.
 */
function searchKinds(chapter, start, probe, rng) {
  const slots = [];
  start.forEach((row, li) => row?.forEach((_, lane) => !isCampSlot(li, lane) && slots.push([li, lane])));
  let kinds = start.map(row => (row ? [...row] : row));
  let score = violations(probe(kinds));
  let polish = 0;
  for (let step = 0; step < 2500 && score > 0; step++) {
    if (score < 100 && ++polish > 300) break;
    const a = slots[Math.floor(rng() * slots.length)];
    const b = slots[Math.floor(rng() * slots.length)];
    if (kinds[a[0]][a[1]] === kinds[b[0]][b[1]]) continue;
    const next = kinds.map(row => (row ? [...row] : row));
    [next[a[0]][a[1]], next[b[0]][b[1]]] = [next[b[0]][b[1]], next[a[0]][a[1]]];
    const s = violations(probe(next));
    if (s <= score || rng() < 0.01) {
      kinds = next;
      score = s;
    }
  }
  return { kinds, score };
}

const layoutCache = new Map();

/**
 * Chapter nodes for a route seed. Chapters are reshuffled per seed (node
 * kinds, names, encounters; the fork shape, entrance, 第 8 步精英 gate and the
 * boss stay, and so do the two 營火), dealt from NODE_BAG and retried until
 * every path has a 祭壇, at least 3 normal battles and 2 奇遇.
 * Seedless routes use the hand-made layout.
 */
export function chapterNodes(chapterId, seed) {
  const chapter = CHAPTERS.find(c => c.id === chapterId);
  if (!chapter) return [];
  if (!seed || !FIXED_LAYERS[chapterId]) return CHAPTER_NODES[chapterId];
  const key = `${chapterId}:${seed}`;
  if (layoutCache.has(key)) return layoutCache.get(key);
  const rng = seededRng(Number(seed) * 31 + chapterId * 7919);
  let nodes = CHAPTER_NODES[chapterId];
  const probe = kinds =>
    buildNodes(
      chapterId,
      chapter.layers.map((layer, li) => (kinds[li] ? kinds[li].map(k => [k, k, ""]) : layer))
    );
  let best = null;
  for (let restart = 0; restart < 16; restart++) {
    const found = searchKinds(chapter, dealKinds(chapter, rng), probe, rng);
    if (!best || found.score < best.score) best = found;
    if (best.score < 100) break;
  }
  // Even an imperfect best try keeps the v1.1 node mix (never the old map).
  if (best) nodes = buildNodes(chapterId, dressLayers(chapter, best.kinds, rng));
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

/** Is a node of `type` still reachable ahead of the current node (this chapter)? */
export function typeAhead(route, type) {
  const seen = new Set();
  const queue = nextChoices(route).slice();
  while (queue.length) {
    const node = queue.shift();
    if (!node || seen.has(node.id)) continue;
    seen.add(node.id);
    if (node.type === type) return true;
    for (const id of node.links) queue.push(nodeById(route, id));
  }
  return false;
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
export function visibleIds(route, sight = SIGHT_LAYERS) {
  const ids = new Set(route?.visited ?? []);
  if (route?.at) ids.add(route.at);
  for (const n of nextChoices(route)) ids.add(n.id);
  const horizon = routeStep(route) + sight;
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
