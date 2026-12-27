import { monsterMood } from "../systems/affinity.js";
/**
 * Enemy trash talk for the taunt bubble on each enemy card, by HP:
 * `open` above 60%, `hurt` down to 30%, `low` below that.
 */
export const ENEMY_TAUNTS = Object.freeze({
  strayslime: {
    open: "噗嚕？你也是新來的嗎？",
    hurt: "等等，我只是教學用的啦！",
    low: "教學結束…你可以出發了噗嚕…",
  },
  goblin: {
    open: "地圖拿反了…這裡是哪？反正先搶你再說！",
    hurt: "等等！我只是路過問路的啦！",
    low: "我、我要回家找媽媽了啦！",
  },
  slime: {
    open: "噗嚕噗嚕～被打到也只會變扁而已喔！",
    hurt: "黏液…黏液流太多了…",
    low: "我要融化成一灘水了啦～",
  },
  bat: {
    open: "嗷嗚！這片森林是本大爺的地盤！",
    hurt: "毛…我的毛被燒焦了！",
    low: "嗚汪…能不能先摸摸頭再打…",
  },
  skeleton: {
    open: "社恐骷髏兵加班中…別、別一直看我，會緊張到散架。",
    hurt: "骨頭…掉了一根骨頭！",
    low: "下班了下班了，這份工作不值得！",
  },
  wraith: {
    open: "嘿嘿嘿～你背後有東西喔～",
    hurt: "你怎麼打得到幽靈啦！犯規！",
    low: "我要去纏別人了，掰～",
  },
  cultist: {
    open: "機率女神在上，今天的我必出 6+6！",
    hurt: "骰子…骰子背叛了我！",
    low: "女神…您是不是又睡著了…",
  },
  "imp-a": {
    open: "被撒旦甩了已經夠難過了，你還來打我？！",
    hurt: "嗚嗚，連你也要傷害我…",
    low: "愛情跟戰鬥都輸了…",
  },
  "imp-b": {
    open: "甲你別哭！我們用失戀的力量揍扁他！",
    hurt: "好痛！比已讀不回還痛！",
    low: "算了…我要去寫分手日記…",
  },
  elite: {
    open: "這裡是城門！撒旦大人蜜月中，不准打擾！",
    hurt: "這套盔甲是分期付款買的，不准刮花！",
    low: "我…我只是個領死薪水的守門員…",
  },
  kingguard: {
    open: "裡面的撒旦跟別西卜正在簽重要文件，閒雜人等禁止打擾！",
    hurt: "護主狂魔是不會倒下的！…大概！",
    low: "可惡，加班費根本沒給這麼多啊！",
  },
  wolf: {
    open: "嗷嗚～單身狼的怨念你承受得起嗎？",
    hurt: "連你也要欺負單身狼嗎？！",
    low: "嗚…我只是想找個伴而已…",
  },
  gargoyle: {
    open: "別動！這張蜜月獨家照能賣三百金幣！",
    hurt: "我的鏡頭！這可是分期付款的！",
    low: "好啦好啦，底片全送你，饒了我…",
  },
  wraithlord: {
    open: "反蜜月！反放閃！全體怨靈，舉牌抗議！",
    hurt: "你、你打抗議群眾？！我要投訴！",
    low: "抗議…暫停…先讓我回去補個妝…",
  },
  chickenboss: {
    open: "咕咕咕！蜜月路線由本宗師清場，閒人退散！",
    hurt: "這招是…你也練過空手道？！",
    low: "咕咕噠！熱身結束——燃燒吧，必勝雞冠鬥氣！",
  },
  wolfking: {
    open: "別西卜正在泡湯，偷看者一律咬！",
    hurt: "可惡，泡太久頭好暈…",
    low: "我…我只是想一起泡湯嘛…",
  },
  onsenboss: {
    open: "歡迎光臨～本館今日被撒旦包場了喔，呵呵呵～",
    hurt: "竟敢在本館的溫泉裡撒野？！",
    low: "退…退房時間到了嗎…",
  },
  kingnapper: {
    open: "誰敢打擾本王和別西卜的蜜月？！",
    hurt: "等等，別西卜在看，讓我帥一點地輸！",
    low: "親愛的…救我…",
  },
  // ---- v1.0 第二章：溫泉鄉 ----
  duckslime: { open: "呱嚕～泡湯前要先沖澡喔！", hurt: "我的小鴨泳圈漏氣了！", low: "呱…我要漂回浴池了…" },
  monkey: { open: "吱吱！你的溫泉蛋歸我了！", hurt: "毛都濕了打不贏啦！", low: "吱…蛋還你…" },
  toad: { open: "呱。本石蛙鎮守露天風呂三百年。", hurt: "呱？你這是把我當踏腳石？", low: "呱…讓我再泡一下…" },
  eggslime: { open: "溫度剛好 68 度！小心燙口！", hurt: "蛋黃要流出來了！", low: "變成全熟蛋了…" },
  oni: { open: "赤鬼搓背服務，一次一百金幣！", hurt: "你不給小費還打人？！", low: "我…我只是想賺點零用錢…" },
  deer: { open: "嗚呦～這池是撒旦大人包場的喔！", hurt: "角…角卡在竹籬笆上了！", low: "鹿鹿不想上班了…" },
  tanuki: { open: "獨家！撒旦與別西卜泡湯照，一張五百！", hurt: "我的相機！底片還沒洗！", low: "好啦…這張送你…" },
  duckking: { open: "嘎！鴨鴨王的巡湯戰車要通過了！", hurt: "輪子卡在石縫裡了嘎！", low: "嘎…今天提早下班…" },
  foxboss: { open: "歡迎光臨～本館今晚被撒旦大人包場了喔，呵呵～", hurt: "九條尾巴都被你弄亂了！", low: "退…退房時間到了嗎…" },
  // ---- v1.0 第三章：魔王城甜蜜寢宮 ----
  maid: { open: "寢宮打掃中，請勿踩髒地毯！", hurt: "我的骨頭散了一根！", low: "請…請幫我撿一下肋骨…" },
  letterbat: { open: "啾啾！撒旦大人的第 108 封情書請簽收！", hurt: "信封被你打皺了啦！", low: "情書…還沒送到…" },
  cakemimic: { open: "我是蛋糕！不是寶箱！快來吃我！", hurt: "奶油…奶油掉了！", low: "記得…冷藏保存…" },
  pillowghost: { open: "噓～別西卜大人在午睡！", hurt: "我的棉花被打出來了！", low: "好想…被抱著睡…" },
  secretary: { open: "預約了嗎？撒旦大人今天的行程只有『陪別西卜』。", hurt: "行程表被你撕破了！", low: "我要申請…職災補償…" },
  planner: { open: "流程表精準到秒！你這個插隊的給我出去！", hurt: "進場音樂還沒下，不准打我！", low: "預…預算又要追加了…" },
  cerberus: { open: "汪汪汪！三顆頭都在吃醋！", hurt: "左邊那顆先投降了！", low: "嗚汪…想要摸摸頭…" },
  heartknight: { open: "以愛之名，此路不通！", hurt: "我的愛心盾牌裂開了！", low: "愛…是會受傷的…" },
  general: { open: "才、才不是特地來保護蜜月的！只是剛好在這裡站崗！", hurt: "哼！剛剛是我讓你的！", low: "才沒有輸…只是尾巴抽筋…" },
  satanboss: { open: "誰敢打擾本王和別西卜的蜜月？！", hurt: "等等，別西卜在看，讓我帥一點地輸！", low: "親愛的…救我…" },
  debtcollector: { open: "莉莉絲殿下的帳單，連本帶利請簽收！", hurt: "打人不能抵債的喔！", low: "利…利息先欠著…" },
});

