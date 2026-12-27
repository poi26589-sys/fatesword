/**
 * 【黑市商人・阿財】 the travelling merchant and his shady goods.
 * `stash` items are kept in `player.items[stashKey]` until a later system
 * consumes them; `instant` items take effect on purchase.
 */
import { BATTLE_ITEM_LIST } from "./battleItems.js";

export const MERCHANT = Object.freeze({
  name: "黑市商人・阿財",
  line: "噓！別跟撒旦說是我賣給你的，這批貨連機率女神都不知道！",
  meetLine: "路邊巧遇旅行商人！",
  byeLine: "下次見啦～記得別說出去喔！",
});

export const MERCHANT_RULES = Object.freeze({
  shelfSize: 3,
  /** v1.3: gifts shown per visit. Every good sells once per run. */
  giftSize: 3,
  relicPrice: 90,
  vipDiscount: 0.2,
  luckyCoinBonus: 0.2,
  refreshCost: 15,
  maxRefreshes: 1,
  daifukuHeal: 35,
  bananaSlow: 0.8,
  bananaSeconds: 4,
});

export const MERCHANT_ITEMS = Object.freeze([
  {
    id: "sleepPill",
    name: "機率女神的安眠藥",
    icon: "💤",
    price: 65,
    kind: "stash",
    stashKey: "sleepPill",
    effect: "下一次獲得或疊加技能時，強制觸發女神睡著乘法（×1.5，偶爾 ×2）！",
  },
  {
    id: "copyScroll",
    name: "技能複製卷軸",
    icon: "📜",
    price: 55,
    kind: "instant",
    effect: "選一招已裝備的技能，立刻疊加強化（Lv+1、累加基礎傷害）。",
  },
  {
    id: "loadedDie",
    name: "灌鉛的幸運六面骰",
    icon: "🎲",
    price: 45,
    kind: "stash",
    stashKey: "loadedDie",
    effect: "下一次祭壇或事件擲雙骰，強制擲出 11 或 12！",
  },
  {
    id: "bloodDie",
    name: "黑市灌鉛魔骰",
    icon: "🩸",
    price: 30,
    kind: "stash",
    stashKey: "bloodDie",
    effect: "只能在命運祭壇使用：啟動時獻祭 10 HP，強制本次雙骰擲出 11～12 點（強）！",
  },
  {
    id: "blindBox",
    name: "缺一角融合盲盒",
    icon: "🎁",
    price: 50,
    kind: "instant",
    effect: "抽一張剛好能解鎖融合技的跨職業技能；全解鎖則改給隨機強效技能。",
  },
  {
    id: "flyer",
    name: "假傳單：買一送一出國旅行",
    icon: "✈️",
    price: 30,
    kind: "stash",
    stashKey: "flyerBonus",
    effect: "下次刺客試煉多帶 1 張傳單。",
  },
  {
    id: "bananaPeel",
    name: "空手道雞專用香蕉皮",
    icon: "🍌",
    price: 30,
    kind: "stash",
    stashKey: "bananaPeel",
    effect: "下次法師試煉，雞滑倒一次：移動慢 20%、多 4 秒。",
  },
  {
    id: "daifuku",
    name: "魔王城偷渡草莓大福",
    icon: "🍓",
    price: 20,
    kind: "instant",
    effect: "立刻回復 35 HP，順便聽一則撒旦蜜月八卦。",
  },
]);

/**
 * v1.1 高級補給 (金幣去化): in the same pool as the ordinary goods.
 */
export const PREMIUM_ITEMS = Object.freeze([
  {
    id: "whetstone",
    name: "皇家秘銀磨刀石",
    icon: "🗡️",
    price: 85,
    kind: "premium",
    attackBonus: 0.08,
    effect: "永久：所有技能傷害 +8%。",
  },
  {
    id: "vitalityPotion",
    name: "巨人之心生命藥劑",
    icon: "❤️‍🔥",
    price: 75,
    kind: "premium",
    maxHp: 15,
    effect: "永久：最大 HP +15，並立刻回復 15 HP。",
  },
  {
    id: "goldenDie",
    name: "頂級純金灌鉛骰組",
    icon: "🥇",
    price: 110,
    kind: "premium",
    stashKey: "loadedDie",
    count: 2,
    // Every good sells once per run (player.bought); this one says so on its card.
    rare: true,
    effect: "一次收進 2 顆【灌鉛的幸運六面骰】：之後兩次祭壇／事件擲骰強制 11～12。",
  },
]);

