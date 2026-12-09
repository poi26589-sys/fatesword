/**
 * Three-chapter branching route with fog of war.
 *
 *   第一章：初入迷霧森林（12 步）→ 第二章：古代遺蹟溫泉鄉（12 步）
 *   → 第三章：魔王城核心大廳（4 步，最終決戰與真結局）
 *
 * Each chapter is a list of layers (left → right). A node links to one or more
 * nodes in the next layer; the links are derived from the layer widths so every
 * node is reachable and every node has a way forward (with lane changes).
 *
 * Route state (saved): { chapter, at, visited } where `at` is the current node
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
    ["camp", "林間營火", "國王留下的野餐墊"],
  ],
  [
    ["event", "粉紅聖光地帶", "閃光彈級的戀愛氣息"],
    ["battle", "骸骨與魔狼", "加班骷髏帶狗上工", "boneandwolf"],
    ["event", "飛鴿驛站", "公主的信鴿在這轉機"],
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
  [["battle", "遺蹟入口・溫泉鄉關卡", "邪教徒在收門票", "cultist"]],
  [
    ["event", "冒泡的溫泉", "泡泡裡浮出一封信"],
    ["battle", "蒸氣怨靈", "怨靈在三溫暖裡冷笑", "wraith"],
  ],
  [
    ["merchant", "黑市商人・阿財", "阿財改賣溫泉蛋"],
    ["battle", "溫泉蝙蝠洞", "倒掛的魔狼？不，是蝙蝠", "wolf"],
    ["shrine", "遺蹟祭壇", "古代人的骰子"],
  ],
  [
    ["battle", "古代骸骨守衛", "退休骷髏被抓回來加班", "skeleton"],
    ["camp", "足湯休息站", "泡腳回血"],
    ["event", "浴衣攤販", "國王與魔王訂了情侶浴衣"],
  ],
  [
    ["shrine", "月光浴場祭壇", "命運在水面閃爍"],
    ["event", "遺蹟石碑", "刻滿了排列組合"],
    ["battle", "邪教溫泉團", "整團邪教徒在泡湯", "cultists"],
  ],
  [
    ["camp", "露天營火", "烤溫泉饅頭"],
    ["battle", "失戀小惡魔", "被蜜月閃瞎的小惡魔", "imps"],
    ["merchant", "黑市商人・阿財", "阿財推出蜜月套票"],
  ],
  [
    ["event", "粉紅泡泡湯", "閃光指數爆表"],
    ["battle", "遺蹟怨靈群", "怨靈們組團冷笑", "wraiths"],
    ["shrine", "古代命運祭壇", "古代版灌鉛骰？"],
  ],
  [
    ["elite", "溫泉守護魔狼王", "精英：不准偷看國王泡湯", "wolfking"],
    ["camp", "瀑布營火", "聽瀑布聲休息"],
  ],
  [
    ["event", "飛鴿速遞站", "公主的催簽快遞到了"],
    ["battle", "骸骨溫泉兵團", "骷髏泡湯會散架", "bones"],
  ],
  [
    ["merchant", "黑市商人・阿財", "阿財的出清大拍賣"],
    ["shrine", "最終遺蹟祭壇", "最後一次改寫命運"],
  ],
  [
    ["camp", "決戰前溫泉", "泡完湯準備決戰"],
    ["event", "可疑的老千", "三張牌，猜猜紅心在哪"],
  ],
  [
    [
      "boss",
      "溫泉鄉女將・怨靈老闆娘",
      "第二章關底 Boss",
      "onsenboss",
    ],
  ],
];

const CH3 = [
  [["battle", "惡魔前哨", "魔王城員工宿舍", "imps"]],
  [
    ["camp", "城門前營火", "最後一次烤棉花糖"],
    ["merchant", "黑市商人・阿財", "阿財在城門口擺攤"],
  ],
  [["elite", "城門守衛", "守門精英：不准打擾蜜月", "elite"]],
  [["boss", "魔王城", "拯救，還是打擾？", "kingguard"]],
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
  },
  {
    id: 2,
    title: "第二章：古代遺蹟溫泉鄉",
    short: "古代遺蹟溫泉鄉",
    tagline: "國王與魔王的泡湯行程",
    bg: null,
    theme: "onsen",
    layers: CH2,
  },
  {
    id: 3,
    title: "第三章：魔王城核心大廳",
    short: "魔王城核心大廳",
    tagline: "最終決戰與真結局",
    bg: "castle.webp",
    theme: "castle",
    layers: CH3,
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

function buildChapter(chapter) {
  const nodes = [];
  chapter.layers.forEach((layer, li) => {
    layer.forEach(([kind, name, subtitle, encounter], j) => {
      // Side events are drawn at random, so every ❓ node carries the same
      // honest label instead of a flavour name that promises one event.
      const unknown = kind === "event";
      nodes.push({
        id: `c${chapter.id}-${li + 1}-${j + 1}`,
        chapter: chapter.id,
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
  chapter.layers.forEach((layer, li) => {
    const next = chapter.layers[li + 1];
    if (!next) return;
    layer.forEach((_, j) => {
      const node = nodes.find(n => n.layer === li + 1 && n.lane === j);
      node.links = linkTargets(j, layer.length, next.length, li).map(
        k => `c${chapter.id}-${li + 2}-${k + 1}`
      );
    });
  });
  return Object.freeze(nodes.map(n => Object.freeze(n)));
}

export const CHAPTER_NODES = Object.freeze(
  Object.fromEntries(CHAPTERS.map(c => [c.id, buildChapter(c)]))
);
export const ROUTE_NODES_BY_ID = Object.freeze(
  Object.fromEntries(
    Object.values(CHAPTER_NODES)
      .flat()
      .map(n => [n.id, n])
  )
);

export function chapterInfo(chapter) {
  return CHAPTERS.find(c => c.id === chapter) ?? CHAPTERS[0];
}

export function chapterSteps(chapter) {
  return chapterInfo(chapter).layers.length;
}

export function startRoute(chapter = 1) {
  return { chapter, at: null, visited: [] };
}

export function routeNode(route) {
  return route?.at ? (ROUTE_NODES_BY_ID[route.at] ?? null) : null;
}

/** Current step (0 = at the entrance). */
export function routeStep(route) {
  return routeNode(route)?.layer ?? 0;
}