const FALLBACK = {
  open: "哼，又來一個不怕死的冒險者！",
  hurt: "痛痛痛…你來真的？！",
  low: "我、我只是個雜魚啦！",
};

/** 撒旦 talks to you by his affinity (first match wins). */
const SATAN_MOODS = Object.freeze([
  { min: 12, open: "軍師！你來啦！……咳，面子問題，還是得打一場。", hurt: "輕一點！主桌的位子還留給你呢！", low: "好啦好啦…喜帖第一張就給你…" },
  { min: 5, open: "是你啊！喜帖收到了嗎？……先過本王這關再說！", hurt: "自己人還下手這麼重？！", low: "行了行了…婚禮記得早點到…" },
  { max: -3, open: "就是你！整天在別西卜旁邊轉來轉去，今天算總帳！", hurt: "情敵就只有這點本事？！", low: "可惡…別西卜只能看本王…" },
]);

/**
 * 魔物好感度 ≥ 3 (friendly) / ≤ -1 (angry) replaces the ordinary monsters' lines.
 * Bosses, debt collectors and the foes an event sent after you keep their own.
 */
export const MONSTER_MOODS = Object.freeze({
  friendly: [
    { open: "啊，是你！上次多謝啦～不過打卡還是要打一下喔！", hurt: "欸欸，自己人輕一點啦！", low: "好啦算你贏，下次來玩記得帶點心！" },
    { open: "大家都說你人很好耶！…那我可以放水一點點嗎？", hurt: "好痛！但是看在交情上，我忍！", low: "我先躺下囉，你快過去，別讓主管看到！" },
    { open: "噓，假裝很認真地打，城堡裡有監視器。", hurt: "演技不錯喔！這下有點真了啦！", low: "這場算你的業績，祝你旅途平安～" },
  ],
  angry: [
    { open: "就是你！欺負我們同事的那個人類！", hurt: "可惡，這筆帳我要記在牆上！", low: "你給我等著…全魔界都會知道你的名字！" },
    { open: "公告欄上貼著你的照片，寫著『見到就咬』！", hurt: "嘎啊！我要替大家討回公道！", low: "我們工會…不會放過你的…" },
    { open: "聽說你專挑老實魔物欺負？今天換你倒楣！", hurt: "敢還手？！罪加一等！", low: "哼…你的風評已經沒救了…" },
  ],
});
/** 猴妖復仇隊, 被看光光的憤怒史萊姆, 怒火溫泉衛兵, 皇家討債刺客: they came for you personally. */
const GRUDGE = /復仇|憤怒|怒火|討債/;

