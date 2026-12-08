/**
 * Enemy trash talk for the taunt bubble on each enemy card, by HP:
 * `open` above 60%, `hurt` down to 30%, `low` below that.
 */
export const ENEMY_TAUNTS = Object.freeze({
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
    open: "被魔王甩了已經夠難過了，你還來打我？！",
    hurt: "嗚嗚，連你也要傷害我…",
    low: "愛情跟戰鬥都輸了…",
  },
  "imp-b": {
    open: "甲你別哭！我們用失戀的力量揍扁他！",
    hurt: "好痛！比已讀不回還痛！",
    low: "算了…我要去寫分手日記…",
  },
  elite: {
    open: "這裡是城門！魔王大人蜜月中，不准打擾！",
    hurt: "這套盔甲是分期付款買的，不准刮花！",
    low: "我…我只是個領死薪水的守門員…",
  },
  kingguard: {
    open: "裡面的魔王跟國王正在簽重要文件，閒雜人等禁止打擾！",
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
    open: "國王正在泡湯，偷看者一律咬！",
    hurt: "可惡，泡太久頭好暈…",
    low: "我…我只是想一起泡湯嘛…",
  },
  onsenboss: {
    open: "歡迎光臨～本館今日被魔王包場了喔，呵呵呵～",
    hurt: "竟敢在本館的溫泉裡撒野？！",
    low: "退…退房時間到了嗎…",
  },
  kingnapper: {
    open: "誰敢打擾本王和國王的蜜月？！",
    hurt: "等等，國王在看，讓我帥一點地輸！",
    low: "親愛的…救我…",
  },
});

const FALLBACK = {
  open: "哼，又來一個不怕死的冒險者！",
  hurt: "痛痛痛…你來真的？！",
  low: "我、我只是個雜魚啦！",
};

/** Pick the taunt for an enemy at its current HP. */
export function enemyTaunt(enemy) {
  const id = String(enemy?.id ?? "");
  const lines = ENEMY_TAUNTS[id] ?? ENEMY_TAUNTS[id.replace(/-[ab]$/, "")] ?? FALLBACK;
  const max = Number(enemy?.maxHp) || 1;
  const ratio = Math.max(0, Number(enemy?.hp) || 0) / max;
  if (ratio <= 0.3) return lines.low;
  if (ratio <= 0.6) return lines.hurt;
  return lines.open;
}