/**
 * v1.2 🔮 空間記憶水晶: +1 存檔格, in the shelf pool until all 9 slots are open.
 * Its price follows the next slot (saveSlots.js SLOT_PRICES); `price` here is
 * only the fallback.
 */
export const MEMORY_CRYSTAL = Object.freeze({
  id: "memoryCrystal",
  name: "空間記憶水晶",
  icon: "🔮",
  price: 40,
  kind: "crystal",
  effect: "永久擴充 +1 存檔格（跨局保存）。皇家時光存檔庫多一格可以 S/L！",
});

/**
 * 永久被動改運遺物 (90 金): in the shelf pool until owned.
 * Kept forever in `player.items[stashKey]`.
 */
export const RELICS = Object.freeze([
  {
    id: "cloverBrooch",
    name: "四葉草胸針",
    icon: "🍀",
    price: 90,
    kind: "relic",
    stashKey: "cloverBrooch",
    effect: "永久：擲出 0 點的骰子自動變成 1 點（再也不會丟生雞蛋）。",
  },
  {
    id: "luckyCoin",
    name: "雙面幸運硬幣",
    icon: "🪙",
    price: 90,
    kind: "relic",
    stashKey: "luckyCoin",
    effect: "永久：骰面總和為偶數的技能，傷害 +20%。",
  },
  {
    id: "vipCard",
    name: "皇家 VIP 折扣卡",
    icon: "💳",
    price: 90,
    kind: "relic",
    stashKey: "vipCard",
    effect: "永久：之後阿財的所有商品打 8 折（遺物本身除外）。",
  },
]);

/**
 * v1.0 皇家好感度禮物專區: three per visit, each sold once per run.
 * `affinity` deltas go through systems/affinity.js; `heal` restores HP.
 */
export const GIFTS = Object.freeze(
  [
    {
      id: "stampSet",
      name: "皇室特快催簽印章組",
      icon: "🖋️",
      price: 25,
      kind: "gift",
      affinity: { lilith: 2, beelzebub: -1 },
      effect: "莉莉絲 +2／別西卜 -1：「哥哥，蓋一下就好，一下下。」",
    },
    {
      id: "blackCoffee",
      name: "深夜加班防猝死黑咖啡",
      icon: "☕",
      price: 20,
      kind: "gift",
      affinity: { lilith: 1 },
      heal: 15,
      effect: "莉莉絲 +1・回復 15 HP：社畜與女王的共同語言。",
    },
    {
      id: "catPillow",
      name: "限定版紫色貓咪備用頸枕",
      icon: "🐱",
      price: 30,
      kind: "gift",
      affinity: { beelzebub: 2, satan: -1 },
      effect: "別西卜 +2／撒旦 -1：撒旦覺得自己的懷抱被取代了。",
    },
    {
      id: "macaron",
      name: "撒旦私房草莓馬卡龍",
      icon: "🍓",
      price: 25,
      kind: "gift",
      affinity: { beelzebub: 1, satan: 1 },
      heal: 25,
      effect: "別西卜 +1／撒旦 +1・回復 25 HP：兩人份的甜蜜，你偷吃一顆。",
    },
    {
      id: "cuteAlbum",
      name: "《觀察別西卜可愛瞬間》燙金精裝本",
      icon: "📸",
      price: 25,
      kind: "gift",
      affinity: { satan: 2 },
      effect: "撒旦 +2：撒旦當場收藏，順便把你加進好友名單。",
    },
  ].map(item => Object.freeze(item))
);

/** 連鎖關鍵禁書: sold only while 撒旦 is jealous (see blackMarket chainGoods). */
export const LOVE_BOOK = Object.freeze({
  id: "loveBook",
  name: "《愛妻解鎖 108 姿勢（？）全圖鑑》",
  icon: "📕",
  price: 40,
  kind: "stash",
  stashKey: "loveBook",
  affinity: Object.freeze({ satan: 4, lilith: -2 }),
  effect: "撒旦 +4／莉莉絲 -2・交給【撒旦傳令官】→ 撒旦好感 MAX，解除魔物傷害加倍！",
  quip: "莉莉絲：「你拿公費去買這種奇怪的書？！」",
});

