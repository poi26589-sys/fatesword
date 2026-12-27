import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  Dice5,
  DoorOpen,
  Flame,
  Heart,
  Sparkles,
} from "lucide-react";
import SwordShrine from "../shrines/SwordShrine";
import MageShrine from "../shrines/MageShrine";
import PriestShrine from "../shrines/PriestShrine";
import AssassinShrine from "../shrines/AssassinShrine";
import { SKILLS } from "../../data/skills.js";
import {
  LIFT_LABEL,
  drawSettlementCandidates,
  liftWeakCandidates,
  rollDice,
} from "../../systems/diceEngine.js";
import {
  BLOOD_CHEAT,
  applyShrineCheat,
  assassinSwapSource,
  bloodCheatAvailability,
  rollLoadedDice,
} from "../../systems/shrineCheats.js";
import { makeSkill } from "../../systems/combatEngine.js";
import {
  shrineSkillPool,
  shrineTargetOptions,
} from "../../systems/shrineTargets.js";
import {
  classFusionUnlocks,
  fusionHintsForCandidate,
} from "../../systems/fusionHints.js";
import { canLearnCross, crossChances, crossStatus, isCrossClass } from "../../systems/crossClass.js";
import { stackPreview } from "../../systems/skillStacking.js";
import { blessedRoll, itemCount, loadedDieRoll } from "../../systems/blackMarket.js";
import { ASSETS } from "./assets";
import { AnomalyBadge, DICE_ROLL_MS, DiceResult, Die, Modal, QUALITY, SkillCard } from "./GameUI";
import { InputGate, useInputLock } from "./InputLock";
import { emitComicImpact } from "./ComicImpact";
import { playSfx } from "../../systems/soundEngine.js";
import "./singleScreenShrine.css";

export type TrialResult = {
  success: boolean;
  closed?: boolean;
  corrupt?: boolean;
  holy?: boolean;
  damageMultiplier?: number;
  doubleChance?: number;
  message: string;
};

const TRIALS: Record<string, any> = {
  swordsman: SwordShrine,
  mage: MageShrine,
  priest: PriestShrine,
  assassin: AssassinShrine,
};
const NAMES: Record<string, string> = {
  swordsman: "數學題迷宮",
  mage: "摸黑打空手道雞",
  priest: "湖中女神與社恐骷髏",
  assassin: "超社恐派對找鑰匙",
};
const CLASS_NAMES: Record<string, string> = {
  swordsman: "劍士",
  mage: "法師",
  priest: "牧師",
  assassin: "刺客",
};
const CLASS_ORDER = ["swordsman", "mage", "priest", "assassin"];
const CHEAT_NAMES: Record<string, string> = {
  swordsman: "物理拍桌",
  mage: "念力微調",
  priest: "祈禱改運",
  assassin: "偷天換日",
};
const CHEAT_RISKS: Record<string, string> = {
  swordsman: "30% 機率直接拍碎桌子並離場；否則只重骰一顆。",
  mage: "每次付 10 HP；HP 正好 10 會支付後死亡並關閉祭壇。",
  priest: "普通牧師只改寫目前結果；黑化後會裝填下一擲的兩顆黑骰。",
  assassin:
    "擲骰中把第 1 次複製到最新一次；收手時把第 1 次（已在候選中則改用歷史最高）換進指定候選欄。",
};

type MageDelta = 1 | -1;

function stageTitle(stage: string, bonus: boolean) {
  if (stage === "pick") return "選擇偷學目標";
  if (stage === "trial") return "專屬試煉";
  if (stage === "skills")
    return bonus ? "黑化贈禮 · 第三招技能" : "帶走一份不太可靠的力量";
  if (stage === "closed") return "祭壇已關閉";
  if (stage === "selectRoll") return "選擇命運結果";
  if (stage === "darkReplace") return "暗黑救急與替換";
  if (stage === "holyDice") return "聖光技能品質";
  if (stage === "holyReplace") return "聖光贈禮與替換";
  if (stage === "corruptDice") return "暗黑技能品質";
  return "命運祭壇擲骰";
}

