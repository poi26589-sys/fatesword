/**
 * Opening comic prologue (three acts) and the class-select quips.
 * Each panel is one comic frame: a narration box and/or speech bubbles, plus
 * an optional sound-effect word and Japanese-style emotion mark.
 */
export const PROLOGUE_ACTS = Object.freeze([
  {
    id: "bedroom",
    act: "第一幕",
    title: "月黑風高的王宮寢室",
    scene: "night",
    panels: [
      {
        narration: "某個月黑風高的夜晚，王宮寢室的窗戶被一位粗獷猛男連框帶玻璃撞碎——",
        sfx: "嘩啦!!",
        cast: "demon",
        textAt: "bottom",
        voice: "demon",
        focus: "left",
        speaker: "撒旦",
        line: "別西卜，本王來接你了。（披風一甩，六塊腹肌閃閃發亮）",
      },
      {
        narration: "鄰國魔王撒旦單手一撈，用教科書等級的「公主抱」抱起眼角掛著小淚滴的美男子國王別西卜。",
        cast: "carry",
        textAt: "bottom",
        voice: "king",
        focus: "right",
        speaker: "別西卜",
        emote: "///",
        line: "嗚嗚…人家好害怕喔…（眼角含淚）",
        aside: "（小聲：腹肌好硬…撒旦大人，我的枕頭跟換洗衣物記得一起帶上♡）",
      },
    ],
  },
  {
    id: "throne",
    act: "第二幕",
    title: "王座廳的『兄妹情深』御姐公主莉莉絲",
    scene: "throne",
    panels: [
      {
        narration: "翌日清晨，高挑冷艷的公主莉莉絲用蕾絲手帕優雅地按住眼角，擠出一滴演技派眼淚——另一隻手已經把文件拍在桌上。",
        cast: "princess",
        textAt: "bottom",
        voice: "princess",
        focus: "left",
        speaker: "莉莉絲",
        emote: "😢",
        line: "哥哥被可怕的撒旦抓走了……身為乖巧的妹妹，我好傷心呢。（嘴角冷笑）",
      },
      {
        sfx: "拍!!",
        cast: "scroll",
        voice: "princess",
        focus: "right",
        speaker: "莉莉絲",
        emote: "✨",
        line: "我懸賞一萬金幣！請快救哥哥……至少把這張《王位自願放棄暨繼承權移交切結書》帶回來，上面一定要有他的親筆簽名！",
      },
    ],
  },
  {
    id: "fate",
    act: "第三幕",
    title: "世界機率的惡意與冒險者集結",
    scene: "fate",
    panels: [
      {
        narration:
          "然而，這個世界受一位很愛看戲的『機率女神』支配，連揮劍與施法都要看兩顆 0~6 骰子的臉色……",
        cast: "goddess",
        textAt: "bottom",
        voice: "goddess",
        focus: "left",
        speaker: "機率女神",
        emote: "✨",
        line: "凡人啊～從今天起，你們的命運一律擲骰決定喔。售後服務？嘻嘻，不存在的～（托腮看戲）",
      },
      {
        narration:
          "【命運雙骰】兩顆 0～6 骰子共 7×7＝49 種樣本空間；天然擲出 11～12 點神技只有 3/49 ≈ 6.12%。",
        cast: "dicerules",
        voice: "goddess",
        focus: "right",
        speaker: "機率女神",
        emote: "🎲",
        line: "不過嘛～到祭壇闖『職業專屬試煉』，或向黑市買『灌鉛魔骰』改寫樣本空間，P(神技｜作弊) 就是 100%！不同職業的招式還能合成【跨職融合終極技】喔～",
      },
      {
        narration: "於是，四位（不太情願的）冒險者，看到了莉莉絲的懸賞單。",
        cast: "party",
        voice: "narrator",
        focus: "center",
        sfx: "咚!",
      },
    ],
  },
]);

/** Why each class took the job; shown in a bubble on hover / select. */
export const CLASS_QUIPS = Object.freeze({
  swordsman: {
    mood: "💢",
    tone: "熱血笨蛋",
    line: "繼承權是什麼？能吃嗎？我只想知道賞金夠買幾隻會空手道的雞！",
  },
  mage: {
    mood: "💧",
    tone: "厭世黑眼圈",
    line: "本來不想出門的，但公會說不去就要沒收我的手電筒……真麻煩。",
  },
  priest: {
    mood: "✨",
    tone: "表面聖潔",
    line: "願聖光保佑別西卜平安……（小聲：要是能順便在魔王城撿到什麼禁忌力量就更好了呢呵呵）",
  },
  assassin: {
    mood: "💦",
    tone: "極度社恐",
    line: "我、我只是走錯房間不小心聽到懸賞的，現在轉身回家還來得及嗎……嗚嗚……",
  },
});