/** Immune to 愛心閃光攻擊 and the 愛心雷射; sold only once those have begun. */
export const SUNGLASSES = Object.freeze({
  id: "sunglasses",
  name: "《絕對抗閃光・加厚黑墨鏡》",
  icon: "🕶️",
  price: 20,
  kind: "stash",
  stashKey: "sunglasses",
  affinity: Object.freeze({ beelzebub: -1, satan: -1 }),
  classAffinity: Object.freeze({ assassin: Object.freeze({ satan: 2 }), priest: Object.freeze({ lilith: -1 }) }),
  effect: "別西卜 -1／撒旦 -1・免疫「愛心閃光攻擊」與致盲（刺客改為撒旦 +1；牧師再莉莉絲 -1）",
  quip: "撒旦：「我們明明那麼甜，你戴墨鏡是什麼意思？」",
});

/**
 * v7 黑市雙刃劍: strong goods that cost somebody's affection. `affinity` is
 * applied on purchase, `classAffinity` on top of it for that class.
 */
export const DOUBLE_EDGED = Object.freeze(
  [
    LOVE_BOOK,
    {
      id: "timecard",
      name: "《別西卜の早起打卡考勤表》",
      icon: "⏰",
      price: 25,
      kind: "stash",
      stashKey: "timecard",
      affinity: { lilith: 2, beelzebub: -2 },
      classAffinity: { swordsman: { lilith: 2 } },
      effect: "莉莉絲 +2／別西卜 -2・每進新章節額外 +8 金津貼（劍士再莉莉絲 +2）",
      quip: "別西卜：「叛徒！你竟然幫我妹做打卡鐘？！」",
    },
    SUNGLASSES,
    {
      id: "concealer",
      name: "《莉莉絲的黑眼圈遮瑕膏》",
      icon: "🧴",
      price: 30,
      kind: "concealer",
      heal: 35,
      effect: "自己用：回復 35 HP＋淨化負面狀態，莉莉絲 -2／送給她：莉莉絲 +3（法師再 +2）",
      quip: "莉莉絲：「還是熬夜寫論文的法師懂我……！」",
    },
    {
      id: "fakePillow",
      name: "《皇家限定・二手貓咪頸枕（高仿）》",
      icon: "🧣",
      price: 35,
      kind: "stash",
      stashKey: "fakePillow",
      affinity: { beelzebub: -3, satan: 1 },
      classAffinity: { assassin: { beelzebub: -1 } },
      effect: "別西卜 -3／撒旦 +1・每場戰鬥開場自帶 +15 護盾（刺客再別西卜 -1）",
      quip: "別西卜：「這不是正品！你這騙子！」",
    },
  ].map(item => Object.freeze(item))
);

/** 阿財特選: ~25% of stalls, once per run. */
export const FORBIDDEN_BOOK = Object.freeze({
  id: "forbiddenBook",
  name: "《禁忌的跨職秘笈（阿財特選）》",
  icon: "🍽️",
  price: 150,
  kind: "forbidden",
  affinity: Object.freeze({ lilith: -3, satan: 1 }),
  classAffinity: Object.freeze({ priest: Object.freeze({ satan: 2 }) }),
  effect: "莉莉絲 -3／撒旦 +1・再開 1 次跨職技能＋頭頂「白瓷盤子」（全傷害 +10%，牧師再撒旦 +2）",
  quip: "阿財：「恭喜老闆！這個盤子會一直在你頭上發光喔！」",
});

/** 兩款互斥的神秘美白面膜: only one kind per run, both cure 印堂發黑. */
export const MASKS = Object.freeze(
  [
    {
      id: "maskPearl",
      name: "神秘美白面膜・皇家珍珠款",
      icon: "🧖",
      price: 35,
      kind: "mask",
      stashKey: "maskPearl",
      effect: "解除「印堂發黑」（與魔界黑炭款互斥，一輪只能買一款）。沒用到可轉賣莉莉絲。",
    },
    {
      id: "maskCharcoal",
      name: "神秘美白面膜・魔界黑炭款",
      icon: "🖤",
      price: 35,
      kind: "mask",
      stashKey: "maskCharcoal",
      effect: "解除「印堂發黑」（與皇家珍珠款互斥，一輪只能買一款）。沒用到可轉賣莉莉絲。",
    },
  ].map(item => Object.freeze(item))
);

