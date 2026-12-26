import { withHero } from "../../data/cast.js";
import { Modal } from "./GameUI";
import "./v7.css";

export interface DeathReport {
  total: number;
  bossId: string | null;
  cause: string;
  line: { speaker: string; line: string };
  /** All three 關底 Bosses have beaten the player at least once. */
  sandbag: boolean;
}

/** 陣亡視窗: 【重新開始】 or 【讀取存檔】 (the last chapter rest). */
export default function DefeatDialog({
  report,
  heroName,
  checkpoint,
  undying,
  onUndying,
  onRestart,
  onLoad,
  onVault,
  onLobby,
}: {
  report: DeathReport;
  heroName: string;
  /** Where 【讀取存檔】 leads, or null when there is nothing to load. */
  checkpoint: string | null;
  /** 不死小強祝福 on/off; null until it is earned. */
  undying: boolean | null;
  onUndying: (on: boolean) => void;
  onRestart: () => void;
  onLoad: () => void;
  onVault: () => void;
  onLobby: () => void;
}) {
  return (
    <Modal
      title="你倒下了，但蜜月還在繼續"
      kicker={`GAME OVER · 累計陣亡 ${report.total} 次`}
      className={`defeat-modal ${report.sandbag ? "is-sandbag" : ""} ${report.bossId === "satanboss" ? "is-lovestruck" : ""}`}
    >
      <div className="defeat-dialog" data-testid="defeat-panel">
        {report.bossId === "satanboss" && <span className="defeat-hearts" aria-hidden="true">💗 💕 💗 💕 💗</span>}
        <p className="defeat-cause">死因：{report.cause}</p>
        <p className="defeat-roast">
          <b>{report.line.speaker}：</b>「{withHero(report.line.line, heroName)}」
        </p>
        {report.total >= 5 && (
          <div className="stamp-card" aria-label="孟婆湯 VIP 集點卡">
            <small>孟婆湯 VIP 集點卡</small>
            <span>
              {Array.from({ length: 5 }, (_, i) => (
                <i key={i} className={i < ((report.total - 1) % 5) + 1 ? "on" : ""}>🍵</i>
              ))}
            </span>
          </div>
        )}
        <div className="defeat-actions">
          <button type="button" className="primary-button" onClick={onRestart} data-testid="retry-same-class">
            ⚔️ 重新開始
          </button>
          <button type="button" className="secondary-button" onClick={onLoad} disabled={!checkpoint} data-testid="load-checkpoint">
            📂 讀取存檔
          </button>
        </div>
        <p className="defeat-note">
          重新開始：同職業開全新一輪。讀取存檔：{checkpoint ? `回到「${checkpoint}」。` : "目前沒有章節存檔點。"}
        </p>
        {undying != null && (
          <label className="defeat-undying">
            <input type="checkbox" checked={undying} onChange={e => onUndying(e.target.checked)} />
            🪳 不死小強祝福（下一輪起，每輪第 1 次致命傷鎖血 1 HP）
          </label>
        )}
        <div className="defeat-links">
          <button type="button" className="text-link" onClick={onVault}>打開 9 格存檔庫</button>
          <button type="button" className="text-link" onClick={onLobby} data-testid="back-to-select">返回選擇冒險者</button>
        </div>
      </div>
    </Modal>
  );
}
