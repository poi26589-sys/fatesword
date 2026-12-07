# 重構路線圖：Home.tsx 狀態機抽離

> 建立於 2026-12-05。基準：`pnpm check` 通過、47/47 前端測試通過、`pnpm build` 通過。
> 目標：把 `client/src/pages/Home.tsx`（1593 行、31 個 `useState`）裡的遊戲狀態抽成純 reducer，
> 為「語音與打擊音效」、「大叔國王 × 魔王雙骰子多結局」、「更多技能與關卡」鋪路。

## 現況診斷

| 問題 | 位置 | 對後續功能的影響 |
| --- | --- | --- |
| 31 個 `useState` 平鋪，存檔欄位、UI 開關、動畫旗標混在一起 | `Home.tsx:190-223` | 加任何新系統都要再加 state 並手動同步存檔 |
| 玩家狀態有兩份：`player` 與 `combat.player`，靠每個 handler 手動同步 | `act`、`advance`、`forcePair` | 音效／結局要讀 HP 時不知道該信哪份；容易出現不同步 bug |
| 9 個布林控制浮層，`modalOpen` 是事後拼湊 | `Home.tsx:227-237` | 新增語音字幕、結局演出畫面時會互相疊加 |
| 隨機性（`rollDice`、`useSkill`、`Math.random`）散在 handler 與 `setTimeout` 裡 | `act`、`rollReward`、`advance` | 無法重播、無法寫流程測試，結局判定無法驗證 |
| 音效：每次 `sound()` 新開一個 `AudioContext`，只有 3 種合成音 | `Home.tsx:164-187` | 瀏覽器對 AudioContext 數量有上限；無法擴充成素材式音效／語音 |
| 地圖、敵人、事件、劇情寫死在 Home 或引擎裡，且以 index 對應 | `NODES`、`EVENTS`、`STORIES`、`combatEngine.js:14 ENEMY_NODES` | 加關卡要同時改三處 index；`node === 7`／`node === 8` 寫死在 JSX |
| `FUSION_PAIRS`／`FUSION_NAMES` 與 `data/skills.js` 的 `FUSIONS` 重複 | `Home.tsx:102-117` | 新增融合技會漏改 |
| `performAction` 約 420 行 if-chain | `combatEngine.js:456-877` | 每新增一招都要進引擎改分支 |

### ⚠️ 交接時發現的既有 bug（建議在 Phase 0 修）

`ENEMY_NODES` 有 10 組，但地圖只有 9 個節點，`createCombat(player, node)` 直接用節點 index 取敵人。
魔王節點（node 8）實際生成的是 `ENEMY_NODES[8]`「魔王城最後守衛」（86 HP），
`ENEMY_NODES[9]`「愛而不得的魔王」（180 HP）**從未登場**，但勝利畫面寫「魔王倒下了」。
雙骰子多結局依賴魔王戰，這個要先決定：魔王節點直接打魔王，或在節點 8 做兩階段戰鬥（守衛 → 魔王）。

## 目標架構

```
client/src/game/
  state.ts          GameState 型別、initialState
  actions.ts        Action 聯合型別
  reducer.ts        純函式 gameReducer(state, action) → state（不呼叫 Math.random）
  commands.ts       需要亂數的「指令」：先擲骰／跑 useSkill，再 dispatch 結果
  selectors.ts      selectPlayer、selectModalOpen、selectAvailableFusions…
  events.ts         GameEvent 型別（音效、漫畫字、toast、語音的共同輸入）
  persistence.ts    loadSave / saveRun / 版本遷移（v1 → v2）
  GameProvider.tsx  Context + useGame() + 副作用 hook（存檔、事件派送）
client/src/data/
  map.js  enemies.js  events.js  story.js  endings.js  sfx.js  voice.js
client/src/systems/
  endingEngine.js   audio/AudioManager.ts
client/src/screens/
  SelectionScreen  MapView  BattleArena  SkillDock  RewardPanel  EventPanel  DevDrawer  Hud
```

**為什麼選 `useReducer` + Context，而不是 Zustand／XState：** 不加依賴；reducer 是純函式，可直接用現有
vitest（node 環境、無 DOM）測完整流程，和 `engine.test.js` 的風格一致。流程本身是「模式 + 單一浮層」，
用判別聯合型別就夠表達，不需要完整的狀態圖工具。日後真的需要跨元件訂閱細粒度狀態時，reducer 可原封不動搬進 Zustand。

### GameState 草案

