/**
 * Opening comic prologue (three acts) and the class-select quips.
 * Each panel is one comic frame: a narration box and/or speech bubbles, plus
 * an optional sound-effect word and Japanese-style emotion mark.
 */
import { withHero } from "./cast.js";
import { ENDINGS, endingLines } from "../systems/endings.js";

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
 * 魔王城 true ending: five full pictures, each with its lines underneath
 * (EndingComic). `art` is a STORY_ART id; the last one is the group photo.
 */
export const ENDING_TITLE = "真結局：女王登基，全員公費出遊 🛳️";
export const ENDING_ACTS = Object.freeze([
  {
    id: "human",
    act: "第一幕",
    title: "魔力打散・變回普通人！",
    scene: "fate",
    art: "ending-human",
    panels: [
      {
        narration: "最後一擊落下，撒旦體內暴走百年的魔力被打得四散——",
        sfx: "嘭!!\n（魔力解除!!）",
        voice: "narrator",
      },
      {
        narration: "白光散去，惡魔角與黑氣一起消失。站在那裡的，是一個襯衫微敞、腹肌依舊結實、卻有點害羞的普通人類猛男。",
        voice: "demon",
        speaker: "撒旦",
        emote: "///",
        line: "太好了……困擾我百年的魔王詛咒終於被你們打散了！現在我只是個普通人，再也沒有種族隔閡能阻止我了！",
      },
      {
        voice: "king",
        speaker: "別西卜",
        emote: "😢",
        line: "親愛的，就算你沒有魔界城堡了也沒關係！反正我本來就不想當國王，每天批公文腰好酸啊～",
      },
    ],
  },
  {
    id: "coronation",
    act: "第二幕",
    title: "莉莉絲登上王位",
    scene: "throne",
    art: "ending-coronation",
    panels: [
      {
        narration: "別西卜在《王位自願放棄暨繼承權移交切結書》刷刷簽下大名——",
        sfx: "刷刷!!",
        voice: "king",
        speaker: "別西卜",
        emote: "✨",
        line: "這張拿去吧，這輩子別再來打擾我們度蜜月了！",
      },
      {
        narration: "三天後，莉莉絲加冕登基。第一道女王勅令：「大赦天下，全王國＋全魔界一起公費員工旅遊！」",
        voice: "princess",
        speaker: "女王陛下",
        emote: "👑",
        line: "哎呀～哥哥既然『自願』簽了字，本宮只好忍痛登基了呢。",
      },
    ],
  },
  {
    id: "packing",
    act: "第三幕",
    title: "全員打包，準備公費出遊",
    scene: "ending",
    art: "ending-packing",
    panels: [
      {
        narration: "聖旨一下，王宮門口立刻堆滿行李，豪華郵輪已經停在港邊。",
        voice: "demon",
        speaker: "撒旦",
        emote: "✨",
        line: "行李全部交給我！變回普通人，力氣可沒變小。",
      },
      {
        voice: "princess",
        speaker: "女王陛下",
        emote: "✨",
        line: "對了，你的時薪調漲 10 個銅板，頭等艙船票拿去～",
      },
    ],
  },
  {
    id: "boarding",
    act: "第四幕",
    title: "抵達豪華郵輪，派對開始！",
    scene: "ending",
    art: "ending-boarding",
    panels: [
      {
        narration: "汽笛一響，紅毯鋪上甲板，史萊姆吹起派對捲笛，飲料一杯接一杯端上來。",
        voice: "princess",
        speaker: "女王陛下",
        emote: "✨",
        line: "歡迎登船！從現在起，誰都不准提「公文」兩個字～",
      },
      {
        voice: "king",
        speaker: "別西卜",
        emote: "///",
        line: "頸枕、珍奶、親愛的，全都到齊了♡",
      },
    ],
  },
  {
    id: "photo",
    act: "第五幕",
    title: "皆大歡喜・女王登基與全員公費出遊",
    scene: "ending",
    art: "ending-photo",
    panels: [
      {
        narration: "豪華郵輪上，機率女神抱著珍奶，黑市商人還在兜售白瓷盤。全員到齊——",
        sfx: "喀嚓!!",
        voice: "princess",
        speaker: "女王陛下",
        emote: "👑",
        line: "看鏡頭！這張要掛在王座廳。笑不出來的，薪水扣一半喔～",
      },
    ],
  },
]);

