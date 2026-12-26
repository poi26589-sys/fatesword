/**
 * 奧義滿級的小驚喜. A Lv.5 skill cast MASTERY_GOAL more times unlocks one
 * harmless passive by its type, a gold card frame and its own battle-log line.
 * Nothing here ever changes a damage number.
 */
export const MASTERY_PASSIVES = Object.freeze({
  damage: Object.freeze({ id: "tip", icon: "🪙", name: "帥氣小費", text: "暴擊或強效時，戰利品額外 +2 金幣" }),
  utility: Object.freeze({ id: "breath", icon: "💗", name: "行雲流水", text: "施放時 30% 機率回復 2 HP" }),
});
export const MASTERY_RULES = Object.freeze({
  tipGold: 2,
  healChance: 0.3,
  heal: 2,
  /** Both passives together fire at most this often per battle: a treat, not a farm. */
  perBattle: 3,
});

export const MASTERY_QUIPS = Object.freeze({
  slash: "劈到第一百下，劍終於肯自己找角度了。",
  guard: "盾牌：「你舉我的次數，比你舉手發問還多。」",
  whirlwind: "轉完不暈了。這大概就是所謂的職業傷害。",
  resolve: "喊了這麼多次不屈，連敵人都會背了。",
  fireball: "火候剛好七分熟，廚房表示可以錄取。",
  frost: "冷到連冷笑話都結冰，這就是火候……不對，冰候。",
  magicshield: "護盾表面拋光完成，還能順便照鏡子。",
  meteor: "隕石公司來電：您是本月最佳客戶。",
  smite: "聖光：「又是你？好啦，老位置。」",
  heal: "熟練到閉著眼睛也能縫，病人請不要閉眼。",
  sanctuary: "天使打卡上班，今天也是準時的一天。",
  judgment: "判決書已經有範本了，填名字就好。",
  backstab: "背後那塊位置，已經可以登記成戶籍了。",
  poison: "調毒如調酒，今日特調：再見。",
  smoke: "煙霧濃度精準控制，消防局至今沒發現。",
  clones: "四個分身終於學會不要站在同一格。",
  shadowlash: "鞭子甩出了節奏感，暗影打起拍子。",
  siphon: "吸得又快又乾淨，手搖飲店想挖角你。",
  holyjudgment: "女神點頭：「嗯，這次有像我本人。」",
});