function moodLines(enemy, id, romance, chapter) {
  if (enemy?.rank === "boss" || GRUDGE.test(enemy?.name ?? "")) return null;
  const set = MONSTER_MOODS[monsterMood(romance, chapter)];
  // The same monster always picks the same set, so the bubble does not flicker.
  return set && set[[...id].reduce((n, c) => n + c.charCodeAt(0), 0) % set.length];
}

function linesFor(enemy, romance, chapter) {
  const id = String(enemy?.id ?? "");
  const liking = Number(romance?.affinity?.satan) || 0;
  const mood =
    id === "satanboss" &&
    (romance?.jealous && !romance?.heartMode
      ? SATAN_MOODS[2]
      : SATAN_MOODS.find(m => (m.min != null ? liking >= m.min : liking <= m.max)));
  return mood || moodLines(enemy, id, romance, chapter) || ENEMY_TAUNTS[id] || ENEMY_TAUNTS[id.replace(/-[ab]$/, "")] || FALLBACK;
}

/**
 * Pick the taunt for an enemy at its current HP. A boss that already entered
 * its second phase uses the last line, whatever the exact percentage.
 */
export function enemyTaunt(enemy, romance = null, chapter = 1) {
  const lines = linesFor(enemy, romance, chapter);
  const max = Number(enemy?.maxHp) || 1;
  const ratio = Math.max(0, Number(enemy?.hp) || 0) / max;
  if (enemy?.phase2Done || ratio <= 0.3) return lines.low;
  if (ratio <= 0.6) return lines.hurt;
  return lines.open;
}