```ts
type GameState = {
  mode: "selection" | "adventure" | "ending";
  selectedClass: ClassId;
  storyIndex: number;
  run: {                        // ← 唯一會進存檔的部分
    player: Player;             // 唯一真實來源；戰鬥中由 combat 結算後回寫
    node: number;
    completed: boolean;
    combat: CombatState | null;
    gold: number;
    eventVariant: number;
    flags: RunFlags;            // 結局要用：黑化、八卦選擇、作弊次數、對子次數…
    endingRolls?: { king: DiceResult; demon: DiceResult };
  } | null;
  overlay:                      // 取代 9 個布林；同一時間只有一個
    | { kind: "none" }
    | { kind: "story" } | { kind: "rules" } | { kind: "fusionBook" } | { kind: "resetConfirm" }
    | { kind: "init"; step: 0 | 1; roll: DiceResult | null; skills: SkillEntry[] }
    | { kind: "shrine"; classId: ClassId }
    | { kind: "reward"; skillId: string | null; roll: DiceResult | null; pendingSkill: SkillEntry | null }
    | { kind: "event" }
    | { kind: "skillDetail"; skill: SkillView };
  target: string | null;
  dev: { open: boolean; forced: 0 | 6 | 12 | null };
  pendingEvents: GameEvent[];   // reducer 產生、副作用層消費後清空
};
```

`busy`、`impact`、`diceBusy`、`toast` 是純動畫／呈現狀態，留在元件或副作用層，不進 reducer。
戰鬥中的玩家：引擎合約不變（`useSkill` 回傳的 `combat.player`），reducer 在 `COMBAT_RESOLVED`
時同時回寫 `run.player`；`selectPlayer(s) = s.run.combat?.player ?? s.run.player`，UI 只用 selector。

### 亂數放在哪

reducer 必須純。所有亂數由 `commands.ts` 先算好再 dispatch：

```ts
export function castSkill(state, dispatch, skillId, rng = Math.random) {
  const next = useSkill(state.run.combat, skillId, target, state.dev.forced ?? undefined);
  dispatch({ type: "CAST_STARTED", skillId });          // UI 播動畫、鎖輸入
  return () => dispatch({ type: "COMBAT_RESOLVED", combat: next }); // 動畫結束後呼叫
}
```

引擎內部仍用 `Math.random`；Phase 0 先替 `useSkill`、`rollDice` 加可選的 `rng` 參數（預設 `Math.random`，
`shrineCheats.js` 已經是這個模式），流程測試即可用固定種子重現。

## 分階段計畫

每一階段都是可獨立合併的小步，結束條件一律包含：`pnpm check`、`pnpm test`、`pnpm build` 通過，
且 Preview 實機走過一次選職 → 戰鬥 → 祭壇 → 戰利品。

### Phase 0 — 安全網（0.5 天）
1. `git init` 並提交目前狀態（現在沒有版本控制，任何重構都無法回退）。
2. 修正魔王節點 bug（見上），補一個「node 8 生成 `kingnapper`」的回歸測試。
3. `rollDice(forced, rng?)`、`useSkill(..., rng?)` 加可選 rng；既有測試不變。
4. 將 `ENEMY_NODES` 改為以節點 id 對應（`data/enemies.js`），不再依賴 index。

### Phase 1 — 抽出 reducer，行為零變更（1–2 天）
1. 建 `game/state.ts`、`actions.ts`、`reducer.ts`、`selectors.ts`，把 Home 的 handler 一個個搬成 action：
   `START_STORY`、`NEXT_STORY`、`INIT_ROLLED`、`INIT_ACCEPTED`、`RESUME`、`NODE_ADVANCED`、
   `CAST_STARTED`、`COMBAT_RESOLVED`、`REWARD_OPENED`、`REWARD_ROLLED`、`SKILL_LEARNED`、`REWARD_FINISHED`、
   `SHRINE_DAMAGE`、`PRIEST_CORRUPTED`、`SHRINE_FINISHED`、`EVENT_CHOSEN`、`OVERLAY_OPENED/CLOSED`、
   `TARGET_SELECTED`、`RESET`，以及 `DEV_*`（切職、傳送、強制對子、載入融合場景）。
2. `persistence.ts` 搬入 `loadSave`，存檔仍為 `fatesword-save-v1` 格式；在 `GameProvider` 用一個 effect 存 `run`。
3. Home 改為 `const { state, dispatch } = useGame()`；JSX 暫不拆。
4. 新增 `game/reducer.test.ts`：完整跑一輪（固定 rng）選職 → 9 節點 → 勝利；黑化牧師祭壇；滿格替換；存讀檔往返。
5. `ShrineFlow` 的 `onDamage/onCorrupt/onLearn/onFinish` 介面不動，只改成 dispatch，祭壇內部 19 個 state 暫不碰。