/** Nodes the player may walk to next. */
export function nextChoices(route) {
  const nodes = CHAPTER_NODES[route?.chapter] ?? [];
  const here = routeNode(route);
  if (!here) return nodes.filter(n => n.layer === 1);
  return here.links.map(id => ROUTE_NODES_BY_ID[id]).filter(Boolean);
}

export function canMoveTo(route, id) {
  return nextChoices(route).some(n => n.id === id);
}

export function moveTo(route, id) {
  if (!canMoveTo(route, id)) return route;
  return {
    chapter: route.chapter,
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
  for (const n of CHAPTER_NODES[route?.chapter] ?? []) {
    if (n.layer <= horizon || n.type === "boss") ids.add(n.id);
  }
  return ids;
}

export function isChapterBoss(node) {
  return node?.type === "boss";
}

/** The 魔王城 boss: beating it ends the run with the true ending. */
export function isFinalNode(node) {
  return node?.type === "boss" && node.chapter === LAST_CHAPTER;
}

export function nextChapterRoute(route) {
  return route.chapter >= LAST_CHAPTER ? route : startRoute(route.chapter + 1);
}

/** Validate a saved route. */
export function isValidRoute(route) {
  if (!route || !CHAPTERS.some(c => c.id === route.chapter)) return false;
  if (route.at != null && ROUTE_NODES_BY_ID[route.at]?.chapter !== route.chapter)
    return false;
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