/**
 * 魔王城 true ending (test build): the demon king is beaten back into an
 * ordinary man and finally gets together with the uncle king. Two comic acts,
 * then a result card (EndingComic renders act 3 itself).
 */
/** True ending 3/3, left of the result card: the princess crowns herself (sort of). */
export const ENDING_CORONATION = Object.freeze({
  narration: "三天後，莉莉絲手握簽好名的《王位放棄契約書》加冕登基。第一道女王勅令：「大赦天下，全王國＋全魔界一起公費員工旅遊！」",
  cast: "cruise",
  voice: "princess",
  focus: "right",
  speaker: "女王陛下",
  emote: "👑",
  line: "哎呀～哥哥既然『自願』簽了字，本宮只好忍痛登基了呢。（敷著面膜、戴上墨鏡）對了，你的時薪調漲 10 個銅板，頭等艙船票在桌上～",
});

export const ENDING_TITLE = "真結局：女王登基，全員公費出遊 🛳️";
export const ENDING_ACTS = Object.freeze([
  {
    id: "dispel",
    act: "第一幕",
    title: "魔力打散・變回普通人！",
    scene: "fate",
    panels: [
      {
        narration: "最後一擊落下，撒旦體內暴走百年的魔力被打得四散——",
        sfx: "嘭!!\n（魔力解除!!）",
        cast: "purify",
        voice: "narrator",
        focus: "right",
      },
      {
        narration: "白光散去，惡魔角與黑氣一起消失。站在那裡的，是一個襯衫微敞、六塊腹肌依舊結實、長相粗獷卻有點害羞的普通人類猛男。",
        cast: "human",
        voice: "demon",
        focus: "right",
        speaker: "撒旦",
        emote: "///",
        line: "太好了……困擾我百年的魔王詛咒終於被你們打散了！現在我只是個普通人，再也沒有種族隔閡能阻止我了！",
      },
    ],
  },
  {
    id: "vow",
    act: "第二幕",
    title: "美男子國王別西卜的深情告白與『順便』簽名",
    scene: "throne",
    panels: [
      {
        narration: "眼角帶淚的別西卜從王座（其實是彈簧床）上彈起來，撲進撒旦結實的懷裡，兩人深情對視。💕",
        sfx: "抱緊!!",
        cast: "hug",
        voice: "king",
        focus: "right",
        speaker: "別西卜",
        emote: "///",
        line: "親愛的，就算你沒有魔界城堡了也沒關係！反正我本來就不想當國王，每天批公文腰好酸啊～",
      },
      {
        narration: "別西卜隨手抓起桌上的《王位自願放棄暨繼承權移交切結書》，刷刷簽下大名——",
        sfx: "刷刷!!",
        cast: "toss",
        voice: "king",
        focus: "right",
        speaker: "別西卜",
        emote: "✨",
        line: "這張拿回去交差吧，這輩子別再來打擾我們度蜜月了！",
      },
    ],
  },
]);

/** The comic's acts for this run: a fight won by 嘴遁 has no 「最後一擊」. */
export function endingActsFor(player) {
  if (!player?.wonByTalk) return ENDING_ACTS;
  const [first, ...rest] = ENDING_ACTS;
  const [blast, human] = first.panels;
  return [
    {
      ...first,
      panels: [
        { ...blast, narration: "你的一番話正中紅心。撒旦放下拳頭，體內暴走百年的魔力自己散了開來——" },
        { ...human, line: "太好了……困擾我百年的魔王詛咒，居然被你用嘴巴說散了！現在我只是個普通人，再也沒有種族隔閡能阻止我了！" },
      ],
    },
    ...rest,
  ];
}

/** 莉莉絲 ≤ -3 crowns herself all the same, but nobody gets a raise. */
export function coronationFor(player) {
  if ((Number(player?.romance?.affinity?.lilith) || 0) > -3) return ENDING_CORONATION;
  return {
    ...ENDING_CORONATION,
    line: "哎呀～哥哥既然『自願』簽了字，本宮只好忍痛登基了呢。（敷著面膜、戴上墨鏡）至於你……加薪免談，郵輪站票一張，不要拉倒～",
  };
}