### Phase 2 — 事件匯流排（0.5–1 天）· 音效系統前置
1. 定義 `GameEvent`：`diceRolled{total,anomaly}`、`skillCast{skillId,anomaly,classId}`、`hit{targetId,amount,crit}`、
   `playerHurt{amount}`、`statusApplied{kind}`、`enemyDefeated{enemyId}`、`comic{text}`、`victory`、`defeat`、
   `nodeEntered{type}`、`priestCorrupted`、`endingReached{id}`。
2. 引擎**加法式**擴充：`useSkill` 在既有 `log`、`comicEvents` 之外再產出 `events`（不改既有欄位，舊測試不受影響）。
3. reducer 把事件推進 `pendingEvents`；`useGameEffects` 統一消費 → 現有 `play()`、`emitComicImpact`、toast 改從這裡觸發。

### Phase 3 — 語音與打擊音效系統（2–3 天）
1. `systems/audio/AudioManager.ts`：單一 `AudioContext`、首次使用者互動時解鎖、主音量／音效／語音三軌、
   同類音效節流與最大同時數、語音佇列（新台詞可打斷或排隊）。修掉目前每次新建 AudioContext 的問題。
2. `data/sfx.js`：`GameEvent` → 音效 cue（檔案路徑、音量、隨機音高範圍；對子異常各有專屬音）。
3. `data/voice.js`：按職業（含邪惡牧師）、國王、魔王分組的台詞，觸發條件綁 `GameEvent`，附字幕文字。
4. 純函式 `cuesFor(event, state)` 可單元測試；音檔放 `client/public/audio/`，`ASSET_MANIFEST.md` 登記來源與授權。
5. 設定（靜音、音量）存獨立 key `fatesword-settings-v1`，不混入冒險存檔。

### Phase 4 — 大叔國王 × 魔王雙骰子多結局（2 天）
1. `mode` 新增 `"ending"`；魔王戰勝利後進入結局演出，而不是直接顯示「再冒險一次」。
2. 結局擲骰：國王、魔王各擲一次雙骰（沿用 `diceResult`，對子異常照樣適用，開發面板強制值也有效）。
3. `systems/endingEngine.js`：純函式 `resolveEnding({ king, demon, flags })` → 結局 id。
   判定表放 `data/endings.js`（例：比總和大小、雙方同點、任一方雙零／雙六、搭配 `flags.evil`、八卦選擇、金幣）。
4. 每個結局：標題、對白序列、立繪、語音 cue、圖鑑解鎖；已解鎖結局存 `fatesword-settings-v1` 或獨立 key。
5. 測試：窮舉 49×49 骰面組合，確認每組都有唯一結局、沒有落空分支。

### Phase 5 — 內容擴充基礎（2–3 天）
1. 地圖資料化：`data/map.js` 節點帶 `type`、`enemyGroupId`、`shrine`、`event` 欄位；JSX 中的 `node === 7/8`、`node >= 8`
   改為讀節點型別／`isFinalNode`。之後可做多章節或分支路線。
2. 事件、劇情搬到 `data/events.js`、`data/story.js`；事件效果改成資料描述（`{hp:-10, gold:+70}`）。
3. 刪除 Home 內重複的 `FUSION_PAIRS`／`FUSION_NAMES`，一律讀 `FUSIONS`。
4. 技能效果註冊表：把 `performAction` 的 if-chain 拆成 `effectHandlers[kind]`，技能資料宣告效果清單
   （`damage`、`burn`、`shield`、`lifesteal`、`charge`…）。新增技能 = 加資料 + 必要時加一個 handler。
   以現有 26 個引擎測試作為等價性保護，搬一類效果跑一次測試。
5. 存檔升到 `fatesword-save-v2`，`persistence.ts` 提供 v1 → v2 遷移與測試。

### Phase 6 — 拆元件（1–2 天，可與 Phase 3–5 穿插）
把 Home 的 JSX 依區域拆到 `screens/`：`Hud`、`MapView`、`BattleArena`、`SkillDock`、`RewardPanel`、`EventPanel`、
`DevDrawer`、`SelectionScreen`、`EndingScreen`。每個元件只透過 `useGame()` 與 selector 取資料。
`singleScreen.test.ts` 的版面契約（`data-layout-region` 等）要保留。

## 建議順序

Phase 0 → 1 → 2 是必經路徑。之後三條功能線可依優先度排：
音效（3）只依賴 2；多結局（4）依賴 0 的魔王修正與 1；技能／關卡（5）依賴 1。
Phase 6 隨做隨拆，避免一次性大搬家。
