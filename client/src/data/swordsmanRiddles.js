/**
 * Swordsman trial riddle bank. One riddle is drawn per maze visit; the
 * "correct" option is still decided at random (1/3), so these are jokes, not
 * knowledge checks. Every option carries the guard's comeback line, shown
 * whichever way the hidden answer falls.
 */
export const SWORDSMAN_RIDDLES = Object.freeze(
  [
    {
      id: "chicken-egg",
      question: "先有雞還是先有蛋？答錯的話，我會用學術的方式笑你。",
      options: [
        { text: "先有雞", quip: "雞：「謝謝你承認我是始祖。」蛋在旁邊默默裂開。" },
        { text: "先有蛋", quip: "蛋：「終於有人懂我。」雞當場擺出空手道起手式。" },
        { text: "雞蛋全都有", quip: "守衛：「這叫雙蛋黃，擲到 0+0 的人都懂。」" },
      ],
    },
    {
      id: "iron-feather",
      question: "1 公斤的鐵和 1 公斤的空手道雞羽毛，哪一個砸在法師頭上比較痛？",
      options: [
        { text: "1公斤的鐵", quip: "守衛：「物理正確，但法師說羽毛那隻雞會補一腳。」" },
        { text: "1公斤的雞毛", quip: "守衛：「羽毛不痛，痛的是羽毛主人隨後趕到。」" },
        { text: "看今天擲出幾點骰子", quip: "守衛：「擲出 6+6 的話鐵會變成棉花糖，世界就是這麼隨便。」" },
      ],
    },
    {
      id: "kidnap-elope",
      question: "撒旦半夜把別西卜擄走，請問這算綁架還是私奔？",
      options: [
        { text: "絕對是綁架", quip: "守衛：「別西卜出門前有打包行李、還帶了枕頭，你確定？」" },
        { text: "根本是私奔", quip: "守衛：「噓！莉莉絲在後面聽，你的賞金剛剛少了一半。」" },
        { text: "莉莉絲說繼承權比較重要", quip: "守衛：「你看到切結書了？那你知道的太多了。」" },
      ],
    },
    {
      id: "double-zero",
      question: "如果兩顆 0~6 的骰子同時擲出 0，請問數學老師會怎麼說？",
      options: [
        { text: "機率為 1/49", quip: "守衛：「答案正確，但老師聽完就把自己的技能換成丟生雞蛋。」" },
        { text: "手滑大失敗", quip: "守衛：「對，這就是本世界的官方術語，連教科書都這樣寫。」" },
        { text: "數學老師已辭職", quip: "守衛：「他去魔王城當會計了，聽說薪水是 0+0。」" },
      ],
    },
    {
      id: "slime-goblin",
      question: "迷宮左邊有 3 隻史萊姆，右邊有 2 隻哥布林，請問劍士現在應該先算哪一邊？",
      options: [
        { text: "先算左邊", quip: "守衛：「史萊姆在你算的時候分裂成 6 隻了，加油。」" },
        { text: "先算右邊", quip: "守衛：「哥布林說牠們迷路了，其實只有 1.5 隻。」" },
        { text: "不拔劍直接衝過去", quip: "守衛：「這是劍士唯一會的數學：先砍再說。」" },
      ],
    },
    {
      id: "lake-bone",
      question: "牧師在湖邊丟了一顆蛋，湖中女神舉起一根白骨頭，請問這合理嗎？",
      options: [
        { text: "非常合理", quip: "守衛：「女神說謝謝你的信任，順便問你掉的是金骨頭還是銀骨頭。」" },
        { text: "完全不合理", quip: "守衛：「旁邊那具骷髏正在找骨頭，你這樣說他會很難過。」" },
        { text: "別問，問就是世界規則", quip: "守衛：「恭喜你已經理解本作的劇本精髓。」" },
      ],
    },
    {
      id: "assassin-party",
      question: "刺客在滿是人的派對裡躲在角落，請問他現在的社恐指數是多少？",
      options: [
        { text: "50%", quip: "守衛：「那是他戴降噪耳機之後的數字。」" },
        { text: "100%", quip: "守衛：「剛剛有人問他『最近好嗎？』，他已經溢位到 101%。」" },
        { text: "已經社會性死亡", quip: "守衛：「他還活著，只是正在假裝自己是盆栽。」" },
      ],
    },
    {
      id: "demon-gift",
      question: "撒旦想送別西卜生日禮物，請問下列哪一個最不會被退貨？",
      options: [
        { text: "一座溫泉", quip: "守衛：「別西卜的紙條上確實寫了溫泉很不錯，你很懂。」" },
        { text: "莉莉絲的王位切結書", quip: "守衛：「莉莉絲會先退貨你。」" },
        { text: "兩顆灌鉛黑骰", quip: "守衛：「浪漫，因為只會擲出 0 或 6，就像他們的愛情。」" },
      ],
    },
  ].map(riddle =>
    Object.freeze({
      ...riddle,
      options: Object.freeze(riddle.options.map(option => Object.freeze(option))),
    })
  )
);

/** Draw one riddle for a maze visit. */
export function pickRiddle(rng = Math.random) {
  const value = Number(rng());
  const unit = Number.isFinite(value) ? Math.max(0, Math.min(0.999999, value)) : 0;
  return SWORDSMAN_RIDDLES[Math.floor(unit * SWORDSMAN_RIDDLES.length)];
}
