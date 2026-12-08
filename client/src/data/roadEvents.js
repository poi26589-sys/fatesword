/**
 * Road-side comedy events for the map's "?" node: eyewitness reports of the
 * Demon King and the Uncle King's honeymoon. Data only; the effects are
 * resolved in systems/roadEventEngine.js by (eventId, choiceId).
 */
export const ROAD_EVENTS = Object.freeze([
  {
    id: "diary",
    title: "《腹肌魔王愛上哭哭美男》遺落日記",
    icon: "book",
    line: "第 3 天，美男子國王含著淚說魔王城床太硬，本王連夜把地脈魔晶拆了改造成彈簧床……",
    note: "你在路邊草叢撿到一本粉紅色日記本，封面燙金寫著「魔王の秘密♡」。",
    choices: [
      {
        id: "study",
        label: "認真研讀魔力結構",
        effect: "回復 20 HP · 隨機 1 招技能骰子點數 +1",
      },
      {
        id: "blinded",
        label: "被閃瞎雙眼",
        effect: "受到 5 點精神傷害 · 下場戰鬥攻擊力 +25%",
        risky: true,
      },
    ],
  },
  {
    id: "goblins",
    title: "採購蜜月伴手禮的魔界小兵",
    icon: "bag",
    line: "魔王大人說國王只吃人類村莊的草莓大福……我們已經排隊排了三個小時了！",
    note: "兩隻提著大包小包的哥布林在路邊抱怨，購物清單比牠們還高。",
    choices: [
      {
        id: "courier",
        label: "假裝是外送員幫忙指路",
        effect: "獲得治療藥水 · 回復 30% 最大生命",
      },
      {
        id: "steal",
        label: "直接搶走草莓大福",
        effect: "回復 15 HP · 下場戰鬥首回合無敵護盾",
        risky: true,
      },
    ],
  },
  {
    id: "pigeon",
    title: "公主派來的「催簽名」信鴿",
    icon: "mail",
    line: "別忘了重點是簽名！人帶不回來沒關係，手印蓋好也算數！",
    note: "一隻眼神犀利的信鴿俯衝而下，腳上綁著公主的加急信，信紙還有香水味。",
    choices: [
      {
        id: "reply",
        label: "回信敷衍公主",
        effect: "獲得 12 點護盾（帶進下場戰鬥）",
      },
      {
        id: "pray",
        label: "向信鴿祈禱好運",
        effect: "免費擲雙骰：總和 ≥ 8 時隨機 1 招技能升為「強效」",
        risky: true,
      },
    ],
  },
  {
    id: "vending",
    title: "路邊的「機率之神」自動販賣機",
    icon: "dice",
    line: "投幣決定命運。（本機不找零、不退貨、不保證有貨）",
    note: "荒郊野外擺著一台破舊販賣機，按鈕上的字被磨得只剩「運」和「命」。",
    choices: [
      {
        id: "smack",
        label: "花費 10 HP 拍打販賣機",
        effect: "隨機獲得 1 招其他職業基礎技能（擲雙骰決定強弱）",
        risky: true,
      },
      {
        id: "bow",
        label: "禮貌鞠躬後離開",
        effect: "無事發生 · 心情變好回復 10 HP",
      },
    ],
  },
  {
    id: "kingWatch",
    title: "國王的心不在焉委託",
    icon: "crown",
    line: "魔王蜜月時一直偷看懷錶、寫小本本……他、他是不是變心了？變心機率至少 80%！（拭淚）",
    note: "美男子國王偷偷溜出套房，抓著你的袖子不放，眼眶紅得像兔子。",
    choices: [
      {
        id: "home",
        label: "勸國王快回宮",
        effect: "+30 金幣 · 下場戰鬥首回合手忙腳亂（傷害 -15%）",
      },
      {
        id: "spy",
        label: "幫忙當狗仔偷查",
        effect: "真相大白：國王賞你 1 顆【黑市灌鉛魔骰】＋回復 40 HP",
      },
    ],
  },
  {
    id: "sunglasses",
    title: "救救單身魔物！抗閃光墨鏡委託",
    icon: "glasses",
    line: "魔王跟國王在湖邊互餵馬卡龍……那道粉紅聖光，我們單身魔物的眼睛要瞎了啦！",
    note: "一隻哥布林和一隻魔狼抱頭蹲在樹下，眼睛被閃得只剩兩條線。",
    choices: [
      {
        id: "buy",
        label: "花 15 金幣代購抗閃光墨鏡",
        effect: "魔物護送你：跳過下一場小怪戰鬥（照領金幣）＋下場戰鬥開場護盾 15",
      },
      {
        id: "tease",
        label: "補刀：「前面溫泉鄉更閃喔」",
        effect: "+25 金幣，但魔物逃跑前丟石頭砸你 -8 HP",
        risky: true,
      },
    ],
  },
  {
    id: "cardsharp",
    title: "數學詐欺犯：期望值三張牌老千",
    icon: "cards",
    line: "三張牌，找到紅心王后就賠你三倍！期望值超划算的啦～（袖口露出一角紅心）",
    note: "一個戴墨鏡的社畜骷髏兵擺了張小折疊桌，桌上三張牌蓋著。紅心根本不在桌上：P(A) = 0。",
    choices: [
      {
        id: "bet",
        label: "花 20 金幣下注",
        effect: "翻出黑桃，錢沒了 · 解鎖成就【數學老師在哭泣】",
        risky: true,
      },
      {
        id: "flip",
        label: "掀桌抓老千（洞察擲骰 ≥ 6）",
        effect: "成功：奪取【紅心王后護身符】（暴擊率提升）· 失敗：被老千偷襲 -12 HP",
        risky: true,
      },
    ],
  },
  {
    id: "slimeCombo",
    title: "史萊姆情侶的排列組合選擇困難",
    icon: "jelly",
    line: "5 種果凍豆挑 3 種當伴手禮……到底有幾種挑法啦？算不出來我們就要吵架了！",
    note: "一對史萊姆情侶抱著 5 包果凍豆，已經在路中間糾結了三個小時。",
    choices: [
      {
        id: "answer",
        label: "秒答：C(5,3) = 10 種",
        effect: "回復 25 HP＋果凍豆能量：下一場戰鬥第一招技能 ×2 強效",
      },
      {
        id: "guess",
        label: "亂猜：120 種",
        effect: "它們算到當機，你趁機撿走 +20 金幣",
        risky: true,
      },
    ],
  },
  {
    id: "pigeonExpress",
    title: "公主的皇家飛鴿催簽快遞",
    icon: "mail",
    line: "速乾印泥已附上！請父王立刻按手印，本宮的加冕禮服都訂好了喔～",
    note: "一隻戴著小皇冠的信鴿降落，背上綁著野餐籃和一盒「速乾印泥」。",
    choices: [
      {
        id: "snack",
        label: "偷吃野餐籃裡的馬卡龍",
        effect: "回復 25 HP · 被信鴿啄走 5 金幣（滿血時改為下場戰鬥護盾 +20）",
      },
      {
        id: "tip",
        label: "收下公主的加急小費",
        effect: "+25 金幣 · 「催簽工具人」：下場戰鬥攻擊 +10%",
      },
    ],
  },
].map(event =>
  Object.freeze({
    ...event,
    choices: Object.freeze(event.choices.map(choice => Object.freeze(choice))),
  })
));

export const ROAD_EVENTS_BY_ID = Object.freeze(
  Object.fromEntries(ROAD_EVENTS.map(event => [event.id, event]))
);

/** Tuning numbers kept next to the data so balance changes stay in one place. */
export const ROAD_EVENT_RULES = Object.freeze({
  diaryHeal: 20,
  blindedDamage: 5,
  angerAttackBonus: 0.25,
  potionMaxHpRatio: 0.3,
  daifukuHeal: 15,
  invulnerableTurns: 1,
  replyShield: 12,
  prayThreshold: 8,
  vendingCost: 10,
  bowHeal: 10,
  kingGold: 30,
  kingClumsy: 0.15,
  kingHeal: 40,
  sunglassesCost: 15,
  teaseGold: 25,
  teaseDamage: 8,
  sunglassesShield: 15,
  insightTarget: 6,
  ambushDamage: 12,
  snackShield: 20,
  betCost: 20,
  heartQueenCrit: 0.2,
  slimeHeal: 25,
  guessGold: 20,
  snackHeal: 25,
  snackGoldLoss: 5,
  tipGold: 25,
  tipAttack: 0.1,
});