/** 莉莉絲 ≤ -3 crowns herself all the same, but nobody gets a raise. */
const NO_RAISE = "至於你……加薪免談，郵輪站票一張，不要拉倒～";

/** The acts for this run: 嘴遁 wins have no 「最後一擊」, a cross 莉莉絲 gives no raise. */
export function endingActsFor(player) {
  const cross = (Number(player?.romance?.affinity?.lilith) || 0) <= -3;
  if (!player?.wonByTalk && !cross) return ENDING_ACTS;
  return ENDING_ACTS.map(act => {
    if (act.id === "human" && player.wonByTalk) {
      const [blast, human, ...rest] = act.panels;
      return {
        ...act,
        panels: [
          { ...blast, narration: "你的一番話正中紅心。撒旦放下拳頭，體內暴走百年的魔力自己散了開來——" },
          { ...human, line: "太好了……困擾我百年的魔王詛咒，居然被你用嘴巴說散了！現在我只是個普通人，再也沒有種族隔閡能阻止我了！" },
          ...rest,
        ],
      };
    }
    if (act.id === "packing" && cross) return { ...act, panels: [act.panels[0], { ...act.panels[1], line: NO_RAISE }] };
    return act;
  });
}

/**
 * The other endings' lead-in acts, played before the ending's own CG. An ending
 * without an entry (D) is just its CG. Sunglasses and similar run details are
 * left to the CG lines (endings.js LINE_VARIANTS).
 */