export default function ShrineFlow({
  classId,
  forced,
  player,
  onDamage,
  onCorrupt,
  onSanctify,
  onLearn,
  onFinish,
  onUseItem,
  onNaturalRoll,
  bendRoll,
  onLosingStreak,
  chapter = 1,
  covered = false,
  initialTarget = null,
}: {
  /** The player's own class: decides the cheat, never the trial. */
  classId: string;
  /** Skip the target pick (developer panel shortcut). */
  initialTarget?: string | null;
  forced: 0 | 6 | 12 | null;
  player: any;
  onDamage: (n: number, source: "trial" | "sacrifice") => void;
  onCorrupt: (rolls: any[]) => void;
  /** 聖光路線: become 牧師（聖光） and receive 【神聖審判】 at this roll's quality. */
  onSanctify: (roll: any) => void;
  /** `free`: 黑化贈禮, open to every class and never spends a 跨職機緣. */
  onLearn: (skill: any, free?: boolean) => void;
  onFinish: () => void;
  /** Consume a held black-market item (loaded die, flyer, banana peel). */
  onUseItem?: (key: string) => void;
  /** An honest roll (no cheat, no loaded die, no forced pair): for achievements. */
  onNaturalRoll?: (roll: any) => void;
  /** Queued fate (女神的加碼／懲罰) bends the next honest roll. */
  bendRoll?: (roll: any) => any;
  /** 5+ throws and the last three keep falling (期待值破產王). */
  onLosingStreak?: () => void;
  /** Current chapter: decides which 跨職機緣 are open. */
  chapter?: number;
  /** A pop-up is open above the altar: nothing underneath may be clicked. */
  covered?: boolean;
}) {
  // Which class to steal from; its trial is the one played.
  const [target, setTarget] = useState<string | null>(initialTarget);
  const [stage, setStage] = useState<
    | "pick"
    | "trial"
    | "dice"
    | "selectRoll"
    | "skills"
    | "closed"
    | "bonus"
    | "corruptDice"
    | "darkReplace"
    | "holyDice"
    | "holyReplace"
  >(initialTarget ? "trial" : "pick");
  const [result, setResult] = useState<TrialResult | null>(null);
  const [rolls, setRolls] = useState<any[]>([]);
  const [darkRolls, setDarkRolls] = useState<any[]>([]);
  const [chosen, setChosen] = useState<any>(null);
  const [rolling, setRolling] = useState(false);
  const [doubleId, setDoubleId] = useState<string | null>(null);
  const [bonus, setBonus] = useState(false);
  const [pending, setPending] = useState<any>(null);
  const [cheatUsed, setCheatUsed] = useState(false);
  const [cheatNotice, setCheatNotice] = useState("");
  // 黑市灌鉛魔骰: its own once-per-visit slot, independent of the class cheat.
  const [bloodUsed, setBloodUsed] = useState(false);
  const bloodDice = itemCount(player?.items, "bloodDie");
  // Result rewritten by the blood sacrifice: glows gold on the settlement card.
  const [blessedIndex, setBlessedIndex] = useState<number | null>(null);
  const [mageDelta, setMageDelta] = useState<MageDelta | null>(null);
  // One-based roll numbers drawn when the player stops rolling. Fixed for the
  // whole settlement screen so browsing tabs or rules never re-draws them.
  const [candidates, setCandidates] = useState<number[] | null>(null);
  const [cheatIndex, setCheatIndex] = useState<number | null>(null);
  /** Bumped when a cheat rewrites the shown roll, so the dice tumble again. */
  const [tumbleKey, setTumbleKey] = useState(0);
  const [tumbling, setTumbling] = useState(false);
  useEffect(() => {
    if (!tumbling) return;
    const timer = window.setTimeout(() => setTumbling(false), DICE_ROLL_MS);
    return () => window.clearTimeout(timer);
  }, [tumbling, tumbleKey]);
  /** Asking before the 11th throw, which always throws the player out. */
  const [kickAsk, setKickAsk] = useState(false);
  const [loadedNext, setLoadedNext] = useState(false);
  const [skillTab, setSkillTab] = useState("");
  const [skillPage, setSkillPage] = useState(0);
  // On the one-off dice screens 「擲出」 turns into 「收下」 in the same spot, so
  // the landed die counts as a new screen there.
  const landed = (stage === "corruptDice" || stage === "holyDice") && chosen && !rolling;
  const lock = useInputLock(
    [stage, pending?.id ?? "", landed ? darkRolls.length + 1 : 0, covered ? "covered" : ""].join("|"),
    rolling || tumbling || covered || kickAsk
  );
  // On phones the dialog buttons land right under the roll button.
  const kickLock = useInputLock(kickAsk ? "ask" : "");
  const Trial = target ? TRIALS[target] : null;
  const pool = useMemo(
    () => shrineSkillPool(target ?? "", SKILLS as Record<string, any>, { bonus }),
    [target, bonus]
  );
  const owned = (player?.skills ?? []) as any[];
  const evilOpts = { evil: Boolean(player?.evil) };
  const skillTabs = useMemo(
    () =>
      CLASS_ORDER.filter(tab =>
        pool.some((skill: any) => skill.classId === tab)
      ),
    [pool]
  );
  const activeSkillTab = skillTabs.includes(skillTab)
    ? skillTab
    : skillTabs[0] || "";
  const tabSkills = pool.filter(
    (skill: any) => skill.classId === activeSkillTab
  );
  const skillPageCount = Math.max(1, Math.ceil(tabSkills.length / 4));
  const activeSkillPage = Math.min(skillPage, skillPageCount - 1);
  const visibleSkills = tabSkills.slice(
    activeSkillPage * 4,
    activeSkillPage * 4 + 4
  );
  const settling = stage === "selectRoll" && candidates != null;
  // Results that are (or would be) on offer: the fixed draw while settling;
  // while rolling, every result counts only for 1–3 throws.
  const offered = settling
    ? candidates
    : rolls.length <= 3
      ? rolls.map((_, i) => i + 1)
      : [];
  const defaultCheatIndex =
    settling && candidates.length > 0
      ? candidates[candidates.length - 1] - 1
      : rolls.length - 1;
  const activeCheatIndex = cheatIndex ?? defaultCheatIndex;
  const activeCheatRoll = rolls[activeCheatIndex];
  const evilPriest = classId === "priest" && Boolean(player?.evil);
  const assassinSourceIndex =
    classId === "assassin"
      ? settling
        ? assassinSwapSource(
            rolls,
            candidates.map(n => n - 1)
          )
        : 0
      : -1;
  const assassinTargetIndex = settling ? activeCheatIndex : rolls.length - 1;

  function complete(r: TrialResult) {
    if (stage !== "trial") return;
    setResult(r);
    if (r.closed) {
      setStage("closed");
      return;
    }
    const candidates = shrineSkillPool(target ?? "", SKILLS as Record<string, any>);
    if (r.doubleChance && Math.random() < r.doubleChance)
      setDoubleId(
        (candidates[Math.floor(Math.random() * candidates.length)] as any).id
      );
    if (r.corrupt) {
      setStage("corruptDice");
    } else if (r.holy) {
      setStage("holyDice");
    } else setStage("dice");
  }

  /** The 11th throw, once confirmed: out of the altar with nothing. */
  function getKicked() {
    if (kickLock.locked || stage !== "dice" || rolls.length < 10) return;
    setKickAsk(false);
    setResult({
      success: false,
      closed: true,
      message: "貪心的第 11 次！祭壇：本店已打烊。你被傳送出去，一無所獲。",
    });
    setStage("closed");
  }

  function roll() {
    if (lock.locked) return;
    if (stage === "dice" && !bonus && rolls.length >= 10) {
      setKickAsk(true);
      return;
    }
    setRolling(true);
    playSfx("dice");
    const cheat = loadedNext && !bonus && stage !== "corruptDice" && stage !== "holyDice";
    // 【灌鉛的幸運六面骰】 from the black market: the next shrine roll is 11/12.
    const leadDie = !cheat && (Number(player?.items?.loadedDie) || 0) > 0;
    const honest = () => {
      const natural = blessedRoll(rollDice(forced), player);
      return bendRoll?.(natural) ?? natural;
    };
    const r = cheat ? rollLoadedDice() : leadDie ? loadedDieRoll() : forced != null ? rollDice(forced) : honest();
    if (cheat) setLoadedNext(false);
    if (!cheat && !leadDie && forced == null) onNaturalRoll?.(r);
    if (leadDie) {
      onUseItem?.("loadedDie");
      emitComicImpact("🎲 灌鉛骰子發威!!");
    }
    setChosen(r);
    window.setTimeout(() => {
      setRolling(false);
      if (stage === "corruptDice") {
        setDarkRolls(v => [...v, r]);
      } else if (stage === "holyDice") {
        // Shown until the player takes the gift.
      } else if (bonus) {
        setStage("skills");
      } else {
        setRolls(v => [...v, r]);
        setCheatIndex(null);
        const last = [...rolls, r].slice(-3).map(x => x.total);
        if (rolls.length >= 4 && last[0] > last[1] && last[1] > last[2]) onLosingStreak?.();
      }
    }, DICE_ROLL_MS);
  }

  /** 黑化贈禮 ignores the 跨職機緣 limit. */
  function learnable(id: string) {
    return bonus || canLearnCross(player, id, chapter);
  }

  function chooseSkill(id: string) {
    if (lock.locked || !learnable(id)) return;
    const permanent = bonus
      ? 1
      : id === doubleId
        ? 2
        : result?.damageMultiplier || 1;
    const base = makeSkill(id, chosen, permanent);
    const s = { ...base, anomaly: chosen?.anomaly ?? null };
    const existing = player.skills.findIndex((p: any) => p.id === id);
    if (existing >= 0) {
      onLearn({ ...s, replaceIndex: existing }, bonus);
      afterLearn();
    } else if (player.skills.length >= 4) setPending(s);
    else {
      onLearn(s, bonus);
      afterLearn();
    }
  }

  function afterLearn() {
    setPending(null);
    if (bonus) {
      setBonus(false);
      setChosen(null);
      setRolls([]);
      setCandidates(null);
      setCheatIndex(null);
      setSkillPage(0);
      setStage("dice");
    } else onFinish();
  }

  function cheatOption() {
    if (classId === "mage")
      return mageDelta == null ? undefined : { delta: mageDelta };
    if (classId === "assassin" && settling)
      return {
        candidates: candidates.map(n => n - 1),
        targetIndex: activeCheatIndex,
      };
    return undefined;
  }

  function cheatInput() {
    return {
      classId,
      evil: Boolean(player?.evil),
      rolls,
      currentIndex: activeCheatIndex,
      option: cheatOption(),
      used: cheatUsed,
      hp: player?.hp,
    };
  }

  function cheatDisabledReason() {
    if (rolling || tumbling) return "骰子正在翻滾，請等待結果落定。";
    if (cheatUsed) return "本次進入祭壇已使用（1 / 1）。";
    if (evilPriest) {
      if (rolls.length >= 10)
        return "已擲滿 10 次，下一擲會是第 11 次並被踢出。";
      return "";
    }
    if (!activeCheatRoll) return "尚未擲出可作用的結果。先擲一次骰子。";
    if (classId === "mage") {
      if (mageDelta == null) return "先選擇總和 +1 或 -1。";
      if (
        (mageDelta < 0 && activeCheatRoll.total <= 0) ||
        (mageDelta > 0 && activeCheatRoll.total >= 12)
      )
        return `總和已到 ${mageDelta > 0 ? "12" : "0"} 邊界，這個方向停用。`;
      if (Number.isFinite(player?.hp) && player.hp < 10)
        return "HP 不足 10，無法支付作弊成本。";
    }
    if (classId === "assassin") {
      // Deterministic for the assassin, so a dry run gives the exact reason.
      const preview = applyShrineCheat(cheatInput());
      if (preview.disabled) return preview.reason || preview.message;
    }
    return "";
  }

  function useCheat() {
    if (lock.locked || cheatUsed) return;
    const applied = applyShrineCheat(cheatInput(), Math.random);
    setCheatNotice(applied.message);
    if (applied.disabled) return;

    setCheatUsed(applied.used);
    setRolls(applied.rolls);
    if (applied.hpCost) onDamage(applied.hpCost, "sacrifice");
    if (applied.loadedNext) {
      setLoadedNext(true);
      setChosen(null);
      setStage("dice");
      return;
    }
    if (applied.broken) {
      setChosen(null);
      setResult({
        success: false,
        closed: true,
        message: applied.message,
      });
      setStage("closed");
      emitComicImpact("桌子碎了!!");
      return;
    }
    if (applied.closed) {
      setChosen(null);
      setResult({
        success: false,
        closed: true,
        message: applied.message,
      });
      setStage("closed");
      return;
    }
    if (applied.modifiedIndex != null) {
      setCheatIndex(applied.modifiedIndex);
      setChosen(applied.rolls[applied.modifiedIndex]);
      setTumbling(true);
      setTumbleKey(k => k + 1); // 作弊改運：dice tumble and slam down again
    }
  }

  function useBloodCheat() {
    if (lock.locked || bloodUsed || bloodDice <= 0) return;
    const applied = applyShrineCheat(
      { ...cheatInput(), used: bloodUsed, mode: "blood" },
      Math.random
    );
    setCheatNotice(applied.message);
    if (applied.disabled || applied.modifiedIndex == null) return;
    setBloodUsed(true);
    onUseItem?.("bloodDie");
    setRolls(applied.rolls);
    if (applied.hpCost) onDamage(applied.hpCost, "sacrifice");
    setBlessedIndex(applied.modifiedIndex);
    setCheatIndex(applied.modifiedIndex);
    setChosen(applied.rolls[applied.modifiedIndex]);
    setTumbling(true);
    setTumbleKey(k => k + 1);
    // Thump + golden chord + shake come with the impact word.
    emitComicImpact("灌鉛魔骰!! 強效降臨!!");
  }

  /**
   * 作弊操作台: two mutually exclusive options sharing one use per visit.
   * "console" is the tall settlement card; "strip" is the one-row version
   * shown under the dice while still rolling.
   */
  function renderCheatPanel(layout: "console" | "strip") {
    const classReason = cheatDisabledReason();
    const blood = bloodCheatAvailability({
      rolls,
      currentIndex: activeCheatIndex,
      hp: player?.hp,
      used: bloodUsed,
    });
    const bloodLocked = bloodDice <= 0 && !bloodUsed;
    const bloodReason = bloodLocked
      ? "背包沒有【黑市灌鉛魔骰】，請到黑市購買。"
      : bloodUsed
        ? "本次祭壇已使用過灌鉛魔骰（1 / 1）。"
        : rolling || tumbling
          ? "骰子正在翻滾，請等待結果落定。"
          : blood.reason;
    const hp = Number(player?.hp) || 0;
    const name = evilPriest ? "偷換灌鉛黑骰" : CHEAT_NAMES[classId];
    const classCost = classId === "mage" ? "−10 HP" : "免費";
    const strip = layout === "strip";
    const targetLabel = activeCheatRoll
      ? `第 ${activeCheatIndex + 1} 次（${activeCheatRoll.dice[0]}+${activeCheatRoll.dice[1]}=${activeCheatRoll.total}）`
      : "尚未擲骰";
    return (
      <section
        className={`shrine-cheat-console is-${layout} ${cheatUsed && (bloodUsed || bloodLocked) ? "is-spent" : ""}`}
        aria-label="作弊操作台"
      >
        <header className="cheat-console-head">
          <strong>作弊操作台</strong>
          <span>職業改運 {cheatUsed ? 1 : 0} / 1 · 灌鉛魔骰 ×{bloodDice}</span>
        </header>
        {settling ? (
          <div
            className="shrine-cheat-options cheat-target-picker"
            role="group"
            aria-label="選擇要干預的結算結果"
          >
            <span>作弊目標</span>
            {candidates.map(n => (
              <button
                type="button"
                key={n}
                className={`shrine-cheat-option ${activeCheatIndex === n - 1 ? "selected" : ""}`}
                disabled={cheatUsed || rolling}
                onClick={() => setCheatIndex(n - 1)}
              >
                第 {n} 次
              </button>
            ))}
          </div>
        ) : (
          !strip && <p className="shrine-cheat-target">作弊目標：{targetLabel}（最新一次）</p>
        )}
        <div className="cheat-option cheat-option-class">
          <div className="cheat-option-title">
            <b>職業改運【{name}】</b>
            <span className={`cheat-cost ${classCost === "免費" ? "free" : "blood"}`}>
              {classCost}
            </span>
          </div>
          {!strip && (
            <p className="cheat-option-desc" title={CHEAT_RISKS[classId]}>
              {CHEAT_RISKS[classId]}
            </p>
          )}
          {!strip && classId === "assassin" && activeCheatRoll && (
            <p className="shrine-cheat-target">
              {rolls[assassinSourceIndex] && rolls[assassinTargetIndex]
                ? `偷換：第 ${assassinSourceIndex + 1} 次（${rolls[assassinSourceIndex].dice[0]} + ${rolls[assassinSourceIndex].dice[1]}）→ 第 ${assassinTargetIndex + 1} 次`
                : "偷換：第 1 次 → 最新一次"}
            </p>
          )}
          <div className="cheat-option-actions">
            {classId === "mage" && (
              <div className="shrine-cheat-options" role="group" aria-label="法師總和偏移">
                <button
                  type="button"
                  className={`shrine-cheat-option ${mageDelta === 1 ? "selected" : ""}`}
                  disabled={cheatUsed || !activeCheatRoll || activeCheatRoll.total >= 12}
                  onClick={() => setMageDelta(1)}
                >
                  +1
                </button>
                <button
                  type="button"
                  className={`shrine-cheat-option ${mageDelta === -1 ? "selected" : ""}`}
                  disabled={cheatUsed || !activeCheatRoll || activeCheatRoll.total <= 0}
                  onClick={() => setMageDelta(-1)}
                >
                  −1
                </button>
              </div>
            )}
            <button
              type="button"
              className="shrine-cheat-button primary"
              onClick={useCheat}
              disabled={Boolean(classReason)}
              title={classReason || CHEAT_RISKS[classId]}
            >
              職業改運【{name}】（{classCost} · 本次 1 次）
            </button>
          </div>
          {classReason && !strip && (
            <small className="shrine-cheat-disabled" role="status">{classReason}</small>
          )}
        </div>
        <div
          className={`cheat-option cheat-option-blood ${bloodLocked ? "is-locked" : ""} ${blood.ok && !rolling && !bloodLocked && !bloodUsed ? "is-armed" : ""}`}
          data-testid="blood-die-slot"
        >
          {bloodLocked ? (
            <button type="button" className="shrine-cheat-button blood locked" disabled title={bloodReason}>
              🔒 禁忌改運：需向黑市商人購買灌鉛骰
            </button>
          ) : (
            <>
              {!strip && !bloodUsed && (
                <p className="cheat-option-desc">
                  獻祭 {BLOOD_CHEAT.hpCost} HP，把{settling ? "選中的候選" : "最新一次"}結果強制改寫為 11 或 12 點（強）。每次祭壇限用 1 顆。
                  <span className="cheat-hp-preview" aria-label={`HP ${hp} 扣血後剩 ${hp - BLOOD_CHEAT.hpCost}`}>
                    <Heart size={13} fill="currentColor" /> {hp} → <b>{Math.max(0, hp - BLOOD_CHEAT.hpCost)} HP</b>
                  </span>
                </p>
              )}
              <button
                type="button"
                className="shrine-cheat-button blood"
                onClick={useBloodCheat}
                disabled={Boolean(bloodReason)}
                title={bloodReason || "扣 10 HP 必出 11~12 點"}
              >
                {bloodUsed
                  ? `✅ 灌鉛魔骰已發動（本次祭壇 1 / 1 · 剩餘 ${bloodDice} 顆）`
                  : `🎲 使用黑市灌鉛骰（剩餘 ${bloodDice} 顆 · 扣 ${BLOOD_CHEAT.hpCost} HP 必出 11~12 點）`}
              </button>
              {bloodReason && !strip && !bloodUsed && (
                <small className="shrine-cheat-disabled" role="status">{bloodReason}</small>
              )}
            </>
          )}
        </div>
        {(cheatNotice || (strip && (classReason || (!bloodLocked && bloodReason)))) && (
          <p className="shrine-cheat-message" aria-live="polite">
            {cheatNotice || `職業改運：${classReason || "可用"}${bloodLocked ? "" : `　灌鉛骰：${bloodReason || "可用"}`}`}
          </p>
        )}
      </section>
    );
  }

  /** Gold/purple banner when a pick completes a fusion; small hint otherwise. */
  function candidateFor(id: string) {
    return makeSkill(
      id,
      chosen,
      bonus ? 1 : id === doubleId ? 2 : result?.damageMultiplier || 1
    );
  }

  function renderComboBanner(id: string, candidate?: any) {
    if (!learnable(id))
      return <span className="combo-banner is-potential">🔒 {isCrossClass(player, id) ? "本輪跨職機緣不足" : "無法學習"}</span>;
    const mine = player.skills.find((skill: any) => skill.id === id);
    if (mine && candidate) {
      const p = stackPreview(mine, candidate);
      return (
        <span className="combo-banner is-stack">
          ⬆️ 疊加強化（Lv.{p.from} ➔ Lv.{p.to}）：{p.label} {p.before} ➔ {p.after}
          <em>（極低機率觸發女神睡著乘法暴增！）</em>
        </span>
      );
    }
    const { ready, potential } = fusionHintsForCandidate(id, owned, evilOpts);
    if (ready.length)
      return (
        <span className="combo-banner is-ready">
          <Sparkles size={12} />
          搭配現有【{ready[0].partners.join("＋")}】➔ 立即解鎖組合技【{ready[0].name}】！
        </span>
      );
    if (potential.length)
      return (
        <span className="combo-banner is-potential">
          可與【{potential[0].partners.join("＋")}】組合
        </span>
      );
    // Keeps every card the same height so the row stays aligned.
    return <span className="combo-banner is-empty" aria-hidden="true" />;
  }

  return (
    <section
      className={rolling || tumbling ? "shrine-stage is-input-busy" : "shrine-stage"}
      data-shrine-stage={stage}
      aria-label={`技能祭壇：${stageTitle(stage, bonus)}`}
    >
      <header className="shrine-stage-header">
        <div className="shrine-stage-heading">
          <span className="shrine-stage-kicker">THE SHRINE OF QUESTIONABLE WISDOM</span>
          <strong>{stageTitle(stage, bonus)}</strong>
        </div>
        <div className="shrine-stage-step" title="祭壇流程會在此中央舞台內完成">
          {stage === "pick"
            ? "先選職業 · 再挑戰該職業試煉"
            : stage === "trial"
            ? `${CLASS_NAMES[target ?? ""] ?? ""}試煉 · ${NAMES[target ?? ""] || "專屬試煉"}`
            : stage === "skills"
              ? "技能選擇 · 每頁最多 4 張"
              : stage === "closed"
                ? "流程結束"
                : "祭壇流程 · 不離開舞台"}
        </div>
      </header>
      <div className="shrine-stage-body">
        <InputGate lock={lock}>
        {stage === "pick" && (
          <section className="shrine-stage-panel shrine-target-panel">
            <div className="shrine-stage-copy">
              <strong>你想偷學哪個職業的禁忌絕學？</strong>
              <span data-testid="cross-status">選擇後必須通過該職業的荒謬考驗！{crossStatus(player, chapter)}</span>
            </div>
            <div className="shrine-target-grid">
              {shrineTargetOptions(classId, Boolean(player?.evil), Boolean(player?.holy)).map(t => {
                const unlocks = classFusionUnlocks(t.id, owned, evilOpts);
                const closed =
                  !t.own &&
                  crossChances(player, chapter) <= 0 &&
                  !owned.some(s => (SKILLS as any)[s.id]?.classId === t.id);
                const art =
                  t.temptation ? ASSETS.priestevil : (ASSETS as any)[t.id];
                return (
                  <button
                    key={t.id}
                    type="button"
                    className={`shrine-target-card target-${t.id} ${t.temptation ? "is-temptation" : ""} ${unlocks.length ? "has-unlock" : ""} ${closed ? "is-closed" : ""}`}
                    disabled={closed}
                    title={closed ? crossStatus(player, chapter) : undefined}
                    onClick={() => {
                      if (lock.locked || closed) return;
                      setTarget(t.id);
                      setStage("trial");
                      playSfx("click");
                    }}
                  >
                    {unlocks.length > 0 && (
                      <span className="target-unlock-badge">
                        <Flame size={12} /> 可解鎖【{unlocks.join("／")}】
                      </span>
                    )}
                    <img src={art} alt="" draggable={false} />
                    <span className="target-name">
                      {t.temptation ? "黑化誘惑" : t.own ? `精進本職・${t.name}` : `偷學${t.name}`}
                    </span>
                    <strong className="target-trial">{t.trial}</strong>
                    <small className="target-win">{t.win}</small>
                    <small className="target-lose">{closed ? "🔒 跨職機緣未開放" : t.lose}</small>
                  </button>
                );
              })}
            </div>
          </section>
        )}
        {stage === "trial" && Trial && (
          <Trial
            onComplete={complete}
            onDamage={(n: number) => onDamage(n, "trial")}
            perks={player?.items}
            onUseItem={onUseItem}
            faithChoice={classId === "priest" && target === "priest" && !player?.evil && !player?.holy}
          />
        )}
        {stage === "corruptDice" && (
          <section className="shrine-stage-panel shrine-corrupt-panel">
            <div className="shrine-stage-copy">
              <strong>暗黑救急技能的品質也要交給骰子。</strong>
              <span>
                目前正在處理：{darkRolls.length === 0 || (chosen && darkRolls.length === 1)
                  ? "暗影鞭笞"
                  : "靈魂虹吸"}
                。兩招都會保留，之後仍可進行額外第三招抽取。
              </span>
            </div>
            <div className="shrine-stage-columns">
              <div className="shrine-dice-result-zone">
                <DiceResult roll={chosen} rolling={rolling} altar tumbleKey={tumbleKey} />
              </div>
              <div className="shrine-stage-actions">
                {chosen && !rolling ? (
                  <button
                    className="primary-button"
                    onClick={() => {
                      if (lock.locked) return;
                      setChosen(null);
                      if (darkRolls.length >= 2) {
                        onCorrupt(darkRolls);
                        setBonus(true);
                        setStage("darkReplace");
                      }
                    }}
                  >
                    {darkRolls.length >= 2 ? "收下兩招暗黑技能" : "收下暗影鞭笞，擲下一招"}
                    <ArrowRight size={17} />
                  </button>
                ) : (
                  <button className="primary-button" disabled={rolling} onClick={roll}>
                    <Dice5 size={18} />
                    擲出暗黑技能品質
                  </button>
                )}
              </div>
            </div>
          </section>
        )}
        {stage === "holyDice" && (
          <section className="shrine-stage-panel shrine-holy-panel">
            <div className="shrine-stage-copy">
              <strong>女神的贈禮【神聖審判】，品質一樣交給骰子。</strong>
              <span>
                聖光加護：治療與護盾 +25%，擲出一般對子（1+1～4+4，雙重施法）的機率提升。收下後還能照常擲骰學習牧師技能。
              </span>
            </div>
            <div className="shrine-stage-columns">
              <div className="shrine-dice-result-zone">
                <DiceResult roll={chosen} rolling={rolling} altar tumbleKey={tumbleKey} />
              </div>
              <div className="shrine-stage-actions">
                {chosen && !rolling ? (
                  <button
                    className="primary-button"
                    onClick={() => {
                      if (lock.locked) return;
                      onSanctify(chosen);
                      setChosen(null);
                      setStage("holyReplace");
                    }}
                  >
                    收下【神聖審判】 <ArrowRight size={17} />
                  </button>
                ) : (
                  <button className="primary-button" disabled={rolling} onClick={roll}>
                    <Dice5 size={18} />
                    擲出聖光技能品質
                  </button>
                )}
              </div>
            </div>
          </section>
        )}
        {stage === "holyReplace" && (
          <section className="shrine-stage-panel shrine-dark-replace-panel">
            {player.pendingSkills?.length > 0 ? (
              <>
                <div className="shrine-stage-copy">
                  <strong>技能欄已滿：選一格換成【神聖審判】。</strong>
                  <span>聖光路線不會鎖定任何技能，被換掉的那招會直接離開。</span>
                </div>
                <div className="replace-grid shrine-replace-grid">
                  {player.skills.map((s: any, i: number) => (
                    <SkillCard
                      key={s.id}
                      skill={s}
                      compact
                      player={player}
                      actionLabel="替換"
                      onClick={() =>
                        onLearn({ ...player.pendingSkills[0], replaceIndex: i })
                      }
                    />
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className="shrine-stage-copy">
                  <strong>【神聖審判】已到帳，你現在是牧師（聖光）。</strong>
                  <span>接著照常擲骰，向命運討一招牧師技能。</span>
                </div>
                <button className="primary-button" onClick={() => setStage("dice")}>
                  繼續擲骰 <ArrowRight size={17} />
                </button>
              </>
            )}
          </section>
        )}
        {stage === "darkReplace" && (
          <section className="shrine-stage-panel shrine-dark-replace-panel">
            {player.pendingSkills?.length > 0 ? (
              <>
                <div className="shrine-stage-copy">
                  <strong>神聖技能已鎖定，但你仍可保留其餘技能。</strong>
                  <span>
                    選一格替換為免費救急技「{SKILLS[player.pendingSkills[0].id].name}」，兩招暗黑技都會保留。
                  </span>
                </div>
                <div className="replace-grid shrine-replace-grid">
                  {player.skills.map((s: any, i: number) => (
                    <SkillCard
                      key={s.id}
                      skill={s}
                      compact
                      player={player}
                      actionLabel="替換"
                      disabled={["shadowlash", "siphon"].includes(s.id)}
                      onClick={() =>
                        onLearn({ ...player.pendingSkills[0], replaceIndex: i })
                      }
                    />
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className="shrine-stage-copy">
                  <strong>暗影鞭笞與靈魂虹吸已到帳。</strong>
                  <span>神聖技能已鎖定；接著擲出免費的第三招不限職業技能。</span>
                </div>
                <button className="primary-button" onClick={() => setStage("bonus")}>
                  領取額外黑化贈禮 <ArrowRight size={17} />
                </button>
              </>
            )}
          </section>
        )}
        {stage === "closed" && (
          <section className="shrine-stage-panel shrine-closed">
            <DoorOpen size={38} />
            <h3>
              {target === "assassin" && !result?.message.includes("11")
                ? "你好社恐哦！！！下次重新來過！！！"
                : "被命運請出去了"}
            </h3>
            <p>{result?.message}</p>
            <button className="primary-button" onClick={onFinish}>
              回到冒險地圖 <ArrowRight size={16} />
            </button>
          </section>
        )}
        {(stage === "dice" || stage === "bonus") && (
          <section className="shrine-stage-panel shrine-dice-panel">
            <div className="shrine-stage-copy">
              <strong>{bonus ? "黑化贈禮：免費擲一次，再選不限職業技能。" : "試煉完成，現在跟命運談談條件。"}</strong>
              <span>
                {bonus
                  ? "神聖技能因黑化鎖定；兩招暗黑救急技已到帳。"
                  : loadedNext
                    ? "黑化作弊已裝填；下次兩顆骰子各自只會落在 0 或 6。"
                    : result?.message || "先擲骰，再決定是否收手。"}
              </span>
            </div>
            <div className="shrine-stage-columns shrine-dice-workbench">
              <div className="shrine-dice-result-zone" aria-label="目前擲骰結果">
                <DiceResult roll={chosen} rolling={rolling} altar tumbleKey={tumbleKey} />
              </div>
              {!bonus && (
                <div className="shrine-dice-history-zone">
                  <div className={`altar-counter ${rolls.length >= 8 ? "is-danger" : ""}`}>
                    <span className="altar-counter-main">
                      已擲 <b>{rolls.length}</b> / 10 次
                    </span>
                    <span className="altar-counter-warn">⚠ 第 11 次將強制退出（爆骰懲罰）</span>
                  </div>
                  <div className="roll-history" aria-label="十次祭壇歷史">
                    {rolls.map((r, i) => (
                      <div
                        key={i}
                        className={`history-die ${r.quality} ${offered.includes(i + 1) ? "eligible" : ""}`}
                        title={`${QUALITY[r.quality].label}；${offered.includes(i + 1) ? "目前收手必定可選" : "收手時隨機抽 3 個，可能入選"}`}
                      >
                        <span>第 {i + 1} 次</span>
                        <b>{r.total}</b>
                        <small>
                          {r.dice[0]}+{r.dice[1]} · <em className={`history-q ${r.quality}`}>{QUALITY[r.quality].name} ×{r.multiplier}</em>
                        </small>
                        <AnomalyBadge dice={r.dice} compact />
                      </div>
                    ))}
                    {Array.from({ length: Math.max(0, 10 - rolls.length) }, (_, k) => (
                      <div key={`empty-${k}`} className="history-die is-empty" aria-hidden="true">
                        <span>第 {rolls.length + k + 1} 次</span>
                        <b>?</b>
                      </div>
                    ))}
                  </div>
                  <div className="shrine-roll-rule" title="1～3 次收手：已擲結果全部可選；4 次以上收手將從歷史紀錄中隨機抽取 3 個結果供選擇，第 11 次強制退出">
                    <Sparkles size={15} />
                    <span>
                      {rolls.length <= 3
                        ? "1～3 次收手：已擲結果全部可選"
                        : `4 次以上收手：從 ${rolls.length} 次中隨機抽 3 個`}
                    </span>
                  </div>
                </div>
              )}
            </div>
            {!bonus && <div className="shrine-cheat-zone">{renderCheatPanel("strip")}</div>}
            <div className="shrine-stage-actions shrine-dice-actions">
              <button className="primary-button dice-main-button" onClick={roll} disabled={rolling}>
                <Dice5 size={18} />
                {bonus ? "擲出黑化贈禮" : rolls.length === 10 ? "再擲一次（會被踢出）" : "擲出雙骰子"}
              </button>
              {!bonus && (
                <button
                  className="secondary-button dice-main-button"
                  disabled={!rolls.length || rolling}
                  onClick={() => {
                    if (lock.locked || !rolls.length) return;
                    const drawn = drawSettlementCandidates(rolls.length);
                    // 保底拉抬: all three weak → the best one becomes a free 6.
                    const lift = liftWeakCandidates(rolls, drawn);
                    if (lift.liftedIndex != null) {
                      setRolls(lift.rolls);
                      emitComicImpact(`✨ ${LIFT_LABEL}!!`);
                    }
                    setCandidates(drawn);
                    setCheatIndex(drawn[drawn.length - 1] - 1);
                    setStage("selectRoll");
                  }}
                >
                  收手結算 <Check size={17} />
                </button>
              )}
            </div>
          </section>
        )}
        {stage === "selectRoll" && (
          <section className="shrine-stage-panel shrine-settlement-panel">
            <div className="shrine-stage-copy">
              <strong>你在第 {rolls.length} 次收手。</strong>
              <span>
                {rolls.length <= 3
                  ? "已擲出的結果全部列出；點選一個套用品質，再選技能。"
                  : `已從 ${rolls.length} 次歷史中隨機抽出 3 個結果並固定；點選一個套用品質，再選技能。`}
              </span>
            </div>
            <div className="shrine-settlement-layout">
              <div className="shrine-settlement-results">
                {(candidates ?? []).map((n: number) => {
                  const r = rolls[n - 1];
                  return (
                    <button
                      key={n}
                      className={`settlement-card ${r.quality} ${r.lifted ? "is-lifted" : ""} ${blessedIndex === n - 1 ? "is-blessed" : ""} ${activeCheatIndex === n - 1 && !cheatUsed ? "is-cheat-target" : ""}`}
                      onClick={() => {
                        if (lock.locked) return;
                        setChosen(r);
                        setStage("skills");
                      }}
                      title={`${QUALITY[r.quality].label}；點擊套用第 ${n} 次`}
                    >
                      <span>第 {n} 次</span>
                      <div>
                        <Die value={r.dice[0]} large />
                        <Die value={r.dice[1]} large />
                      </div>
                      <b>{r.total} 點</b>
                      <span className={`quality-label ${r.quality}`}>
                        {QUALITY[r.quality].name} · ×{r.multiplier}
                      </span>
                      <AnomalyBadge dice={r.dice} compact />
                      {r.lifted && <em className="lift-badge">{LIFT_LABEL}</em>}
                    </button>
                  );
                })}
              </div>
              <div className="shrine-settlement-cheat">{renderCheatPanel("console")}</div>
            </div>
          </section>
        )}
        {stage === "skills" && !pending && (
          <section className="shrine-stage-panel shrine-skills-panel">
            <div className="shrine-stage-copy">
              <strong>{bonus ? "不限職業技能池：黑化後仍保留全部選項。" : `套用 ${chosen?.total} 點「${QUALITY[chosen?.quality]?.name}」品質。`}</strong>
              <span title="點擊技能卡即可學習；卡片說明保留完整風險">
                {bonus
                  ? "不受跨職機緣限制、也不會消耗機緣。神聖技能學了也會鎖定。"
                  : `${doubleId ? "金色標記技能永久傷害加倍。" : result?.damageMultiplier === 0.5 ? "試煉失敗，學到的技能傷害減半。" : `從${CLASS_NAMES[target ?? ""] ?? ""}技能中任選一招。`} 點擊卡片學習。`}
              </span>
            </div>
            <div className="shrine-skill-tabs" role="tablist" aria-label="按職業瀏覽技能">
              {skillTabs.map(tab => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={activeSkillTab === tab}
                  className={activeSkillTab === tab ? "active" : ""}
                  onClick={() => {
                    setSkillTab(tab);
                    setSkillPage(0);
                  }}
                >
                  {CLASS_NAMES[tab]} <small>{pool.filter((s: any) => s.classId === tab).length}</small>
                </button>
              ))}
            </div>
            <div className="shrine-skill-pagebar">
              <span>{CLASS_NAMES[activeSkillTab]} · 第 {activeSkillPage + 1} / {skillPageCount} 頁（每頁最多 4 張）</span>
              {skillPageCount > 1 && (
                <div>
                  <button type="button" onClick={() => setSkillPage(page => Math.max(0, page - 1))} disabled={activeSkillPage <= 0}>上一頁</button>
                  <button type="button" onClick={() => setSkillPage(page => Math.min(skillPageCount - 1, page + 1))} disabled={activeSkillPage >= skillPageCount - 1}>下一頁</button>
                </div>
              )}
            </div>
            <div className="learn-grid shrine-learn-grid">
              {visibleSkills.map((s: any) => (
                <div className="learn-wrap shrine-skill-option" key={s.id} title={`${s.name}：${s.description}`}>
                  {s.id === doubleId && !bonus && <span className="double-badge">傷害永久加倍</span>}
                  {renderComboBanner(s.id, candidateFor(s.id))}
                  <SkillCard
                    skill={candidateFor(s.id)}
                    compact
                    player={player}
                    planning
                    actionLabel={learnable(s.id) ? "學習" : "跨職機緣不足"}
                    disabled={!learnable(s.id)}
                    locked={player.evil && s.tags?.includes("神聖")}
                    onClick={() => chooseSkill(s.id)}
                  />
                </div>
              ))}
            </div>
          </section>
        )}
        {pending && (
          <section className="shrine-stage-panel shrine-pending-panel">
            <div className="shrine-stage-copy">
              <strong>技能欄已滿。</strong>
              <span>選擇一格替換為「{SKILLS[pending.id]?.name}」，或保留現有技能放棄這次學習。</span>
            </div>
            <div className="replace-grid shrine-replace-grid">
              {player.skills.map((s: any, i: number) => (
                <SkillCard
                  key={s.id}
                  skill={s}
                  compact
                  player={player}
                  actionLabel="替換"
                  onClick={() => {
                    if (lock.locked) return;
                    onLearn({ ...pending, replaceIndex: i }, bonus);
                    afterLearn();
                  }}
                />
              ))}
            </div>
            <button className="secondary-button" onClick={afterLearn}>放棄這招技能</button>
          </section>
        )}
        </InputGate>
      </div>
      {kickAsk && (
        <Modal title="真的要擲第 11 次？" kicker="ALTAR LIMIT · 10 / 10" onClose={() => setKickAsk(false)} portal>
          <p className="modal-intro" data-testid="kick-confirm">
            祭壇最多擲 10 次。第 11 次會被強制請出去，這次擲出的結果全部作廢。
          </p>
          <InputGate lock={kickLock}>
          <div className="modal-actions">
            <button type="button" className="primary-button" onClick={() => setKickAsk(false)}>
              回去收手結算
            </button>
            <button type="button" className="secondary-button danger-action" onClick={getKicked} data-testid="kick-yes">
              我就是要擲
            </button>
          </div>
          </InputGate>
        </Modal>
      )}
    </section>
  );
}
