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
});