export const BRANCH_ACTS = Object.freeze({
  B1: [
    {
      id: "end-b1-01",
      title: "花轎迎親・紅包滿天飛",
      scene: "throne",
      art: "end-b1-01",
      panels: [
        {
          narration: "鞭炮一路響到城門口。史萊姆和小羊抬著大花轎，撒旦與別西卜沿街狂撒紅包。",
          sfx: "劈哩啪啦!!",
          voice: "princess",
          speaker: "莉莉絲",
          emote: "✨",
          line: "盡量撒！撒出去的每一包，本宮都記在帳上了喔～",
        },
      ],
    },
    {
      id: "end-b1-02",
      title: "一拜天地・紅綵球",
      scene: "throne",
      art: "end-b1-02",
      panels: [
        {
          narration: "兩人牽著紅綵球，深深一鞠躬。敲鑼的敲鑼，打鼓的打鼓，抱紅包的小羊激動得跌坐在地。",
          sfx: "鏘!!",
          voice: "demon",
          speaker: "撒旦",
          emote: "///",
          line: "這一拜，本王等了好久……別西卜？你怎麼拜著拜著睡著了？",
        },
      ],
    },
  ],
  B2: [
    {
      id: "end-b2-01",
      title: "哥德教堂・十指緊扣",
      scene: "fate",
      art: "end-b2-01",
      panels: [
        {
          narration: "管風琴響起，長翅膀的史萊姆沿路撒下花瓣。兩人十指緊扣，走過長長的紅毯。",
          voice: "princess",
          speaker: "莉莉絲",
          emote: "😢",
          line: "本宮才沒有哭……是花粉。對，花粉！",
        },
      ],
    },
    {
      id: "end-b2-02",
      title: "全員起跑・捧花爭奪戰",
      scene: "fate",
      art: "end-b2-02",
      panels: [
        {
          narration: "宣誓之前，別西卜先拋出一束「暖場捧花」。四大職業和公主同時起跑，誰也不讓誰。",
          sfx: "咻!!",
          voice: "princess",
          speaker: "莉莉絲",
          emote: "💢",
          line: "通通讓開！這束是本宮的，等一下壓軸那束也是本宮的！",
        },
      ],
    },
  ],
  B3: [
    {
      id: "end-b3-01",
      title: "神社抽籤・大吉大凶",
      scene: "ending",
      art: "end-b3-01",
      panels: [
        {
          narration: "籤筒搖一搖。別西卜的籤閃著彩虹光，撒旦的頭頂卻飄來一朵烏雲。",
          sfx: "轟隆!!",
          voice: "demon",
          speaker: "撒旦",
          emote: "💦",
          line: "大、大凶？！這次不算！等一下泡湯的時候，本王要再抽一次！",
        },
      ],
    },
    {
      id: "end-b3-02",
      title: "櫻花樹下・三三九度",
      scene: "ending",
      art: "end-b3-02",
      panels: [
        {
          narration: "櫻花瓣落進朱紅酒杯，兩人對飲立誓。史萊姆和九尾小狐狸咚咚咚地敲起太鼓。",
          voice: "king",
          speaker: "別西卜",
          emote: "///",
          line: "喝完這杯，你的大凶就分我一半。",
        },
      ],
    },
  ],
  C: [
    {
      id: "end-c-01",
      title: "鐵血查帳・蜜月喊停",
      scene: "throne",
      art: "end-c-01",
      panels: [
        {
          narration: "蜜月帳單堆得比人還高。莉莉絲推了推眼鏡，紅筆一勾，撒旦與別西卜已經被紅緞帶綁好等候發落。",
          sfx: "啪!!",
          voice: "princess",
          speaker: "莉莉絲",
          emote: "✨",
          line: "頸枕三十個、玫瑰花瓣兩噸……哥哥，這筆帳你要怎麼解釋？",
        },
      ],
    },
    {
      id: "end-c-02",
      title: "魔王城，改制上班",
      scene: "fate",
      art: "end-c-02",
      panels: [
        {
          narration: "魔王城連夜改裝成辦公室。撒旦掛上識別證，上班第一天的任務是——泡咖啡。",
          voice: "princess",
          speaker: "莉莉絲",
          emote: "✨",
          line: "表現不錯，這兩張獎金券賞你們。使用期限：週末加班時。",
        },
      ],
    },
  ],
  E: [
    {
      id: "end-e-01",
      title: "機率大暴走",
      scene: "fate",
      art: "end-e-01",
      panels: [
        {
          narration: "三場婚禮撞在一起，連機率都當機了。巨大的彩虹骰子從天而降，把大廳地板砸出一個洞。",
          sfx: "轟!!",
          voice: "goddess",
          speaker: "機率女神",
          emote: "✨",
          line: "哎呀，手滑～既然三種都有人想辦，那就全部一起辦吧？",
        },
      ],
    },
    {
      id: "end-e-02",
      title: "先開飯再說",
      scene: "ending",
      art: "end-e-02",
      panels: [
        {
          narration: "反正誰也算不出下一秒會發生什麼。公主敷著面膜，史萊姆戴著墨鏡，連空手道雞都入席了。",
          sfx: "乾杯!!",
          voice: "king",
          speaker: "別西卜",
          emote: "✨",
          line: "珍奶續杯！婚禮的事，吃飽再說～",
        },
      ],
    },
  ],
});
/** Backdrop behind each ending's own CG. */
const FINAL_SCENE = { B1: "throne", B2: "fate", B3: "ending", C: "night", D: "fate", E: "throne" };
const ACT_NAMES = ["第一幕", "第二幕", "第三幕"];

/**
 * Everything the ending player shows, for any ending: lead-in acts, then the
 * ending's CG with its story lines. `player` null (重溫結局) gives the standard lines.
 */
export function endingShow(ending, player = null, heroName = "") {
  if (ending === "A") return endingActsFor(player);
  const final = {
    id: `cg-${ending}`,
    title: ENDINGS[ending].title,
    scene: FINAL_SCENE[ending],
    art: `cg-${ending}`,
    panels: endingLines(ending, player).map(line => ({ narration: withHero(line, heroName), voice: "narrator" })),
  };
  return [...(BRANCH_ACTS[ending] ?? []), final].map((act, i) => ({ ...act, act: ACT_NAMES[i] }));
}