/** 出售道具好感度彩蛋. */
export const SELL_OFFERS = Object.freeze(
  [
    {
      id: "sellPillow",
      keys: ["royalPillow"],
      icon: "🐱",
      label: "把【御用貓咪頸枕】賣給阿財",
      gold: 25,
      affinity: { beelzebub: -5 },
      ledger: "sell/royalPillow",
      effect: "+25 金・別西卜 -5",
      quip: "遠方傳來拖鞋被握緊的聲音。",
    },
    {
      id: "sellMask",
      keys: ["maskPearl", "maskCharcoal"],
      icon: "🧖",
      label: "把【神秘美白面膜】轉賣給莉莉絲",
      gold: 20,
      affinity: { lilith: 2 },
      ledger: "sell/mask",
      effect: "+20 金・莉莉絲 +2",
      quip: "莉莉絲：「熬夜批公文超需要的……才、才不是在謝你！」",
    },
  ].map(offer => Object.freeze(offer))
);

export const MERCHANT_ITEMS_BY_ID = Object.freeze(
  Object.fromEntries(
    [...MERCHANT_ITEMS, ...PREMIUM_ITEMS, MEMORY_CRYSTAL, ...RELICS, ...GIFTS, ...DOUBLE_EDGED, FORBIDDEN_BOOK, ...MASKS].map(item => [item.id, item])
  )
);

/** Stash keys shown as badges in the top bar. */
export const STASH_BADGES = Object.freeze([
  ...MERCHANT_ITEMS.filter(item => item.kind === "stash").map(item => ({
    key: item.stashKey,
    icon: item.icon,
    name: item.name,
  })),
  ...RELICS.map(item => ({ key: item.stashKey, icon: item.icon, name: item.name })),
  // Not sold: won from the cardsharp side event.
  { key: "heartQueen", icon: "♥️", name: "紅心王后護身符" },
  { key: LOVE_BOOK.stashKey, icon: LOVE_BOOK.icon, name: LOVE_BOOK.name },
  { key: SUNGLASSES.stashKey, icon: SUNGLASSES.icon, name: SUNGLASSES.name },
  { key: "timecard", icon: "⏰", name: "早起打卡考勤表（換章 +8 金）" },
  { key: "fakePillow", icon: "🧣", name: "高仿貓咪頸枕（開場護盾 +15）" },
  { key: "royalPillow", icon: "🐱", name: "御用貓咪頸枕（最終戰加油回血）" },
  { key: "plate", icon: "🍽️", name: "白瓷盤子（全傷害 +10%）" },
  { key: "maskPearl", icon: "🧖", name: "美白面膜・皇家珍珠款" },
  { key: "maskCharcoal", icon: "🖤", name: "美白面膜・魔界黑炭款" },
  { key: "oddCharm", icon: "🔮", name: "全奇數幸運符（奇數總和傷害 +20%）" },
  { key: "evenSeal", icon: "🎯", name: "全偶數暴擊章（偶數總和暴擊 +20%）" },
  { key: "expenseNote", icon: "🧾", name: "皇室報帳單（黑市折抵 15 金）" },
  { key: "leekCoupon", icon: "🥬", name: "阿財的良心券（下次購物 9 折）" },
  { key: "vipKey", icon: "🗝️", name: "VIP 秘密通道鑰匙（可跳過 1 場精英）" },
  ...BATTLE_ITEM_LIST.map(item => ({ key: item.key, icon: item.icon, name: `${item.name}（戰鬥中使用）` })),
]);

export const DAIFUKU_GOSSIP = Object.freeze([
  "聽說撒旦跟別西卜蜜月時，在溫泉旅館輸掉了整座城的房契。",
  "撒旦蜜月第三天就迷路了，因為他堅持不看地圖。",
  "莉莉絲說撒旦睡覺會說夢話：「機率女神…再擲一次…」",
  "蜜月旅行團是阿財揪的，買一送一，撒旦到現在還沒發現被坑。",
]);
